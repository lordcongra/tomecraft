import { useState } from 'react';
import { FileText, Sparkles } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import type { HomebrewEntryKind } from '@/types';
import {
  parseHomebrewMarkdown,
  type ParsedHomebrewMarkdown,
} from '@/utils/homebrewMarkdownParser';

export interface MarkdownImportPanelProps {
  activeKind?: HomebrewEntryKind;
  onImportParsed: (parsed: ParsedHomebrewMarkdown, rawMarkdown: string) => void;
}

export function MarkdownImportPanel({ activeKind, onImportParsed }: MarkdownImportPanelProps) {
  const [open, setOpen] = useState(false);
  const [rawMarkdown, setRawMarkdown] = useState('');
  const [lastPreview, setLastPreview] = useState<ParsedHomebrewMarkdown | null>(null);

  const handleParseAndApply = () => {
    if (!rawMarkdown.trim()) return;
    const parsed = parseHomebrewMarkdown(rawMarkdown);
    setLastPreview(parsed);
    onImportParsed(parsed, rawMarkdown);
  };

  return (
    <div className="tc-homebrew__stack" style={{ gap: 6 }}>
      <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
        <Button size="sm" variant="secondary" onClick={() => setOpen((prev) => !prev)}>
          <FileText size={14} aria-hidden="true" />
          <span>{open ? 'Hide Paste Markdown' : 'Paste Markdown'}</span>
        </Button>
        {lastPreview && (
          <Badge tone="success">
            Imported {activeKind === 'trait' ? 'trait' : lastPreview.detectedKind}:{' '}
            {lastPreview.name}
          </Badge>
        )}
      </div>

      {open && (
        <div className="tc-homebrew__preview">
          <span className="tc-homebrew__label">
            Paste Species / Heritage or Trait / Feat Markdown
          </span>
          <textarea
            aria-label="Paste homebrew markdown"
            placeholder="## Species or Feat Name&#10;- **Creature Type:** Humanoid&#10;- **Size:** Medium or Small&#10;- **Speed:** 30 feet&#10;### Traits&#10;- **Trait Name.** Describe the trait's rules or modifiers..."
            className="tc-homebrew__textarea"
            value={rawMarkdown}
            onChange={(e) => setRawMarkdown(e.target.value)}
          />
          <div className="tc-homebrew__actions" style={{ justifyContent: 'space-between' }}>
            <Button
              size="sm"
              variant="primary"
              disabled={!rawMarkdown.trim()}
              onClick={handleParseAndApply}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Parse &amp; Populate Fields</span>
            </Button>
            {lastPreview && lastPreview.mechanicsSummary.length > 0 && (
              <span className="tc-homebrew__muted">
                Detected: {lastPreview.mechanicsSummary.slice(0, 3).join(' • ')}
                {lastPreview.mechanicsSummary.length > 3 ? ' …' : ''}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
