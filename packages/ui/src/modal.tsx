'use client';
import { useRef, type ReactNode } from 'react';
export function Modal({title,trigger,children}:{title:string;trigger:string;children:ReactNode}) { const ref=useRef<HTMLDialogElement>(null); return <><button className="ap-button secondary" onClick={()=>ref.current?.showModal()}>{trigger}</button><dialog ref={ref} aria-label={title}><h2>{title}</h2>{children}<form method="dialog"><button className="ap-button primary">Fechar</button></form></dialog></>; }
