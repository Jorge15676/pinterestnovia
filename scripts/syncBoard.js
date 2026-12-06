const fs = require('fs')
const path = require('path')
const puppeteer = require('puppeteer')
const { createClient } = require('@supabase/supabase-js')
const {
  loadEnv,
  requireEnv,
  parsePinterestCookies,
  upgradeImage,
  canonicalPinUrl,
  cleanPinText,
  mapSeedPins,
  sendTelegram,
  sleep,
} = require('./helpers')

loadEnv()

const BOARD_URL = (
  process.env.BOARD_URL ||
  process.argv[2] ||
  'https://www.pinterest.com/jorgemb10/covi%2Bjorge/'
).trim()
const MAX_PINS = Number(process.env.MAX_PINS || 2000)
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

async function main() {
  const supabaseUrl = requireEnv('SUPABASE_URL')
  const supabaseKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY')
  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  console.log(`Tablero: ${BOARD_URL}`)
  await seedIfEmpty(supabase)

  const existing = await fetchExistingUrls(supabase)
  console.log(`Pines ya guardados: ${existing.size}`)

  const scraped = await scrapeBoard()
  console.log(`Pines encontrados en Pinterest: ${scraped.length}`)
  if (scraped.length === 0) {
    throw new Error('No se encontro ningun pin. Pinterest puede haber pedido login o captcha.')
  }

  const seen = new Set()
  const rows = scraped
    .map((pin, index) => {
      const source = canonicalPinUrl(pin.url) || pin.url
      const previous = source ? existing.get(source) : null
      const image = upgradeImage(pin.image)
      const media = pin.video || image
      if (!source) return null
      return {
        title: cleanPinText(pin.alt) || previous?.title || null,
        description: previous?.description || null,
        duration: previous?.duration || null,
        image_url: image || previous?.image_url || null,
        media_url: media || previous?.media_url || image || null,
        source_url: source,
        type: pin.video ? 'video' : previous?.type || 'image',
        added_by: previous?.added_by || 'Pinterest',
        raw_data: {
          ...(previous?.raw_data && typeof previous.raw_data === 'object' ? previous.raw_data : {}),
          board_position: index,
        },
      }
    })
    .filter((row) => {
      if (!row || !(row.image_url || row.media_url)) return false
      if (seen.has(row.source_url)) return false
      seen.add(row.source_url)
      return true
    })

  const newPins = rows.filter((row) => !existing.has(row.source_url))
  console.log(`Pines nuevos: ${newPins.length}`)

  for (let index = 0; index < rows.length; index += 50) {
    const chunk = rows.slice(index, index + 50)
    const { error } = await supabase
      .from('pins')
      .upsert(chunk, { onConflict: 'source_url' })
    if (error) throw new Error(`Supabase: ${error.message}`)
  }

  console.log(`Actualizado el orden de ${rows.length} pines; añadidos ${newPins.length} nuevos.`)
  if (newPins.length === 0) {
    console.log('No hay pines nuevos. No se envia aviso.')
    return
  }

  const { data: profileRows, error: profileError } = await supabase
    .from('board_settings')
    .select('role, display_name')
  if (profileError) throw new Error(`Configuracion de perfiles: ${profileError.message}`)
  const profileNames = { Novio: 'Jorge', Novia: 'Covita' }
  for (const profile of profileRows || []) {
    if (profile.role === 'Novio' || profile.role === 'Novia') {
      profileNames[profile.role] = profile.display_name
    }
  }

  const { data: firstPin, error: firstPinError } = await supabase
    .from('pins')
    .select('id')
    .eq('source_url', newPins[0].source_url)
    .maybeSingle()
  if (firstPinError) throw new Error(`Enlace al pin: ${firstPinError.message}`)

  let appUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '')
  try {
    const parsedUrl = new URL(appUrl.includes('://') ? appUrl : `https://${appUrl}`)
    if (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1') {
      appUrl = ''
    } else {
      appUrl = parsedUrl.origin
    }
  } catch {
    appUrl = ''
  }
  const pinLink = appUrl && firstPin?.id ? `${appUrl}/?pin=${encodeURIComponent(firstPin.id)}` : appUrl
  const first = newPins[0]?.title ? `\nEl ultimo: "${String(newPins[0].title).slice(0, 90)}"` : ''
  const plural = newPins.length === 1 ? 'pin nuevo' : 'pines nuevos'
  const boardName = `Board ${profileNames.Novia} y ${profileNames.Novio} 🌻🐸❤️`
  const message = `Hay ${newPins.length} ${plural} en ${boardName}.${first}${pinLink ? `\n\n${pinLink}` : ''}`
  const sent = await sendTelegram(message, newPins[0]?.image_url)
  console.log(sent ? 'Aviso enviado por Telegram.' : 'Telegram no configurado (o fallo el envio).')
}

async function seedIfEmpty(supabase) {
  const { count, error } = await supabase.from('pins').select('*', { count: 'exact', head: true })
  if (error) throw new Error(`Supabase: ${error.message}`)
  if ((count || 0) > 0) return

  const file = path.join(process.cwd(), 'pins.json')
  if (!fs.existsSync(file)) return

  const rows = mapSeedPins(JSON.parse(fs.readFileSync(file, 'utf8')))
  console.log(`La base esta vacia. Importando ${rows.length} pines de pins.json...`)
  for (let index = 0; index < rows.length; index += 50) {
    const chunk = rows.slice(index, index + 50)
    const { error: seedError } = await supabase
      .from('pins')
      .upsert(chunk, { onConflict: 'source_url', ignoreDuplicates: true })
    if (seedError) throw new Error(`Supabase (seed): ${seedError.message}`)
  }
}

async function fetchExistingUrls(supabase) {
  const pins = new Map()
  const pageSize = 1000
  let from = 0

  while (true) {
    const { data, error } = await supabase
      .from('pins')
      .select('source_url, added_by, raw_data, title, description, duration, image_url, media_url, type')
      .range(from, from + pageSize - 1)
    if (error) throw new Error(`Supabase: ${error.message}`)
    if (!data || data.length === 0) break
    for (const row of data) {
      const canonical = canonicalPinUrl(row.source_url)
      if (canonical) {
        pins.set(canonical, row)
      }
    }
    if (data.length < pageSize) break
    from += pageSize
  }

  return pins
}

async function clickText(page, texts) {
  for (const text of texts) {
    const clicked = await page.evaluate((wanted) => {
      const elements = Array.from(document.querySelectorAll('button, [role="button"], a'))
      const target = elements.find((element) => {
        const label = (element.innerText || element.textContent || '').trim().toLowerCase()
        return label && label.includes(wanted.toLowerCase())
      })
      if (target) {
        target.click()
        return true
      }
      return false
    }, text)
    if (clicked) {
      await sleep(800)
      return true
    }
  }
  return false
}

async function typeFirst(page, selectors, value) {
  for (const selector of selectors) {
    const element = await page.$(selector)
    if (element) {
      await element.click({ clickCount: 3 }).catch(() => {})
      await element.type(value, { delay: 25 })
      return true
    }
  }
  return false
}

async function login(page, email, password) {
  console.log('Iniciando sesion en Pinterest...')
  await page.goto('https://www.pinterest.com/login/', { waitUntil: 'networkidle2', timeout: 60_000 })
  await clickText(page, ['Aceptar todas', 'Accept all', 'Aceptar', 'Accept'])

  const emailOk = await typeFirst(page, ['input[name="id"]', '#email', 'input[type="email"]'], email)
  if (!emailOk) {
    throw new Error('No se encontro el campo de email de Pinterest (puede haber cambiado).')
  }

  let passwordOk = await typeFirst(
    page,
    ['input[name="password"]', '#password', 'input[type="password"]'],
    password,
  )
  if (!passwordOk) {
    await page.keyboard.press('Enter').catch(() => {})
    await sleep(2500)
    passwordOk = await typeFirst(
      page,
      ['input[name="password"]', '#password', 'input[type="password"]'],
      password,
    )
  }
  if (!passwordOk) {
    throw new Error('No se encontro el campo de contrasena de Pinterest (puede haber cambiado).')
  }

  await page.keyboard.press('Enter').catch(() => {})
  await sleep(1500)

  if (page.url().includes('/login')) {
    const submit = await page.$('button[type="submit"]')
    const clickedSubmit = submit ? await submit.click().then(() => true).catch(() => false) : false
    if (!clickedSubmit) await clickText(page, ['Iniciar sesion', 'Log in', 'Iniciar sesión'])
    await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60_000 }).catch(() => {})
  }
  await sleep(4000)

  if (page.url().includes('/login')) {
    throw new Error(
      'El login de Pinterest no se completo. Puede pedir captcha o verificacion en dos pasos. Inicia sesion manualmente y guarda las cookies en el secret PINTEREST_COOKIES.',
    )
  }

  console.log('Sesion iniciada.')
}

async function applyCookies(page) {
  const raw = (process.env.PINTEREST_COOKIES || '').trim()
  if (!raw) return false

  const parsed = parsePinterestCookies(raw)
  const sameSite = (value) => {
    const normalized = String(value || '').toLowerCase()
    if (normalized === 'strict') return 'Strict'
    if (normalized === 'lax') return 'Lax'
    if (normalized === 'none' || normalized === 'no_restriction') return 'None'
    return undefined
  }
  const cookies = parsed
    .filter((cookie) => cookie && cookie.name && cookie.value)
    .map((cookie) => ({
      name: cookie.name,
      value: cookie.value,
      domain: cookie.domain || '.pinterest.com',
      path: cookie.path || '/',
      secure: cookie.secure !== false,
      httpOnly: Boolean(cookie.httpOnly),
      sameSite: sameSite(cookie.sameSite),
      expires: cookie.expirationDate ? Math.floor(cookie.expirationDate) : undefined,
    }))
  if (cookies.length === 0) {
    throw new Error('PINTEREST_COOKIES no contiene cookies con nombre y valor.')
  }
  await page.setCookie(...cookies)
  console.log(`Aplicadas ${cookies.length} cookies de Pinterest.`)
  return true
}

async function scrapeBoard() {
  const email = (process.env.PINTEREST_EMAIL || '').trim()
  const password = (process.env.PINTEREST_PASSWORD || '').trim()

  const browser = await puppeteer.launch({
    headless: 'new',
    protocolTimeout: 900_000,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-blink-features=AutomationControlled',
      '--lang=es-ES',
    ],
  })

  try {
    const page = await browser.newPage()
    await page.setUserAgent(UA)
    await page.setViewport({ width: 1366, height: 1000 })
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false })
    })
    page.setDefaultNavigationTimeout(60_000)
    page.setDefaultTimeout(60_000)

    const usedCookies = await applyCookies(page)
    if (!usedCookies && email && password) {
      await login(page, email, password)
    } else if (!usedCookies && (!email || !password)) {
      console.log('Sin credenciales de Pinterest: se intentara el tablero publico.')
    }

    console.log('Cargando el tablero...')
    await page.goto(BOARD_URL, { waitUntil: 'domcontentloaded', timeout: 120_000 })

    const finalUrl = page.url()
    if (/\/login|\/ideas/.test(finalUrl)) {
      throw new Error(
        `Pinterest no mostro el tablero (URL final: ${finalUrl}). Comprueba BOARD_URL, que la cuenta tenga acceso y que el login funcione.`,
      )
    }

    await page.waitForSelector('a[href*="/pin/"]', { timeout: 60_000 }).catch(() => {
      throw new Error(`Pinterest no mostro pines en el tablero (URL final: ${finalUrl}).`)
    })

    const pins = await autoScrollAndCollect(page, MAX_PINS)
    return pins
  } finally {
    await browser.close().catch(() => {})
  }
}

async function autoScrollAndCollect(page, maxPins) {
  return page.evaluate(
    async ({ target, timeoutMs }) => {
      const pinId = (href) => {
        const match = String(href || '').match(/\/pin\/(\d+)/)
        return match ? match[1] : null
      }

      const bestImage = (img) => {
        const srcset = img.getAttribute('srcset') || ''
        let best = img.currentSrc || img.src || ''
        let bestWidth = 0
        for (const part of srcset.split(',')) {
          const [url, width] = part.trim().split(/\s+/)
          const parsed = parseInt(width || '0', 10) || 0
          if (url && parsed > bestWidth) {
            best = url
            bestWidth = parsed
          }
        }
        return best
      }

      const collected = new Map()
      const started = Date.now()
      let lastCount = 0
      let lastHeight = 0
      let stableTicks = 0

      await new Promise((resolve) => {
        const timer = setInterval(() => {
          const anchors = document.querySelectorAll('a[href*="/pin/"]')
          for (const anchor of anchors) {
            const id = pinId(anchor.href)
            if (!id || collected.has(id)) continue
            const img = anchor.querySelector('img')
            const video = anchor.querySelector('video')
            const source = anchor.querySelector('video source')
            const videoUrl = [
              source ? source.src : null,
              video ? video.getAttribute('src') : null,
              video ? video.currentSrc : null,
              video ? video.src : null,
            ]
              .find((url) => typeof url === 'string' && /^https?:\/\//i.test(url)) || null
            collected.set(id, {
              id,
              url: `https://www.pinterest.com/pin/${id}/`,
              image: img ? bestImage(img) : null,
              alt: img ? img.alt || null : null,
              video: videoUrl,
            })
          }

          window.scrollBy(0, 1400)

          const currentHeight = document.documentElement.scrollHeight
          if (collected.size === lastCount && currentHeight === lastHeight) stableTicks += 1
          else {
            stableTicks = 0
            lastCount = collected.size
            lastHeight = currentHeight
          }

          const reachedEnd =
            window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 300
          const timedOut = Date.now() - started > timeoutMs

          if (collected.size >= target || (reachedEnd && stableTicks >= 30) || timedOut) {
            clearInterval(timer)
            resolve()
          }
        }, 1200)
      })

      return Array.from(collected.values())
    },
    { target: maxPins, timeoutMs: 720_000 },
  )
}

main().catch((error) => {
  console.error('Error:', error.message)
  process.exit(1)
})
