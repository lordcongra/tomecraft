import type { HTMLAttributes, ReactNode } from 'react';
import '@/components/ui/ui.css';

export type BadgeTone = 'default' | 'primary' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

export function Badge({ tone = 'default', className = '', children, ...rest }: BadgeProps) {
  const toneClass = tone !== 'default' ? `tc-badge--${tone}` : '';
  const classes = ['tc-badge', toneClass, className].filter(Boolean).join(' ');

  return (
    <span className={classes} {...rest}>
      {children}
    </span>
  );
}
