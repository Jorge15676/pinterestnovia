const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

function normalizePin(rawPin) {
  const title = (rawPin['Pin Title'] || rawPin['Pin Description'] || 'Untitled pin').trim()
  const source_url = rawPin['Pin URL'] || rawPin.source_url || ''
  const image_url = rawPin['Pin Image'] || rawPin.image_url || null
  const duration = (rawPin['Duration'] || '').trim()
  const hasVideoSignal = Boolean(duration)

  return {
    title,
    description: rawPin['Pin Description'] || rawPin.description || null,
    duration: duration || null,
    source_url,
    board_url: rawPin.board_url || null,
    image_url,
    media_url: image_url,
    type: hasVideoSignal ? 'video' : 'image',
    raw_data: rawPin,
  }
}

function isVideoUrl(url = '') {
  return /\.(mp4|webm|mov|ogg|m4v)(\?|$)/i.test(url) || /\/videos\//i.test(url) || /\.m3u8(\?|$)/i.test(url)
}

function pickBestImage(images = [], fallback = null) {
  const unique = []
  const seen = new Set()

  for (const img of images) {
    const src = img?.src || ''
    if (!src || seen.has(src)) continue
    seen.add(src)
    unique.push({
      src,
      width: Number(img?.width || 0),
      height: Number(img?.height || 0),
      area: Number(img?.width || 0) * Number(img?.height || 0),
    })
  }

  const sorted = unique
    .filter((img) => /i\.pinimg\.com/i.test(img.src))
    .sort((a, b) => (b.area || 0) - (a.area || 0) || (b.width || 0) - (a.width || 0))

  return sorted[0]?.src || fallback
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function withTimeout(promise, ms, label) {
  let timeoutId
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`${label} excedió ${ms}ms`)), ms)
  })

  try {
    return await Promise.race([promise, timeoutPromise])
  } finally {
    clearTimeout(timeoutId)
  }
}

async function resolvePinFromUrl(page, rawPin) {
  const sourceUrl = rawPin['Pin URL'] || rawPin.source_url
  const pageHints = {
    title: (rawPin['Pin Title'] || rawPin['Pin Description'] || 'Untitled pin').trim(),
    image_url: rawPin['Pin Image'] || rawPin.image_url || null,
    media_url: rawPin['Pin Image'] || rawPin.image_url || null,
    type: rawPin['Duration'] ? 'video' : 'image',
    source_url: sourceUrl,
  }

  if (!sourceUrl) return pageHints

  const requestUrls = []

  const onRequest = (req) => {
    const reqUrl = req.url()
    if (/pinimg|video|m3u8|mp4|webm/i.test(reqUrl)) requestUrls.push(reqUrl)
  }

  page.on('request', onRequest)

  let pageData = {
    title: pageHints.title,
    images: [],
    videos: [],
    sources: [],
    resources: [],
  }

  try {
    await page.goto(sourceUrl, { waitUntil: 'domcontentloaded', timeout: 15000 })
    await sleep(1200)

    pageData = await page.evaluate(() => {
    const meta = (selector) => document.querySelector(selector)?.getAttribute('content') || null
    const title = meta('meta[property="og:title"]') || meta('meta[name="twitter:title"]') || document.title || ''

    const images = [...document.querySelectorAll('img')].map((img) => ({
      src: img.currentSrc || img.src || '',
      width: img.naturalWidth || img.width || 0,
      height: img.naturalHeight || img.height || 0,
      alt: img.alt || '',
    }))

    const videos = [...document.querySelectorAll('video')].map((video) => ({
      src: video.currentSrc || video.src || '',
      poster: video.poster || '',
    }))

    const sources = [...document.querySelectorAll('video source')].map((source) => source.src || '').filter(Boolean)

    const resources = performance.getEntriesByType('resource').map((entry) => entry.name)

      return { title, images, videos, sources, resources }
    })
  } catch (error) {
    console.warn(`  ⚠️  No se pudo resolver plenamente ${sourceUrl}: ${error.message}`)
  } finally {
    page.removeListener('request', onRequest)
  }

  const directVideo = [
    ...requestUrls,
    ...pageData.resources,
    ...pageData.videos.map((video) => video.src),
    ...pageData.sources,
  ].find((url) => isVideoUrl(url)) || null

  const poster = pickBestImage(pageData.images, pageHints.image_url)
  const title = (pageData.title || pageHints.title || 'Untitled pin').trim()
  const type = directVideo || pageHints.type === 'video' ? 'video' : 'image'

  return {
    title,
    source_url: sourceUrl,
    image_url: poster,
    media_url: directVideo || poster,
    type,
  }
}

(async () => {
  // Busca pins.json en la raíz del proyecto
  const jsonPath = path.join(__dirname, '../pins.json');

  if (!fs.existsSync(jsonPath)) {
    console.error('❌ No se encontró el archivo pins.json en la raíz del proyecto.');
    console.log('Asegúrate de mover el archivo pins.json descargado a la carpeta:');
    console.log(path.resolve(__dirname, '..'));
    process.exit(1);
  }

  const rawData = fs.readFileSync(jsonPath, 'utf-8');
  const pins = JSON.parse(rawData);
  const limitRaw = Number(process.env.IMPORT_LIMIT || 0)
  const pinsToImport = Number.isFinite(limitRaw) && limitRaw > 0 ? pins.slice(0, limitRaw) : pins;

  console.log(`Cargando ${pinsToImport.length}/${pins.length} pines a Supabase...`);

  let savedCount = 0;
  let videoCount = 0;
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 1200 })
  page.setDefaultNavigationTimeout(15000)
  page.setDefaultTimeout(15000)

  for (const [index, pin] of pinsToImport.entries()) {
    const rawUrl = pin['Pin URL'] || pin.source_url || 'sin-url'
    console.log(`Procesando ${index + 1}/${pinsToImport.length}: ${rawUrl}`)

    let normalizedPin
    try {
      normalizedPin = await withTimeout(resolvePinFromUrl(page, pin), 20000, `Resolver pin ${rawUrl}`)
    } catch (error) {
      console.warn(`  ⚠️  ${error.message}`)
      normalizedPin = normalizePin(pin)
    }
    if (normalizedPin.type === 'video') videoCount++

    const { error } = await supabase
      .from('pins')
      .upsert(normalizedPin, { onConflict: 'source_url' });

    if (error) {
      console.error(`Error al guardar ${normalizedPin.source_url}:`, error.message);
    } else {
      savedCount++;
      console.log(`  ✓ guardado como ${normalizedPin.type}`)
    }
  }

  await browser.close()

  console.log(`\n¡Éxito! Se han insertado/actualizado ${savedCount} pines en Supabase.`);
  console.log(`Pines detectados como video por duración: ${videoCount}`);
})();