import { Badge, Button, Modal } from '@/components/ui';
import type { StatBreakdown, StatBreakdownPart, StatTarget } from '@/types';
import '@/features/inspector/inspector.css';

export interface StatBreakdownModalProps {
  open: boolean;
  breakdown: StatBreakdown | null;
  onClose: () => void;
}

function formatTargetTitle(target: StatTarget): string {
  if (target.startsWith('ability.')) {
    return `${target.slice(8).toUpperCase()} Score Breakdown`;
  }
  if (target.startsWith('save.')) {
    return `${target.slice(5).toUpperCase()} Saving Throw`;
  }
  if (target.startsWith('skill.')) {
    const skillName = target
      .slice(6)
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return `${skillName} Skill`;
  }
  const labels: Record<string, string> = {
    ac: 'Armor Class (AC)',
    maxHp: 'Maximum Hit Points',
    initiative: 'Initiative',
    'speed.walk': 'Walking Speed',
    'speed.fly': 'Flying Speed',
    'speed.swim': 'Swimming Speed',
    'speed.climb': 'Climbing Speed',
    proficiencyBonus: 'Proficiency Bonus',
    spellSaveDc: 'Spell Save DC',
    spellAttackBonus: 'Spell Attack Bonus',
    attackBonus: 'Global Attack Bonus',
    damageBonus: 'Global Damage Bonus',
  };
  return labels[target] ?? target;
}

function formatPartValue(part: StatBreakdownPart): string {
  if (part.stacking === 'advantage') return 'ADV';
  if (part.stacking === 'disadvantage') return 'DIS';
  if (part.stacking === 'override') return `= ${part.value}`;
  return part.value >= 0 ? `+${part.value}` : `${part.value}`;
}

export function StatBreakdownModal({ open, breakdown, onClose }: StatBreakdownModalProps) {
  if (!breakdown) {
    return null;
  }

  const appliedParts = breakdown.parts.filter((part) => part.applied);
  const inactiveParts = breakdown.parts.filter((part) => !part.applied);

  return (
    <Modal
      open={open}
      title={formatTargetTitle(breakdown.target)}
      onClose={onClose}
      footer={
        <Button variant="primary" size="sm" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="tc-breakdown">
        <div className="tc-breakdown__summary">
          <span className="tc-breakdown__base">
            Base Value: <strong>{breakdown.base}</strong>
          </span>
          <span className="tc-breakdown__total">Total: {breakdown.total}</span>
        </div>

        <div>
          <h3 className="tc-breakdown__section-title">Applied Modifiers</h3>
          {appliedParts.length === 0 ? (
            <p className="tc-breakdown__empty">No active modifiers beyond base calculation.</p>
          ) : (
            <div className="tc-breakdown__list">
              {appliedParts.map((part, idx) => (
                <div key={`${part.sourceId}-${idx}`} className="tc-breakdown__part">
                  <div className="tc-breakdown__part-info">
                    <span className="tc-breakdown__part-label">{part.label}</span>
                    <div className="tc-breakdown__part-tags">
                      <Badge tone="primary">{part.sourceId}</Badge>
                      <Badge>{part.stacking}</Badge>
                    </div>
                  </div>
                  <span className="tc-breakdown__part-value">{formatPartValue(part)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {inactiveParts.length > 0 && (
          <div>
            <h3 className="tc-breakdown__section-title">Inactive / Superseded Modifiers</h3>
            <div className="tc-breakdown__list">
              {inactiveParts.map((part, idx) => (
                <div
                  key={`${part.sourceId}-inactive-${idx}`}
                  className="tc-breakdown__part tc-breakdown__part--inactive"
                >
                  <div className="tc-breakdown__part-info">
                    <span className="tc-breakdown__part-label">{part.label}</span>
                    <div className="tc-breakdown__part-tags">
                      <Badge>{part.sourceId}</Badge>
                      <Badge tone="warning">{part.reason ?? 'Inactive'}</Badge>
                    </div>
                  </div>
                  <span className="tc-breakdown__part-value">{formatPartValue(part)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
