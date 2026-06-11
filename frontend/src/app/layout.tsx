import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Micro Weather — Hyper-Local Farm Weather Alerts',
  description:
    'Real-time hyper-local weather monitoring and intelligent farming alerts powered by micro-weather interpolation. Built for farmers who need precision weather data.',
  keywords: ['farm weather', 'agriculture', 'weather alerts', 'micro weather', 'farming'],
  openGraph: {
    title: 'Micro Weather Alert System',
    description: 'Hyper-local weather monitoring for precision farming',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#020817" />
      </head>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
