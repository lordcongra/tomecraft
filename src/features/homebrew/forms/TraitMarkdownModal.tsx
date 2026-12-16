import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, FileText, Sparkles } from 'lucide-react';
import { Badge, Button, DetailsDisclosure, Modal } from '@/components/ui';
import { TraitImpactPreview } from '@/features/homebrew/forms/TraitImpactPreview';
import {
  getTraitMetadataBadges,
  mergeTraitDetails,
  toTraitDetail,
} from '@/features/homebrew/workshopImportUtils';
import type { SpeciesTraitDetail } from '@/types';
import { parseSingleTraitMarkdown, type ParsedTraitBlock } from '@/utils/homebrewMarkdownParser';

export interface TraitMarkdownModalProps {
  open: boolean;
  trait: SpeciesTraitDetail | null;
  hasNextUnparsed: boolean;
  onClose: () => void;
  onApplyTrait: (updated: SpeciesTraitDetail, advanceToNext: boolean) => void;
  onImportShorthand?: (shorthand: string, ruleName?: string) => void;
}

const ACTION_ECONOMY_LABELS: Record<string, string> = {
  action: 'Action',
  'bonus-action': 'Bonus Action',
  reaction: 'Reaction',
  free: 'Free',
};

export function TraitMarkdownModal({
  open,
  trait,
  hasNextUnparsed,
  onClose,
  onApplyTrait,
  onImportShorthand,
}: TraitMarkdownModalProps) {
  const [rawMarkdown, setRawMarkdown] = useState('');

  useEffect(() => {
    if (open) {
      setRawMarkdown('');
    }
  }, [open, trait?.id, trait?.name]);

  const parsed: ParsedTraitBlock | null = useMemo(() => {
    if (!trait || !rawMarkdown.trim()) return null;
    return parseSingleTraitMarkdown(rawMarkdown, trait.name);
  }, [rawMarkdown, trait]);

  const metadataBadges = useMemo(
    () => (parsed ? getTraitMetadataBadges(parsed) : []),
    [parsed],
  );

  if (!trait) return null;

  const handleApply = (advanceToNext: boolean) => {
    if (!parsed) return;
    const incoming = { ...toTraitDetail(parsed), id: trait.id, name: trait.name };
    const [merged] = mergeTraitDetails([trait], [incoming]);
    if (parsed.suggestedShorthand.length > 0) {
      onImportShorthand?.(parsed.suggestedShorthand.join('\n'), parsed.name);
    }
    onApplyTrait(merged, advanceToNext);
    setRawMarkdown('');
    if (!advanceToNext) {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      title={`Enrich Trait: ${trait.name}`}
      onClose={onClose}
      footer={
        <>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant={hasNextUnparsed ? 'secondary' : 'primary'}
            disabled={!parsed}
            onClick={() => handleApply(false)}
          >
            <Check size={14} aria-hidden="true" />
            <span>Parse &amp; Apply to Trait</span>
          </Button>
          {hasNextUnparsed && (
            <Button
              size="sm"
              variant="primary"
              disabled={!parsed}
              onClick={() => handleApply(true)}
            >
              <span>Apply &amp; Next Unparsed</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Button>
          )}
        </>
      }
    >
      <div className="tc-homebrew__stack">
        <div className="tc-homebrew__actions">
          <span className="tc-homebrew__label">Target Trait:</span>
          <strong>{trait.name}</strong>
          <Badge tone="default">Current: {trait.category}</Badge>
        </div>

        <label className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Paste Trait Markdown</span>
          <textarea
            aria-label={`Paste Markdown for ${trait.name}`}
            placeholder={`### ${trait.name}\n- **Type:** Combat\nPaste the trait description, spell grants, choices, or sub-traits...`}
            className="tc-homebrew__textarea"
            style={{ minHeight: 140 }}
            value={rawMarkdown}
            onChange={(e) => setRawMarkdown(e.target.value)}
          />
        </label>

        {parsed ? (
          <div className="tc-homebrew__preview">
            <div className="tc-homebrew__actions">
              <Sparkles size={14} aria-hidden="true" />
              <span className="tc-homebrew__label">Live Parse Preview</span>
            </div>

            <div className="tc-homebrew__pills">
              <Badge tone="primary">Category: {parsed.category}</Badge>
              {parsed.actionEconomy && (
                <Badge tone="primary">
                  {ACTION_ECONOMY_LABELS[parsed.actionEconomy] ?? parsed.actionEconomy}
                </Badge>
              )}
              {metadataBadges.map((b) => (
                <Badge key={b.key} tone={b.tone}>
                  {b.label}
                </Badge>
              ))}
              {(!parsed.spellGrants || parsed.spellGrants.length === 0) &&
                (parsed.grantedSpells ?? []).map((spell) => (
                  <Badge key={spell} tone="primary">
                    Spell: {spell}
                  </Badge>
                ))}
            </div>

            <TraitImpactPreview trait={parsed} defaultOpen />

            {parsed.description && (
              <DetailsDisclosure
                label="Description"
                summary={
                  parsed.description.length > 72
                    ? `${parsed.description.slice(0, 72)}...`
                    : parsed.description
                }
                defaultOpen
              >
                <p className="tc-homebrew__muted" style={{ margin: 0 }}>
                  {parsed.description}
                </p>
              </DetailsDisclosure>
            )}

            {(parsed.subTraits ?? []).length > 0 && (
              <DetailsDisclosure
                label="Sub-Traits"
                badge={<Badge tone="default">{parsed.subTraits?.length}</Badge>}
                defaultOpen
              >
                <div className="tc-homebrew__stack" style={{ gap: 6 }}>
                  {(parsed.subTraits ?? []).map((sub) => (
                    <div key={sub.id} className="tc-homebrew__stack" style={{ gap: 2 }}>
                      <div className="tc-homebrew__actions">
                        <strong>{sub.name}</strong>
                        {sub.actionEconomy && (
                          <Badge tone="default">
                            {ACTION_ECONOMY_LABELS[sub.actionEconomy] ?? sub.actionEconomy}
                          </Badge>
                        )}
                      </div>
                      {sub.description && (
                        <span className="tc-homebrew__muted">{sub.description}</span>
                      )}
                    </div>
                  ))}
                </div>
              </DetailsDisclosure>
            )}

            {parsed.suggestedShorthand.length > 0 && (
              <DetailsDisclosure
                label="Detected Modifier Shorthand"
                badge={<Badge tone="success">{parsed.suggestedShorthand.length}</Badge>}
                defaultOpen
              >
                <div className="tc-homebrew__stack" style={{ gap: 4 }}>
                  {parsed.suggestedShorthand.map((line, idx) => (
                    <code key={idx} className="tc-homebrew__muted">
                      {line}
                    </code>
                  ))}
                </div>
              </DetailsDisclosure>
            )}
          </div>
        ) : (
          <div className="tc-homebrew__actions">
            <FileText size={14} aria-hidden="true" />
            <span className="tc-homebrew__muted">
              Paste Markdown above to preview detected category, mechanics, spells, and modifiers.
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}
