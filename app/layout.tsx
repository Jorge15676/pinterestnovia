import '../styles/globals.css'

export const metadata = {
  title: 'Private Pins',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="max-w-5xl mx-auto p-4">{children}</div>
      </body>
    </html>
  )
}
