import { BrandLogo } from './brand-logo';
import Link from 'next/link';
import type { ReactNode } from 'react';
export function StoreShell({children}:{children:ReactNode}) { return <><div className="announcement">SEU ESTILO VAI ALÉM</div><header className="store-header"><nav aria-label="Loja"><Link href="/">Início</Link><Link href="/loja">Loja</Link></nav><BrandLogo /><nav aria-label="Conta e compras"><Link href="/minha-conta">Minha conta</Link><Link href="/sacola">Sacola</Link></nav></header><main>{children}</main><footer className="store-footer"><BrandLogo inverse /><p>Além dos Pés · Luxo Atemporal</p></footer></>; }
