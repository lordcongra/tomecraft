import '@/components/ui/ui.css';

export interface StatChipProps {
  label: string;
  value: string | number;
  sublabel?: string;
  onInspect?: () => void;
  className?: string;
}

export function StatChip({ label, value, sublabel, onInspect, className = '' }: StatChipProps) {
  const interactiveClass = onInspect ? 'tc-stat-chip--interactive' : '';
  const classes = ['tc-stat-chip', interactiveClass, className].filter(Boolean).join(' ');

  if (onInspect) {
    return (
      <button type="button" className={classes} onClick={onInspect} title={`Inspect ${label}`}>
        <span className="tc-stat-chip__label">{label}</span>
        <span className="tc-stat-chip__value">{value}</span>
        {sublabel && <span className="tc-stat-chip__sub">{sublabel}</span>}
      </button>
    );
  }

  return (
    <div className={classes}>
      <span className="tc-stat-chip__label">{label}</span>
      <span className="tc-stat-chip__value">{value}</span>
      {sublabel && <span className="tc-stat-chip__sub">{sublabel}</span>}
    </div>
  );
}
