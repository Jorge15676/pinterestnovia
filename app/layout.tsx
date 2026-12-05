import '../styles/globals.css'

export const metadata = {
  title: 'Nuestro Tablón',
  description: 'Nuestro tablero de Pinterest privado, con comentarios para los dos.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="mx-auto max-w-7xl px-3 py-4 sm:px-5 sm:py-6">{children}</div>
      </body>
    </html>
  )
}
