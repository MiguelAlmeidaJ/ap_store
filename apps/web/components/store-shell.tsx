import Link from 'next/link';
import type { ReactNode } from 'react';
export function StoreShell({children}:{children:ReactNode}) { return <><div className="announcement">SEU ESTILO VAI ALÉM</div><header className="store-header"><nav aria-label="Loja"><Link href="/">Início</Link><Link href="/loja">Loja</Link></nav><Link href="/" className="brand">ALÉM DOS PÉS</Link><nav aria-label="Conta e compras"><Link href="/minha-conta">Minha conta</Link><Link href="/sacola">Sacola</Link></nav></header><main>{children}</main><footer>Além dos Pés · Luxo Atemporal</footer></>; }
