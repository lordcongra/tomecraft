import type { HTMLAttributes, ReactNode } from 'react';
import '@/components/ui/ui.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function Card({ title, headerAction, className = '', children, ...rest }: CardProps) {
  const classes = ['tc-card', className].filter(Boolean).join(' ');

  return (
    <section className={classes} {...rest}>
      {(title || headerAction) && (
        <header className="tc-card__header">
          {title && <h3 className="tc-card__title">{title}</h3>}
          {headerAction}
        </header>
      )}
      {children}
    </section>
  );
}
