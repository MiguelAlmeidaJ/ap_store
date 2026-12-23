import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/600.css';
import '@ap/ui/styles.scss';
import './globals.scss';
export const metadata: Metadata = { title: 'Além dos Pés', description: 'Seu estilo vai além.' };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
