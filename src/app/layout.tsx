import type { Metadata, Viewport } from 'next'
import './globals.css'
import AppShell from '@/components/AppShell'
import { ThemeProvider } from '@/lib/ThemeContext'
import { AuthProvider } from '@/lib/AuthContext'
import { LocaleProvider } from '@/lib/LocaleContext'

export const metadata: Metadata = {
  title: 'Ø²ÙØ¯Ø§Ù ERP',
  description: 'ÙØ¸Ø§Ùâ¦ Ø¥Ø¯Ø§Ø±Ø© Ø§ÙØ£ÙØ§Ø¯ÙÙâ¦ÙØ© Ø§ÙØ±ÙØ§Ø¶ÙØ©',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // lang/dir are set dynamically by LocaleContext on the client.
    // We use ar/rtl as the SSR baseline (matches the default locale).
    <html lang="ar" dir="rtl">
      <body>
        <ThemeProvider>
          <LocaleProvider>
            <AuthProvider>
              <AppShell>
                {children}
              </AppShell>
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
