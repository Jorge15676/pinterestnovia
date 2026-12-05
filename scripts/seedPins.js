const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')
const { loadEnv, requireEnv, mapSeedPins } = require('./helpers')

loadEnv()

async function main() {
  const supabaseUrl = requireEnv('SUPABASE_URL')
  const supabaseKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY')
  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const file = path.join(process.cwd(), 'pins.json')
  if (!fs.existsSync(file)) throw new Error('No existe pins.json en la raiz del proyecto')

  const rows = mapSeedPins(JSON.parse(fs.readFileSync(file, 'utf8')))
  console.log(`Importando ${rows.length} pines de pins.json a Supabase...`)

  for (let index = 0; index < rows.length; index += 50) {
    const chunk = rows.slice(index, index + 50)
    const { error } = await supabase.from('pins').upsert(chunk, { onConflict: 'source_url' })
    if (error) throw new Error(error.message)
    console.log(`  ${Math.min(index + chunk.length, rows.length)}/${rows.length}`)
  }

  console.log('Listo. Pines importados correctamente.')
}

main().catch((error) => {
  console.error('Error:', error.message)
  process.exit(1)
})
