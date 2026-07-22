#!/usr/bin/env node
/*
  Usage: node importPins.js [file]
  file: path to a newline-separated file with pin URLs (default: pins.txt)

  Requires env:
    SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
*/
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

const file = process.argv[2] || 'pins.txt'
const fp = path.resolve(process.cwd(), file)
if (!fs.existsSync(fp)) {
  console.error('File not found:', fp)
  process.exit(1)
}

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

async function fetchOG(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
    const html = await res.text()
    const titleMatch = html.match(/<meta property=(?:\"|')og:title(?:\"|') content=(?:\"|')([^\"']+)(?:\"|')/) || html.match(/<title>([^<]+)</)
    const imgMatch = html.match(/<meta property=(?:\"|')og:image(?:\"|') content=(?:\"|')([^\"']+)(?:\"|')/)
    const title = titleMatch ? titleMatch[1] : url
    const image = imgMatch ? imgMatch[1] : null
    return { title, image }
  } catch (e) {
    return { title: url, image: null }
  }
}

async function main() {
  const data = fs.readFileSync(fp, 'utf8')
  const urls = data.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  console.log('Found', urls.length, 'urls')

  for (const url of urls) {
    try {
      console.log('\nProcessing', url)
      const og = await fetchOG(url)
      const { data: inserted, error } = await supabase.from('pins').insert([{ title: og.title, image_url: og.image, source_url: url }]).select().single()
      if (error) {
        console.error('Supabase error:', error.message)
      } else {
        console.log('Inserted pin id=', inserted.id)
      }
      // be polite
      await new Promise(r => setTimeout(r, 600))
    } catch (e) {
      console.error('Error processing', url, e.message)
    }
  }
}

main().then(() => console.log('\nDone')).catch(err => { console.error(err); process.exit(1) })
