# Board Covita y Jorge 🌻🐸❤️

Una página compartida para ver los pines del tablero de Pinterest, reaccionar y conversar. Los dos veis lo mismo,
se actualiza sola y avisa por Telegram cuando hay novedades.

## Que incluye

- Galeria con todos los pines del tablero (imagenes y videos).
- Reproducción de vídeos desde las tarjetas y el panel, incluidos streams HLS compatibles.
- Panel lateral de comentarios con respuestas anidadas.
- Reacciones con emoji por pin; Jorge y Covita pueden tener reacciones distintas, con accesos rápidos y un selector con el catálogo completo de emojis.
- Elegir perfil: **Jorge** o **Covita** (se recuerda en el dispositivo y se puede cambiar arriba).
- Cambiar el color identificativo de cada perfil; se guarda y comparte entre dispositivos.
- Cambiar los nombres de ambos perfiles; se guardan y comparten entre dispositivos.
- Sincronizacion automatica del tablero cada 30 minutos con GitHub Actions.
- Boton **Sincronizar tablero** para lanzarla al momento.
- Boton **Anadir un pin** para pegar un enlace manualmente.
- Avisos por Telegram cuando se añaden pines nuevos o cuando Covita comenta.
- Funciona en modo local (solo tu PC) si todavia no has creado Supabase.

## 1. Crear Supabase (para que los dos veais lo mismo)

1. Entra en [supabase.com](https://supabase.com) y crea un proyecto nuevo (plan gratis).
2. En **Project Settings > API** copia:
   - `Project URL` -> `SUPABASE_URL`
   - `anon public` -> `SUPABASE_ANON_KEY`
   - `service_role` -> `SUPABASE_SERVICE_ROLE_KEY` (esta es secreta, solo para el servidor)
3. Abre **SQL Editor > New query**, pega todo el contenido de [`supabase.sql`](./supabase.sql) y pulsa **Run**.
4. Copia `.env.example` a `.env.local` y rellena esas tres claves.
5. (Opcional) Importa los 154 pines que ya tienes guardados:

```bash
npm install
npm run seed
```

La sincronizacion tambien importa `pins.json` automaticamente si la base esta vacia.

Si Supabase ya estaba creado, vuelve a ejecutar `supabase.sql` para crear las tablas de reacciones y nombres compartidos
y añadir el color compartido de los perfiles.

> Si no configuras Supabase, la app arranca en **modo local**: veras los pines de `pins.json` y los comentarios se
> guardaran en `data/local-db.json`, solo en ese ordenador.

## 2. Avisos por Telegram

1. En Telegram busca **@BotFather**, escribe `/newbot` y sigue los pasos. Te dara un token.
2. Escribe cualquier mensaje a tu bot nuevo.
3. Abre en el navegador:
   `https://api.telegram.org/bot<TU_TOKEN>/getUpdates`
   y busca `"chat":{"id":...}`. Ese numero es tu `TELEGRAM_CHAT_ID`.
4. Pon ambos valores en `.env.local`:

```env
TELEGRAM_BOT_TOKEN=123456:ABC...
TELEGRAM_CHAT_ID=123456789
```

Cuando Covita comente o se detecten pines nuevos, te llegará un mensaje con un enlace directo al pin. Para que los avisos funcionen en la nube,
anade tambien estos dos valores como **secrets** del repositorio (paso 4).

## 3. Sincronizar el tablero de Pinterest

El tablero es privado, asi que GitHub Actions necesita entrar con tu cuenta de Pinterest.

En el repositorio de GitHub: **Settings > Secrets and variables > Actions > New repository secret**. Crea:

| Secret | Valor |
| --- | --- |
| `SUPABASE_URL` | URL del proyecto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key |
| `BOARD_URL` | `https://www.pinterest.com/jorgemb10/covi%2Bjorge/` |
| `PINTEREST_EMAIL` | tu email de Pinterest |
| `PINTEREST_PASSWORD` | tu contrasena de Pinterest |
| `PINTEREST_COOKIES` | opcional, ver abajo |
| `TELEGRAM_BOT_TOKEN` | token del bot |
| `TELEGRAM_CHAT_ID` | tu chat id |
| `APP_URL` | URL publica de la web en Vercel |

El workflow [`sync-board.yml`](./.github/workflows/sync-board.yml) se ejecuta cada 30 minutos y tambien se puede
lanzar a mano desde la pestana **Actions > Sincronizar tablero de Pinterest > Run workflow**.
El límite de captura es de 2000 pines por ejecución, suficiente para importar los 1432 pines actuales del tablero.
La página consulta Supabase en páginas para poder mostrar más de 1000 pines. En la primera ejecución manual se
añaden los pines que falten sin duplicar los ya guardados. `pins.json` solo es una copia inicial de respaldo;
ejecutar `npm run seed` por sí solo no importa todo el tablero actual.
Si el tablero supera los 2000 pines, sube `MAX_PINS` en este workflow. Las ejecuciones automáticas agregan pines
nuevos; no borran de Supabase los que se quiten después de Pinterest.

### Si Pinterest pide captcha o verificacion

Pinterest a veces bloquea el login automatico desde la nube. La solucion mas fiable es exportar las cookies de tu
navegador ya logueado:

1. Instala la extension **Cookie-Editor** en Chrome.
2. Entra en `pinterest.com` con tu cuenta.
3. Abre Cookie-Editor, pulsa **Export** y copia el JSON.
4. Pega ese JSON como contenido del secret `PINTEREST_COOKIES`.

Las cookies caducan cada cierto tiempo; si un dia la sincronizacion falla, vuelve a exportarlas.

## 4. Boton "Sincronizar tablero" desde la web

El boton lanza el workflow de GitHub al instante.

1. Crea un token en GitHub: **Settings > Developer settings > Personal access tokens > Fine-grained tokens**.
   - Acceso solo al repositorio `pinterestnovia`.
   - Permiso **Actions: Read and write**.
2. Anade a `.env.local` (y a Vercel):

```env
GITHUB_DISPATCH_TOKEN=github_pat_...
GITHUB_REPO=Jorge15676/pinterestnovia
SYNC_WORKFLOW_FILE=sync-board.yml
GITHUB_REF=main
```

Si no lo configuras, el boton solo mostrara un aviso; la sincronizacion automatica cada 30 minutos seguira
funcionando.

## 5. Publicar en Vercel

1. Entra en [vercel.com](https://vercel.com), importa el repositorio `pinterestnovia`.
2. En **Environment Variables** anade:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DATA_BACKEND=supabase`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `APP_URL` (la URL pública que te dé Vercel)
   - `GITHUB_DISPATCH_TOKEN`, `GITHUB_REPO`, `SYNC_WORKFLOW_FILE`, `GITHUB_REF` (opcionales)
3. Despliega y comparte la URL con Covita.

El remoto Git `pinterestnovia` ya está configurado en este proyecto. Para publicar cambios desde esta carpeta,
revisa `git status`, crea un commit y ejecuta `git push pinterestnovia main`. `.env.local` está excluido por
`.gitignore`; no subas claves al repositorio.

Nunca pongas `SUPABASE_SERVICE_ROLE_KEY` en una variable `NEXT_PUBLIC_*`.

## Uso diario

- Elegís "Soy Jorge" o "Soy Covita" la primera vez.
- Pulsais un pin y se abre el panel de comentarios al lado (en el movil, a pantalla completa).
- **Responder** crea una respuesta dentro del mismo hilo.
- **Sincronizar tablero** trae los pines nuevos al momento.
- La pagina se refresca sola cada 15 segundos, asi que lo que escriba uno lo ve el otro casi al instante.

## Como funcionan los avisos

- Se avisa por Telegram cuando la sincronizacion encuentra pines nuevos en el tablero.
- Pinterest no dice quien anadio cada pin, asi que el aviso es generico ("hay N pines nuevos").
- Si Covita añade un pin con el botón **Añadir un pin**, el aviso incluye un enlace directo al pin.
- Cada comentario de Covita también genera un aviso con enlace directo al pin.

## Problemas frecuentes

- **"Pinterest no mostro el tablero"**: revisa `BOARD_URL`, que la cuenta tenga acceso al tablero y que
  `PINTEREST_EMAIL` / `PINTEREST_PASSWORD` sean correctos. Si hay captcha, usa `PINTEREST_COOKIES`.
- **"Modo local" en la cabecera**: Supabase no esta configurado o no responde. Revisa las claves y que hayas
  ejecutado `supabase.sql`.
- **No llegan avisos**: comprueba el token del bot y que hayas escrito antes al bot. El `chat_id` debe ser el tuyo.
- **Una imagen no carga**: abre el pin original con **Ver en Pinterest**. Pinterest a veces bloquea imagenes sueltas.

## Desarrollo

```bash
npm install
npm run dev
# http://localhost:3000
```

Otros comandos:

```bash
npm run seed       # importa pins.json a Supabase
npm run sync       # sincroniza el tablero una vez (requiere login)
npm run typecheck  # comprueba TypeScript
npm run build      # compila para produccion
```
