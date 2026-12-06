export function upgradePinImage(url?: string | null) {
  if (!url) return null
  const firstUrl = url.match(/https?:\/\/.*?(?=https?:\/\/|[\s"'<>]|$)/i)?.[0]
  if (!firstUrl) return null
  return firstUrl
    .replace('/vwebp/236x/', '/736x/')
    .replace('/vwebp/474x/', '/736x/')
    .replace('/236x/', '/736x/')
    .replace('/474x/', '/736x/')
    .replace(/\.webp(\?|$)/i, '.jpg$1')
}

export function isVideoUrl(url?: string | null) {
  if (!url) return false
  return /\.(mp4|webm|mov|ogg|m4v|m3u8)(?:[?#]|$)/i.test(url) || /\/videos\//i.test(url)
}

export function getPinVideoSource(pin: {
  type?: string | null
  media_url?: string | null
  image_url?: string | null
}) {
  const source = pin.media_url?.trim()
  if (!source) return null
  if (isVideoUrl(source)) return source
  return pin.type === 'video' && source !== pin.image_url ? source : null
}

export function isVideoPin(pin: {
  type?: string | null
  media_url?: string | null
  image_url?: string | null
}) {
  return pin.type === 'video' || Boolean(getPinVideoSource(pin))
}
