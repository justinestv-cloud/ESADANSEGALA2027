import './globals.css';
import type { Metadata, Viewport } from 'next';
import { withBase } from '@/lib/base-path';

export const metadata: Metadata = {
  title: 'Coulisses — ESA Danse',
  description: 'Ton espace de préparation du gala de danse : tâches, bénévoles et rappels.',
  robots: { index: false, follow: false },
  // Installable sur l’écran d’accueil d’un téléphone (« Sur l’écran d’accueil »).
  manifest: withBase('/manifest.webmanifest'),
  // Même icône d’onglet que l’espace organisateurs de la billetterie.
  icons: { icon: withBase('/brand/favicon.png'), apple: withBase('/brand/apple-touch-icon.png') },
  appleWebApp: { capable: true, title: 'Coulisses', statusBarStyle: 'default' },
};

// viewportFit « cover » : la barre d’onglets du bas tient compte de la zone du geste d’accueil sur iPhone.
export const viewport: Viewport = { themeColor: '#9a0000', viewportFit: 'cover', width: 'device-width', initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}
