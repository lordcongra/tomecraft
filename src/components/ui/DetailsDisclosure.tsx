import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import '@/components/ui/ui.css';

export interface DetailsDisclosureProps {
  label?: string;
  summary?: ReactNode;
  badge?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}

export function DetailsDisclosure({
  label = 'Details',
  summary,
  badge,
  defaultOpen = false,
  className = '',
  children,
}: DetailsDisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const classes = ['tc-disclosure', open ? 'tc-disclosure--open' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <button
        type="button"
        className="tc-disclosure__trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="tc-disclosure__icon" aria-hidden="true">
          {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>
        <span className="tc-disclosure__label">{label}</span>
        {summary && <span className="tc-disclosure__summary">{summary}</span>}
        {badge && <span className="tc-disclosure__badge">{badge}</span>}
      </button>
      {open && (
        <div id={panelId} className="tc-disclosure__panel">
          {children}
        </div>
      )}
    </div>
  );
}
