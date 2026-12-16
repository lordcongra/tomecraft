import { Badge, DetailsDisclosure } from '@/components/ui';
import { getTraitMetadataBadges, type TraitMetadataBadge } from '@/features/homebrew/workshopImportUtils';
import type { Modifier, SpeciesSubTrait, SpeciesTraitDetail } from '@/types';

export interface TraitImpactPreviewProps {
  trait: Pick<
    SpeciesTraitDetail,
    | 'modifiers'
    | 'spellGrants'
    | 'grantedSpells'
    | 'choices'
    | 'resource'
    | 'senses'
    | 'speeds'
    | 'creatureTypeOverride'
    | 'subTraits'
  >;
  defaultOpen?: boolean;
}

function summarizeModifiers(modifiers: readonly Modifier[]): TraitMetadataBadge[] {
  if (modifiers.length === 0) return [];
  const skills = modifiers.filter(
    (m) => m.target.startsWith('skill.') || m.target === 'proficiency',
  );
  const otherCount = modifiers.length - skills.length;
  const badges: TraitMetadataBadge[] = [];

  for (const [idx, m] of skills.entries()) {
    const label = m.target.startsWith('skill.') ? m.target.slice(6) : m.target;
    badges.push({
      key: `mod-skill-${idx}`,
      label: `Skill: ${label}`,
      tone: 'success',
    });
  }

  if (otherCount > 0) {
    badges.push({
      key: 'mod-count',
      label: `${otherCount} Modifier${otherCount > 1 ? 's' : ''}`,
      tone: 'primary',
    });
  }

  return badges;
}

function collectSubTraitBadges(sub: SpeciesSubTrait, prefix: string): TraitMetadataBadge[] {
  const badges: TraitMetadataBadge[] = [
    ...summarizeModifiers(sub.modifiers).map((b) => ({ ...b, key: `${prefix}-${b.key}` })),
    ...getTraitMetadataBadges(sub).map((b) => ({ ...b, key: `${prefix}-${b.key}` })),
  ];
  const spellGrantNames = new Set(
    (sub.spellGrants ?? []).map((g) => g.spellName?.toLowerCase()).filter(Boolean),
  );
  for (const spell of sub.grantedSpells ?? []) {
    if (!spellGrantNames.has(spell.toLowerCase())) {
      badges.push({ key: `${prefix}-spell-${spell}`, label: `Spell: ${spell}`, tone: 'primary' });
    }
  }
  return badges;
}

export function TraitImpactPreview({ trait, defaultOpen = false }: TraitImpactPreviewProps) {
  const subTraits = trait.subTraits ?? [];
  const rank1Subs = subTraits.filter((s) => !s.unlockAtRank || s.unlockAtRank <= 1);
  const rank2PlusSubs = subTraits.filter((s) => (s.unlockAtRank ?? 1) > 1);

  const spellGrantNames = new Set(
    (trait.spellGrants ?? []).map((g) => g.spellName?.toLowerCase()).filter(Boolean),
  );
  const legacySpells = (trait.grantedSpells ?? []).filter(
    (s) => !spellGrantNames.has(s.toLowerCase()),
  );

  const rank1Badges: TraitMetadataBadge[] = [
    ...summarizeModifiers(trait.modifiers),
    ...getTraitMetadataBadges(trait),
    ...legacySpells.map((s) => ({
      key: `legacy-spell-${s}`,
      label: `Spell: ${s}`,
      tone: 'primary' as const,
    })),
    ...rank1Subs.flatMap((sub, idx) => collectSubTraitBadges(sub, `r1-${idx}`)),
  ];

  const rank2PlusEntries = rank2PlusSubs.map((sub, idx) => ({
    sub,
    badges: collectSubTraitBadges(sub, `r2-${idx}`),
  }));

  if (rank1Badges.length === 0 && rank2PlusEntries.length === 0) {
    return null;
  }

  const summaryParts: string[] = [];
  if (rank1Badges.length > 0) summaryParts.push(`${rank1Badges.length} Rank 1 effect(s)`);
  if (rank2PlusEntries.length > 0) summaryParts.push(`${rank2PlusEntries.length} Rank 2+ unlock(s)`);

  return (
    <DetailsDisclosure
      label="How This Applies to Sheet"
      summary={summaryParts.join(' · ')}
      defaultOpen={defaultOpen}
    >
      <div className="tc-homebrew__stack" style={{ gap: 8 }}>
        <div className="tc-homebrew__stack" style={{ gap: 4 }}>
          <span className="tc-homebrew__label">Rank 1 Effects</span>
          {rank1Badges.length > 0 ? (
            <div className="tc-homebrew__pills">
              {rank1Badges.map((b) => (
                <Badge key={b.key} tone={b.tone}>
                  {b.label}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="tc-homebrew__muted">None at Rank 1.</span>
          )}
        </div>

        {rank2PlusEntries.length > 0 && (
          <div className="tc-homebrew__stack" style={{ gap: 4 }}>
            <span className="tc-homebrew__label">Rank 2+ Effects</span>
            {rank2PlusEntries.map(({ sub, badges }) => (
              <div key={sub.id} className="tc-homebrew__pills">
                <Badge tone="warning">Rank {sub.unlockAtRank}</Badge>
                <Badge tone="default">{sub.name}</Badge>
                {badges.map((b) => (
                  <Badge key={b.key} tone={b.tone}>
                    {b.label}
                  </Badge>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </DetailsDisclosure>
  );
}
