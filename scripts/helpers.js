const fs = require('fs')
const path = require('path')

function loadEnv() {
  const file = path.join(process.cwd(), '.env.local')
  if (!fs.existsSync(file)) return
  try {
    if (typeof process.loadEnvFile === 'function') {
      process.loadEnvFile(file)
      return
    }
  } catch {
    // seguimos con el parser manual
  }
  const text = fs.readFileSync(file, 'utf8')
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const index = trimmed.indexOf('=')
    if (index <= 0) continue
    const key = trimmed.slice(0, index).trim()
    let value = trimmed.slice(index + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

function requireEnv(name) {
  const value = (process.env[name] || '').trim()
  if (!value) {
    throw new Error(`Falta la variable ${name}. Revisa .env.local o los secrets del repo.`)
  }
  return value
}

function parsePinterestCookies(value) {
  let raw = String(value || '').trim().replace(/^PINTEREST_COOKIES\s*=\s*/i, '')
  if (!raw) throw new Error('PINTEREST_COOKIES esta vacio.')

  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    const wrapped = raw.match(/^(['"])([\s\S]*)\1$/)
    if (!wrapped) {
      throw new Error('PINTEREST_COOKIES debe contener un array JSON de cookies.')
    }
    try {
      parsed = JSON.parse(wrapped[2])
    } catch {
      throw new Error('PINTEREST_COOKIES debe contener un array JSON de cookies.')
    }
  }

  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      throw new Error('PINTEREST_COOKIES debe contener un array JSON de cookies.')
    }
  }
  if (!Array.isArray(parsed)) {
    throw new Error('PINTEREST_COOKIES debe contener un array JSON de cookies.')
  }
  return parsed
}

function upgradeImage(url) {
  if (!url) return null
  const firstUrl = String(url).match(/https?:\/\/.*?(?=https?:\/\/|[\s"'<>]|$)/i)?.[0]
  if (!firstUrl) return null
  return firstUrl
    .replace('/vwebp/236x/', '/736x/')
    .replace('/vwebp/474x/', '/736x/')
    .replace('/236x/', '/736x/')
    .replace('/474x/', '/736x/')
    .replace(/\.webp(\?|$)/i, '.jpg$1')
}

function canonicalPinUrl(url) {
  if (!url) return null
  const match = String(url).match(/\/pin\/(\d+)/)
  return match ? `https://www.pinterest.com/pin/${match[1]}/` : null
}

const GENERIC_PATTERNS = [
  /this (?:may|might) contain/i,
  /this contains/i,
  /this pin was discovered/i,
  /discovered by/i,
  /image may contain/i,
  /may be an image of/i,
  /no photo description/i,
  /esta (?:imagen|foto) (?:puede|podria|podría) contener/i,
  /esto (?:puede|podria|podría) contener/i,
  /esta imagen contiene/i,
  /puede contener/i,
  /descubiert[oa] por/i,
  /descubre ideas/i,
]

function isGenericText(value) {
  if (!value) return true
  const text = String(value).trim()
  if (!text) return true
  return GENERIC_PATTERNS.some((pattern) => pattern.test(text))
}

function cleanPinText(value) {
  return isGenericText(value) ? null : String(value).trim()
}

function mapSeedPins(rawPins) {
  const seen = new Set()
  const mapped = []

  for (const raw of rawPins || []) {
    const source = canonicalPinUrl(raw['Pin URL'] || raw.source_url)
    if (!source || seen.has(source)) continue
    seen.add(source)
    const image = upgradeImage(raw['Pin Image'] || raw.image_url)
    mapped.push({
      title: cleanPinText(raw['Pin Title']),
      description: cleanPinText(raw['Pin Description']),
      duration: raw['Duration'] || null,
      image_url: image,
      media_url: image,
      source_url: source,
      type: raw['Duration'] ? 'video' : 'image',
      added_by: 'Pinterest',
      raw_data: raw,
    })
  }

  return mapped
}

async function sendTelegram(text, photoUrl) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim()
  if (!token || !chatId) return false

  async function send(method, body) {
    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      return response.ok
    } catch {
      return false
    }
  }

  if (photoUrl) {
    const characters = Array.from(text)
    const tooLongForCaption = characters.length > 1000
    const caption = tooLongForCaption ? `${characters.slice(0, 999).join('')}…` : text
    const photoSent = await send('sendPhoto', { chat_id: chatId, photo: photoUrl, caption })
    if (photoSent) {
      return tooLongForCaption
        ? send('sendMessage', { chat_id: chatId, text, disable_web_page_preview: true })
        : true
    }
    console.warn('[telegram] No se pudo adjuntar la foto; se enviará el mensaje con el enlace.')
  }

  return send('sendMessage', {
    chat_id: chatId,
    text,
    disable_web_page_preview: !photoUrl,
  })
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

module.exports = {
  loadEnv,
  requireEnv,
  parsePinterestCookies,
  upgradeImage,
  canonicalPinUrl,
  cleanPinText,
  mapSeedPins,
  sendTelegram,
  sleep,
}
