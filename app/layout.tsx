import '../styles/globals.css'

export const metadata = {
  title: 'Board Covita y Jorge 🌻🐸❤️',
  description: 'Board compartido de Covita y Jorge.',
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
