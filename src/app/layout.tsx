import type { Metadata } from 'next';
import './globals.css';
import { DataLayerProvider } from '@/lib/db';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Perintölaskuri - Finnish Inheritance Calculator',
  description: 'Calculate inheritance distribution according to Finnish law (Perintökaari)',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fi">
      <body>
        <DataLayerProvider>
          <header className="header">
            <div className="container header-content">
              <h1>Perintölaskuri</h1>
              <nav>
                <Link href="/">Etusivu</Link>
                <Link href="/cases">Perintötapaukset</Link>
                <Link href="/info">Tietoa perintölaista</Link>
              </nav>
            </div>
          </header>
          <main className="container">
            {children}
          </main>
          <footer style={{ textAlign: 'center', padding: '2rem', color: 'var(--secondary)', fontSize: '0.875rem' }}>
            <p>Perintölaskuri - Finnish Inheritance Calculator</p>
            <p>Based on Finnish Inheritance Code (Perintökaari 40/1965)</p>
          </footer>
        </DataLayerProvider>
      </body>
    </html>
  );
}
