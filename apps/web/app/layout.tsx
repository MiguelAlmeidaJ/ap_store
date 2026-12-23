import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.scss';
export const metadata: Metadata = { title: 'Além dos Pés', description: 'Seu estilo vai além.' };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
