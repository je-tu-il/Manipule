import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'MANIPULE // Cognitive Breach Protocol',
  description: 'Interface adversariale avancée de déconstruction cognitive, analyse maïeutique et télémétrie en temps réel.',
  keywords: ['adversarial llm', 'cognitive bias', 'socratic method', 'stress-test', 'epistemic drift'],
  authors: [{ name: 'Cognitive Systems Engineering' }],
};

export const viewport: Viewport = {
  themeColor: '#030712',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="dark">
      <body className="antialiased selection:bg-cyan-500/30 selection:text-cyan-200 min-h-screen">
        {children}
      </body>
    </html>
  );
}
