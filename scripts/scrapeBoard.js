const puppeteer = require('puppeteer');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const pEmail = process.env.PINTEREST_EMAIL;
const pPass = process.env.PINTEREST_PASSWORD;
const boardUrl = process.argv[2] || 'https://es.pinterest.com/jorgemb10/covi+jorge/';

if (!supabaseUrl || !supabaseKey) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

(async () => {
  console.log('Iniciando navegador...');
  const browser = await puppeteer.launch({ 
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const seenVideoUrls = new Set();

  page.on('request', (req) => {
    const url = req.url();
    if (/\.(mp4|webm|m3u8)(\?|$)/i.test(url) || /\/videos\//i.test(url)) {
      seenVideoUrls.add(url);
    }
  });

  page.on('response', async (res) => {
    try {
      const url = res.url();
      const type = (res.headers()['content-type'] || '').toLowerCase();
      if (!type.includes('json') && !type.includes('text') && !type.includes('javascript')) return;
      const text = await res.text();
      const matches = text.match(/https:\/\/[^\"'\s>]+\.(?:mp4|webm|m3u8)/gi) || [];
      matches.forEach((m) => seenVideoUrls.add(m));
      if (/graphql|resource/i.test(url)) {
        const posterMatches = text.match(/https:\/\/i\.pinimg\.com\/[^\"'\s>]+/gi) || [];
        posterMatches.forEach((m) => seenVideoUrls.add(m));
      }
    } catch (e) {
      // ignore noisy responses
    }
  });

  // Si hay credenciales, iniciar sesión
  if (pEmail && pPass) {
    console.log('Iniciando sesión en Pinterest...');
    try {
      await page.goto('https://www.pinterest.com/login/', { waitUntil: 'networkidle2', timeout: 60000 });
      await page.type('#email', pEmail);
      await page.type('#password', pPass);
      await page.click('button[type="submit"]');
      await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 });
      console.log('Sesión iniciada correctamente.');
    } catch (e) {
      console.warn('No se pudo completar el login automático, intentando raspado directo...');
    }
  }

  console.log(`Cargando tablero: ${boardUrl}`);
  await page.goto(boardUrl, { waitUntil: 'networkidle2', timeout: 60000 });

  console.log('Extrayendo pines...');
  const pins = await autoScrollAndCollect(page, 150);

  const normalizedPins = pins.map((pin) => {
    const directVideo = [...seenVideoUrls].find((url) => /\.(mp4|webm|m3u8)(\?|$)/i.test(url) || /\/videos\//i.test(url)) || null;
    const hasVideo = pin.type === 'video' || Boolean(directVideo) || Boolean(pin.media_url && /\.(mp4|webm|m3u8)(\?|$)/i.test(pin.media_url));
    return {
      ...pin,
      media_url: directVideo || pin.media_url || pin.image_url || null,
      type: hasVideo ? 'video' : 'image',
      description: pin.description || null,
      duration: pin.duration || null,
      board_url: boardUrl,
      raw_data: pin,
    };
  });

  console.log(`\n¡Encontrados ${normalizedPins.length} pines en total!`);

  for (const pin of normalizedPins) {
    await supabase.from('pins').upsert(pin, { onConflict: 'source_url' });
  }

  console.log('Sincronizados en Supabase con éxito.');
  await browser.close();
})();

async function autoScrollAndCollect(page, maxPins) {
  return await page.evaluate(async (target) => {
    const collectedPins = new Map();
    await new Promise((resolve) => {
      let sameCountTicks = 0;
      const timer = setInterval(() => {
        const pinElements = document.querySelectorAll('a[href*="/pin/"]');
        pinElements.forEach((el) => {
          const href = el.href;
          if (href && !collectedPins.has(href)) {
            const img = el.querySelector('img');
            const video = el.querySelector('video');
            const imageUrl = img ? img.src : null;
            const mediaUrl = video ? (video.currentSrc || video.src) : null;
            collectedPins.set(href, {
              source_url: href,
              image_url: imageUrl,
              media_url: mediaUrl,
              type: mediaUrl ? 'video' : 'image',
              title: img ? (img.alt || 'Pin de Pinterest') : 'Pin de Pinterest'
            });
          }
        });

        window.scrollBy(0, 1000);

        if (collectedPins.size >= target || sameCountTicks >= 15) {
          clearInterval(timer);
          resolve();
        }

        if (document.documentElement.scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 200) {
          sameCountTicks++;
        } else {
          sameCountTicks = 0;
        }
      }, 1200);
    });
    return Array.from(collectedPins.values());
  }, maxPins);
}