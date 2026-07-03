import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title:       { default: 'Hill Gate Adventure', template: '%s | Hill Gate Adventure' },
  description: "KwaZulu-Natal's premier adventure destination. Quad biking, horseback riding, paintball, hiking and more.",
  keywords:    ['adventure', 'quad biking', 'horseback', 'paintball', 'KZN', 'South Africa', 'Hill Gate'],
  metadataBase: new URL('https://hillgateadventure.co.za'),
  openGraph: {
    siteName: 'Hill Gate Adventure',
    locale:   'en_ZA',
    type:     'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <Header />
        <main className="min-h-screen">{children}</main>
        <Footer />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#0F1A14',
              color:      '#F5F0E8',
              border:     '1px solid rgba(200,132,42,.25)',
              fontSize:   '13px',
              borderRadius: '6px',
            },
            success: { iconTheme: { primary: '#C8842A', secondary: '#F5F0E8' } },
            error:   { iconTheme: { primary: '#C0392B', secondary: '#F5F0E8' } },
          }}
        />
      </body>
    </html>
  );
}
