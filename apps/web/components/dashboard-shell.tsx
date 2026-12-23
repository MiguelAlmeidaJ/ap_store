import Link from 'next/link';
import { Badge, Card } from '@ap/ui';
export function DashboardShell({title,sections}:{title:string;sections:string[]}){return <div className="dashboard"><aside className="sidebar"><Link href="/" className="brand">ALÉM DOS PÉS</Link><nav aria-label={title}>{sections.map(t=><span key={t}>{t}</span>)}</nav></aside><main className="dashboard-content"><Badge tone="warning">Protótipo — acesso não habilitado</Badge><h1>{title}</h1><Card>Interface inicial sem dados reais. Autenticação e permissões serão implementadas na Fase 02.</Card></main></div>;}
