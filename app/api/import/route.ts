import { NextResponse } from 'next/server'
import { supabaseServer } from '../../../lib/supabaseClient'

function findMetaContent(html: string, property: string) {
  const regex = new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`, 'i')
  const match = html.match(regex)
  return match ? match[1] : null
}

function findVideoUrl(html: string) {
  const patterns = [
    /"url"\s*:\s*"(https:\/\/v1\.pinimg\.com\/videos\/[^"]+\.(?:mp4|webm))"/gi,
    /"contentUrl"\s*:\s*"(https:\/\/v1\.pinimg\.com\/videos\/[^"]+\.(?:mp4|webm))"/gi,
    /"url"\s*:\s*"(https:\/\/i\.pinimg\.com\/videos\/[^"]+\.(?:mp4|webm))"/gi,
    /"contentUrl"\s*:\s*"(https:\/\/i\.pinimg\.com\/videos\/[^"]+\.(?:mp4|webm))"/gi,
    /https:\/\/v1\.pinimg\.com\/videos\/[\w\/\-]+\.(?:mp4|webm)/gi,
    /https:\/\/i\.pinimg\.com\/videos\/[\w\/\-]+\.(?:mp4|webm)/gi,
    /https:\/\/i\.pinimg\.com\/originals\/[\w\/\-]+\.(?:mp4|webm)/gi,
    /https:\/\/[^\s"']+\.m3u8/gi
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(html)
    if (match && match[1]) return match[1]
  }
  return null
}

async function fetchOG(url: string) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
    const html = await res.text()
    const title = findMetaContent(html, 'og:title') || findMetaContent(html, 'twitter:title') || findMetaContent(html, 'title') || url
    const image = findMetaContent(html, 'og:image') || findMetaContent(html, 'twitter:image') || null
    const video = findVideoUrl(html)
    const type = video ? 'video' : 'image'
    return { title, image, video, type }
  } catch (e) {
    return { title: url, image: null, video: null, type: 'image' }
  }
}

export async function POST(req: Request) {
  const body = await req.json()
  const { url } = body
  if (!url) return NextResponse.json({ error: 'missing url' }, { status: 400 })

  const og = await fetchOG(url)
  const sb = supabaseServer()
  const { data, error } = await sb
    .from('pins')
    .insert([{ title: og.title, image_url: og.image, media_url: og.video || og.image, type: og.type, source_url: url }])
    .select()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const pin = Array.isArray(data) ? data[0] : null
  return NextResponse.json({ pin })
}
