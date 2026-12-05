export function upgradePinImage(url?: string | null) {
  if (!url) return null
  return url
    .replace('/vwebp/236x/', '/736x/')
    .replace('/vwebp/474x/', '/736x/')
    .replace('/236x/', '/736x/')
    .replace('/474x/', '/736x/')
    .replace(/\.webp(\?|$)/i, '.jpg$1')
}

export function isVideoUrl(url?: string | null) {
  if (!url) return false
  return /\.(mp4|webm|mov|ogg|m4v)(\?|$)/i.test(url) || /\/videos\//i.test(url) || /\.m3u8(\?|$)/i.test(url)
}
