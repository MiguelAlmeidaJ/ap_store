import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
export function Button({ variant = 'primary', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {variant?: 'primary'|'secondary'}) { return <button {...props} type={type} className={'ap-button '+variant} />; }
export function Input({ label, id, ...props }: InputHTMLAttributes<HTMLInputElement> & {label:string;id:string}) { return <label className="ap-field" htmlFor={id}>{label}<input {...props} id={id}/></label>; }
export function Card({children}:{children:ReactNode}) { return <section className="ap-card">{children}</section>; }
export function Badge({children,tone='neutral'}:{children:ReactNode;tone?:'neutral'|'success'|'warning'|'error'}) { return <span className={'ap-badge '+tone}><span aria-hidden="true">{{neutral:'•',success:'✓',warning:'!',error:'×'}[tone]} </span>{children}</span>; }
export { Modal } from './modal';
