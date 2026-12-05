# Nuestro Tablon

Una pagina privada para ver todos los pines del tablero de Pinterest que tenemos en pareja, con una ventana de
comentarios al lado para escribir y responder. Los dos veis lo mismo, se actualiza sola y avisa por Telegram cuando
hay algo nuevo.

## Que incluye

- Galeria con todos los pines del tablero (imagenes y videos).
- Panel lateral de comentarios con respuestas anidadas.
- Reacciones con emoji por pin; Novio y Novia pueden tener una reaccion distinta, con accesos rapidos y un selector con el catalogo completo de emojis.
- Elegir rol: **Novio** o **Novia** (se recuerda en el dispositivo y se puede cambiar arriba).
- Sincronizacion automatica del tablero cada 30 minutos con GitHub Actions.
- Boton **Sincronizar tablero** para lanzarla al momento.
- Boton **Anadir un pin** para pegar un enlace manualmente.
- Avisos por Telegram cuando se anaden pines nuevos o cuando la novia comenta.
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

Si Supabase ya estaba creado, vuelve a ejecutar `supabase.sql` para crear la tabla de reacciones.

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

Cuando la novia comente o se detecten pines nuevos, te llegara un mensaje. Para que los avisos funcionen en la nube,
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
   - Acceso solo al repositorio `NoviaPinterest`.
   - Permiso **Actions: Read and write**.
2. Anade a `.env.local` (y a Vercel):

```env
GITHUB_DISPATCH_TOKEN=github_pat_...
GITHUB_REPO=jorgemb10/NoviaPinterest
SYNC_WORKFLOW_FILE=sync-board.yml
GITHUB_REF=main
```

Si no lo configuras, el boton solo mostrara un aviso; la sincronizacion automatica cada 30 minutos seguira
funcionando.

## 5. Publicar en Vercel

1. Entra en [vercel.com](https://vercel.com), importa el repositorio `NoviaPinterest`.
2. En **Environment Variables** anade:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
   - `APP_URL` (la URL que te de Vercel, por ejemplo `https://nuestro-tablon.vercel.app`)
   - `GITHUB_DISPATCH_TOKEN`, `GITHUB_REPO`, `SYNC_WORKFLOW_FILE`, `GITHUB_REF` (opcionales)
3. Despliega y comparte la URL con tu novia.

Nunca pongas `SUPABASE_SERVICE_ROLE_KEY` en una variable `NEXT_PUBLIC_*`.

## Uso diario

- Elegis "Soy el novio" o "Soy la novia" la primera vez.
- Pulsais un pin y se abre el panel de comentarios al lado (en el movil, a pantalla completa).
- **Responder** crea una respuesta dentro del mismo hilo.
- **Sincronizar tablero** trae los pines nuevos al momento.
- La pagina se refresca sola cada 15 segundos, asi que lo que escriba uno lo ve el otro casi al instante.

## Como funcionan los avisos

- Se avisa por Telegram cuando la sincronizacion encuentra pines nuevos en el tablero.
- Pinterest no dice quien anadio cada pin, asi que el aviso es generico ("hay N pines nuevos").
- Si la novia anade un pin con el boton **Anadir un pin** eligiendo el rol **Novia**, el aviso es especifico.
- Cada comentario de la novia tambien genera un aviso.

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
