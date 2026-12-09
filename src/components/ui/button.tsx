import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; size?: 'sm' | 'md' | 'lg' };

export function Button({ children, className = '', size = 'md', ...props }: Props) {
  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-sm' : size === 'lg' ? 'px-6 py-3' : 'px-4 py-2';
  return <button className={`rounded-md ${sizeClass} ${className}`} {...props}>{children}</button>;
}
