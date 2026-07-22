Scraping automático del board (opción añadida)
- He añadido `scripts/scrapeBoard.js` que usa Puppeteer para cargar la página pública del board, desplazarse hasta abajo para cargar todos los pins y extraer URL/título/imagen.
- Para usarlo localmente:

```bash
# instala dependencias (incluye puppeteer)
npm install

# exporta variables y ejecuta
SUPABASE_URL=https://<tu>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<tu-service-role> \
	node ./scripts/scrapeBoard.js "https://es.pinterest.com/jorgemb10/covi+jorge/"
```

El script insertará todos los pins nuevos en la tabla `pins`. Para detectar nuevos pins periódicamente, puedes ejecutar este script en un cron, GitHub Actions o Vercel Scheduled Functions.
# Private Pins (minimal)

Proyecto minimal para compartir pines entre 2 personas. Tecnologías: Next.js (App Router), Tailwind, Supabase.

Variables de entorno (.env):

- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- PINTEREST_WEBHOOK_SECRET (opcional)

Pasos para ejecutar localmente:

1. Copia `.env.example` a `.env.local` y completa las variables.
2. Instala dependencias:

```bash
npm install
```

3. Inicia en modo desarrollo:

```bash
npm run dev
```

4. Abrir http://localhost:3000

Deploy en Vercel: conectar repo y añadir variables de entorno en el dashboard (usar las mismas claves). Asegúrate de no exponer la service role key en el cliente.

- Establece la rama principal y publica el proyecto.
- Configura las variables en Vercel: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `PINTEREST_WEBHOOK_SECRET`.
- No subas `SUPABASE_SERVICE_ROLE_KEY` a Vercel como variable pública.

Acceso público para tu novia:
- Una vez desplegado, comparte la URL de Vercel con ella.
- Los comentarios guardan nombre y equipo de la persona que los escribe.
- Cada dispositivo recuerda el nombre y equipo en `localStorage`, por lo que si cada uno usa su propio móvil/iPad/ordenador, podrá escribir con su identificación.

Webhook Pinterest:
- Configura para que haga POST a `https://TU_DOMINIO/api/webhooks/pinterest` e incluye header `x-webhook-secret` con el valor `PINTEREST_WEBHOOK_SECRET`.

Importador manual:
- Pega un enlace de Pinterest en la caja de import en la cabecera y se intentará extraer meta tags para crear el pin.

Importación masiva desde una lista
- Puedes crear un archivo `pins.txt` con una URL de Pin por línea.
- Ejecuta (asegúrate de tener `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en tu entorno):

```bash
npm run import-pins -- ./pins.txt
```

El script `scripts/importPins.js` recuperará meta tags de cada URL y las insertará en la tabla `pins`.
