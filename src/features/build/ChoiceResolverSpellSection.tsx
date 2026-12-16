import { Badge, Button } from '@/components/ui';
import {
  filterSpellsForGrant,
  pruneSpellsForAbility,
  type GrantResolutionInput,
  type GrantSource,
} from '@/features/build/grantResolverUtils';
import type { CatalogSpell } from '@/utils/catalogResolver';

const CASTING_ABILITIES: ReadonlyArray<'int' | 'wis' | 'cha'> = ['int', 'wis', 'cha'];

export interface ChoiceResolverSpellSectionProps {
  source: GrantSource;
  input: GrantResolutionInput;
  spellCatalog: readonly CatalogSpell[];
  onToggleSpell: (grantIndex: number, spellId: string, maxCount: number) => void;
  onUpdateInput: (updater: (prev: GrantResolutionInput) => GrantResolutionInput) => void;
}

export function ChoiceResolverSpellSection({
  source,
  input,
  spellCatalog,
  onToggleSpell,
  onUpdateInput,
}: ChoiceResolverSpellSectionProps) {
  const needsCastingAbility = source.spellGrants.some((g) => g.abilityRule === 'choice');
  const abilitySpellListMap = source.spellGrants.find((g) => g.abilitySpellListMap)?.abilitySpellListMap;

  return (
    <>
      {needsCastingAbility && (
        <div className="tc-build__choice-block">
          <div className="tc-build__row-top">
            <span className="tc-build__label">Spellcasting Ability</span>
            <Badge tone={input.spellcastingAbility ? 'success' : 'warning'}>
              {input.spellcastingAbility ? input.spellcastingAbility.toUpperCase() : 'Required'}
            </Badge>
          </div>
          <div className="tc-build__pills">
            {CASTING_ABILITIES.map((ab) => {
              const mapped = abilitySpellListMap?.[ab];
              const label = mapped?.length ? `${ab.toUpperCase()} (${mapped.join('/')})` : ab.toUpperCase();
              return (
                <Button
                  key={ab}
                  size="sm"
                  variant={input.spellcastingAbility === ab ? 'primary' : 'ghost'}
                  onClick={() =>
                    onUpdateInput((prev) => ({
                      ...prev,
                      spellcastingAbility: ab,
                      spellsByGrantIndex: pruneSpellsForAbility(
                        source,
                        prev.spellsByGrantIndex,
                        spellCatalog,
                        ab,
                      ),
                    }))
                  }
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {source.spellGrants.map((grant, idx) => {
        const count = grant.count ?? 1;
        const awaitingAbility = Boolean(grant.abilitySpellListMap && !input.spellcastingAbility);
        const pool = awaitingAbility
          ? []
          : filterSpellsForGrant(spellCatalog, grant, input.spellcastingAbility);
        const selected = input.spellsByGrantIndex[idx] ?? [];

        if (grant.spellName) {
          return (
            <div key={`sg-${idx}`} className="tc-build__choice-block">
              <div className="tc-build__row-info">
                <span className="tc-build__label">Fixed Spell</span>
                <Badge tone="primary">{grant.spellName}</Badge>
                {grant.castFrequency && <Badge tone="neutral">{grant.castFrequency}</Badge>}
              </div>
            </div>
          );
        }

        const listLabel = grant.spellList && grant.spellList !== 'any' ? `${grant.spellList} ` : '';
        const levelLabel = grant.spellLevel === 0 ? 'Cantrip' : `Level ${grant.spellLevel ?? 1} Spell`;

        return (
          <div key={`sg-${idx}`} className="tc-build__choice-block">
            <div className="tc-build__row-top">
              <span className="tc-build__label">
                Choose {count} {listLabel}
                {levelLabel}
                {count > 1 ? 's' : ''}
              </span>
              <div className="tc-build__row-info">
                {grant.schools && grant.schools.length > 0 && (
                  <Badge tone="neutral">{grant.schools.join(' / ')}</Badge>
                )}
                {grant.castFrequency && <Badge tone="neutral">{grant.castFrequency}</Badge>}
                <Badge tone={selected.length === count ? 'success' : 'warning'}>
                  {selected.length} / {count}
                </Badge>
              </div>
            </div>
            {awaitingAbility ? (
              <p className="tc-build__muted">Choose a Spellcasting Ability above to view eligible spells.</p>
            ) : pool.length === 0 ? (
              <p className="tc-build__muted">No matching spells found in catalog.</p>
            ) : (
              <div className="tc-build__pills">
                {pool.map((spell) => {
                  const active = selected.includes(spell.id);
                  const disabled = !active && count > 1 && selected.length >= count;
                  return (
                    <Button
                      key={spell.id}
                      size="sm"
                      variant={active ? 'primary' : 'ghost'}
                      disabled={disabled}
                      onClick={() => onToggleSpell(idx, spell.id, count)}
                    >
                      {spell.name}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
