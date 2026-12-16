import type { LevelFeature, ResourceTemplate } from '@/types';

export const SRD_SUBCLASS_FEATURES_A: Record<string, LevelFeature[]> = {
  'barbarian:berserker': [
    { level: 3, name: 'Frenzy', description: 'Once per turn while raging, deal extra Rage-dice d6 damage on a Reckless Attack hit.' },
    { level: 6, name: 'Mindless Rage', description: 'Immunity to Charmed and Frightened while raging; entering Rage ends both conditions.' },
    { level: 10, name: 'Retaliation', description: 'Reaction: make a melee attack against a creature within 5 ft. that damages you.' },
    { level: 14, name: 'Intimidating Presence', description: 'Bonus Action: frighten creatures in a 30-ft. emanation (1/Long Rest or spend a Rage).' },
  ],
  'barbarian:wild-heart': [
    { level: 3, name: 'Animal Speaker & Rage of the Wilds', description: 'Cast Beast Sense and Speak with Animals as Rituals; choose Bear, Eagle, or Wolf Rage aspect.' },
    { level: 6, name: 'Aspect of the Wilds', description: 'Gain Owl, Panther, or Salmon passive exploration enhancement.' },
    { level: 10, name: 'Power of the Wilds', description: 'Gain Falcon, Lion, or Ram enhancement while raging.' },
    { level: 14, name: 'Nature’s Speaker', description: 'Cast Commune with Nature as a Ritual; Wild Heart aspects reach peak potency.' },
  ],
  'barbarian:world-tree': [
    { level: 3, name: 'Vitality of the Tree', description: 'Gain Temp HP when raging and grant Temp HP to allies within 10 ft. at the start of your turn.' },
    { level: 6, name: 'Branches of the Tree', description: 'Reaction: teleport a creature within 30 ft. to an unoccupied space within 5 ft. of you while raging.' },
    { level: 10, name: 'Battering Roots', description: 'Heavy/Versatile melee weapons gain +10 ft. reach and Push or Topple mastery on your turn.' },
    { level: 14, name: 'Travel Along the Tree', description: 'Bonus Action: teleport up to 60 ft. (or 150 ft. with allies 1/Rage) while raging.' },
  ],
  'barbarian:zealot': [
    { level: 3, name: 'Divine Fury & Warrior of the Gods', description: 'Deal +1d6 + half Barbarian level Radiant or Necrotic damage once per turn; pool of 4d12 healing dice.' },
    { level: 6, name: 'Fanatical Focus', description: 'Reroll a failed saving throw once per Rage, adding your Rage damage bonus.' },
    { level: 10, name: 'Zealous Presence', description: 'Bonus Action: grant up to 10 allies Advantage on attacks and saves until your next turn (1/Long Rest).' },
    { level: 14, name: 'Rage of the Gods', description: 'Gain Fly speed, resistance to Necrotic/Psychic/Radiant, and Reaction to keep allies from dropping to 0 HP.' },
  ],
  'bard:dance': [
    { level: 3, name: 'Dazzling Footwork', description: 'Unarmored AC = 10 + DEX + CHA; Unarmed Strikes use Bardic Inspiration die and can use DEX.' },
    { level: 6, name: 'Inspiring Movement & Tandem Footwork', description: 'Reaction to move and move an ally when an enemy ends near you; add Bardic Inspiration to Initiative.' },
    { level: 14, name: 'Leading Evasion', description: 'Take 0/half damage on DEX saves and share that protection with allies within 5 ft.' },
  ],
  'bard:glamour': [
    { level: 3, name: 'Beguiling Magic & Mantle of Inspiration', description: 'Bonus Action: spend Bardic Inspiration to grant allies Temp HP and Reaction movement.' },
    { level: 6, name: 'Mantle of Majesty', description: 'Bonus Action: cast Command without a slot each turn for 1 minute (1/Long Rest).' },
    { level: 14, name: 'Unbreakable Majesty', description: 'Bonus Action: attackers must pass a CHA save or miss you for 1 minute (1/Long Rest).' },
  ],
  'bard:lore': [
    { level: 3, name: 'Bonus Proficiencies & Cutting Words', description: 'Gain 3 skill proficiencies; Reaction: subtract Bardic Inspiration from an enemy’s roll.' },
    { level: 6, name: 'Magical Discoveries', description: 'Learn 2 spells from the Cleric, Druid, or Wizard spell lists.' },
    { level: 14, name: 'Peerless Skill', description: 'Add a Bardic Inspiration die to your own failed ability check or attack roll.' },
  ],
  'bard:valor': [
    { level: 3, name: 'Combat Inspiration & Martial Training', description: 'Gain Martial weapons, Medium armor, Shields; allies can add Bardic Inspiration to damage or AC.' },
    { level: 6, name: 'Extra Attack', description: 'Attack twice when taking the Attack action; replace one attack with a cantrip.' },
    { level: 14, name: 'Battle Magic', description: 'After casting a spell as an Action, make one weapon attack as a Bonus Action.' },
  ],
  'cleric:life': [
    { level: 3, name: 'Disciple of Life & Preserve Life', description: 'Healing spells restore +2 + spell level HP; Channel Divinity restores 5 × Cleric level HP.' },
    { level: 6, name: 'Blessed Healer', description: 'When you cast a healing spell on another creature, regain 2 + spell level HP.' },
    { level: 17, name: 'Supreme Healing', description: 'Use the highest number possible for each die rolled to restore HP with a spell.' },
  ],
  'cleric:light': [
    { level: 3, name: 'Radiance of the Dawn & Warding Flare', description: 'Channel Divinity deals 2d10 + Cleric level Radiant damage; Reaction imposes Disadvantage on an attack.' },
    { level: 6, name: 'Improved Warding Flare', description: 'Regain Warding Flare uses on Short Rest; grant 2d6 + WIS mod Temp HP when flaring.' },
    { level: 17, name: 'Corona of Light', description: 'Action: emit bright sunlight giving enemies Disadvantage on saves vs. Fire and Radiant spells.' },
  ],
  'cleric:trickery': [
    { level: 3, name: 'Blessing of the Trickster & Invoke Duplicity', description: 'Grant Advantage on Stealth; Bonus Action: create an illusory duplicate to cast from.' },
    { level: 6, name: 'Trickster’s Transposition', description: 'Swap places with your Invoke Duplicity illusion as a Bonus Action.' },
    { level: 17, name: 'Improved Duplicity', description: 'Duplicate grants allies Advantage on attacks and heals you when it ends.' },
  ],
  'cleric:war': [
    { level: 3, name: 'Guided Strike & War Priest', description: 'Channel Divinity adds +10 to an attack roll; Bonus Action weapon attacks (WIS mod/Short or Long Rest).' },
    { level: 6, name: 'War God’s Blessing', description: 'Expend Channel Divinity to cast Shield of Faith or Spiritual Weapon without Concentration.' },
    { level: 17, name: 'Avatar of Battle', description: 'Gain Resistance to Bludgeoning, Piercing, and Slashing damage.' },
  ],
  'druid:land': [
    { level: 3, name: 'Circle of the Land Spells & Land’s Aid', description: 'Prepare terrain-attuned spells; spend Wild Shape to deal Necrotic damage and heal an ally.' },
    { level: 6, name: 'Natural Recovery', description: 'Cast a Circle Spell without a slot 1/Long Rest; recover spell slots on a Short Rest.' },
    { level: 10, name: 'Nature’s Ward', description: 'Immunity to Poisoned and Resistance to a damage type tied to your current land.' },
    { level: 14, name: 'Nature’s Sanctuary', description: 'Expend Wild Shape to create a 15-ft. cube granting Half Cover and Resistance.' },
  ],
  'druid:moon': [
    { level: 3, name: 'Circle Forms & Moon Spells', description: 'Wild Shape as Bonus Action up to CR = Druid level ÷ 3; AC = 13 + WIS mod and 3 × level Temp HP.' },
    { level: 6, name: 'Improved Circle Forms', description: 'Beast attacks can deal Radiant damage; add WIS mod to CON saves while in Wild Shape.' },
    { level: 10, name: 'Moonlight Step', description: 'Bonus Action: teleport 30 ft. with Advantage on next attack (WIS mod/Long Rest).' },
    { level: 14, name: 'Lunar Form', description: 'Deal +2d10 Radiant damage once per turn in Wild Shape and bring an ally along with Moonlight Step.' },
  ],
  'druid:sea': [
    { level: 3, name: 'Sea Spells & Wrath of the Sea', description: 'Spend Wild Shape for a 5-ft. ocean emanation dealing Cold damage and pushing foes.' },
    { level: 6, name: 'Aquatic Affinity', description: 'Wrath of the Sea emanation grows to 10 ft. and you gain a Swim speed equal to walking speed.' },
    { level: 10, name: 'Stormborn', description: 'Gain a Fly speed and Resistance to Cold, Lightning, and Thunder while Wrath of the Sea is active.' },
    { level: 14, name: 'Oceanic Gift', description: 'Share Wrath of the Sea with a willing creature within 60 ft.' },
  ],
  'druid:stars': [
    { level: 3, name: 'Star Map & Starry Form', description: 'Free Guiding Bolt casts; spend Wild Shape to assume Archer, Chalice, or Dragon constellation.' },
    { level: 6, name: 'Cosmic Omen', description: 'Reaction: add or subtract 1d6 from a d20 test based on your daily Weal/Woe roll.' },
    { level: 10, name: 'Twinkling Constellations', description: 'Starry Form dice upgrade to 2d8, Dragon grants 20-ft. Fly speed, and you can switch forms each turn.' },
    { level: 14, name: 'Full of Stars', description: 'Gain Resistance to Bludgeoning, Piercing, and Slashing damage while in Starry Form.' },
  ],
  'fighter:battle-master': [
    { level: 3, name: 'Combat Superiority & Student of War', description: 'Gain 4 Superiority Dice (d8, Short Rest) and 3 Maneuvers; gain 1 artisan tool and 1 skill.' },
    { level: 7, name: 'Know Your Enemy', description: 'Bonus Action: learn a creature’s immunities, resistances, or vulnerabilities (1/Long Rest).' },
    { level: 10, name: 'Improved Combat Superiority', description: 'Superiority Dice become d10s.' },
    { level: 15, name: 'Relentless', description: 'Once per turn, roll 1d8 instead of expending a Superiority Die for a maneuver.' },
    { level: 18, name: 'Ultimate Combat Superiority', description: 'Superiority Dice become d12s.' },
  ],
  'fighter:champion': [
    { level: 3, name: 'Improved Critical & Remarkable Athlete', description: 'Weapon/Unarmed attacks score Critical Hits on 19–20; Advantage on Initiative and Athletics.' },
    { level: 7, name: 'Additional Fighting Style', description: 'Gain a second Fighting Style feat.' },
    { level: 10, name: 'Heroic Warrior', description: 'Gain Heroic Inspiration at the start of your turn in combat if you have none.' },
    { level: 15, name: 'Superior Critical', description: 'Weapon/Unarmed attacks score Critical Hits on 18–20.' },
    { level: 18, name: 'Survivor', description: 'Advantage on Death Saves; regain 5 + CON mod HP at the start of your turn if Bloodied.' },
  ],
  'fighter:eldritch-knight': [
    { level: 3, name: 'Spellcasting & War Bond', description: 'Cast Wizard spells using Intelligence; bond up to 2 weapons so you cannot be disarmed.' },
    { level: 7, name: 'War Magic', description: 'Replace one attack in your Attack action with a Wizard cantrip.' },
    { level: 10, name: 'Eldritch Strike', description: 'Creatures hit by your weapon attack have Disadvantage on their next save vs. your spell.' },
    { level: 15, name: 'Arcane Charge', description: 'Teleport up to 30 ft. when you use Action Surge.' },
    { level: 18, name: 'Improved War Magic', description: 'Replace two attacks in your Attack action with a level 1 or 2 Wizard spell.' },
  ],
  'fighter:psi-warrior': [
    { level: 3, name: 'Psionic Power', description: 'Gain Psionic Energy Dice (d6, scaling) for Protective Field, Psionic Strike, and Telekinetic Movement.' },
    { level: 7, name: 'Telekinetic Adept', description: 'Unlock Psi-Powered Leap (Fly speed) and Telekinetic Thrust (Prone or Push).' },
    { level: 10, name: 'Guarded Mind', description: 'Resistance to Psychic damage; spend a Psionic Die to end Charmed or Frightened.' },
    { level: 15, name: 'Bulwark of Force', description: 'Bonus Action: grant Half Cover to allies within 30 ft. for 1 minute.' },
    { level: 18, name: 'Telekinetic Master', description: 'Cast Telekinesis without a slot or components and make a weapon attack as a Bonus Action.' },
  ],
  'monk:mercy': [
    { level: 3, name: 'Hand of Harm, Hand of Healing & Implements', description: 'Spend 1 Focus to heal or deal extra Necrotic damage; gain Insight, Medicine, and Herbalism Kit.' },
    { level: 6, name: 'Physician’s Touch', description: 'Hand of Healing cures conditions; Hand of Harm applies Poisoned without a save.' },
    { level: 11, name: 'Flurry of Healing and Harm', description: 'Use Hand of Healing with Flurry of Blows without extra Focus; Hand of Harm once per turn free.' },
    { level: 17, name: 'Hand of Ultimate Mercy', description: 'Spend 5 Focus to restore a creature that died within 24 hours to life.' },
  ],
  'monk:shadow': [
    { level: 3, name: 'Shadow Arts', description: 'Gain Darkvision 60 ft., Minor Illusion, and spend 1 Focus to cast Darkness you can see through.' },
    { level: 6, name: 'Shadow Step', description: 'Bonus Action: teleport 60 ft. between dim light or darkness with Advantage on next melee attack.' },
    { level: 11, name: 'Improved Shadow Step', description: 'Spend 1 Focus to ignore the dim light/darkness requirement and make an Unarmed Strike on arrival.' },
    { level: 17, name: 'Cloak of Shadows', description: 'Spend 3 Focus to become Invisible in dim light/darkness and use Flurry of Blows free.' },
  ],
  'monk:elements': [
    { level: 3, name: 'Elemental Attunement & Manipulate Elements', description: 'Spend 1 Focus for +10 ft. Unarmed reach, elemental damage, and Push/Pull 10 ft.' },
    { level: 6, name: 'Elemental Burst', description: 'Action: spend 2 Focus for a 20-ft.-radius sphere dealing 3 Martial Arts dice of elemental damage.' },
    { level: 11, name: 'Stride of the Elements', description: 'Gain Fly and Swim speeds equal to your Speed while Elemental Attunement is active.' },
    { level: 17, name: 'Elemental Epitome', description: 'Gain Resistance to one element, +1 Martial Arts die damage, and deal damage when using Step of the Wind.' },
  ],
  'monk:open-hand': [
    { level: 3, name: 'Open Hand Technique', description: 'Flurry of Blows hits can Addle (no Opportunity Attacks), Push 15 ft., or Topple (Prone).' },
    { level: 6, name: 'Wholeness of Body', description: 'Bonus Action: regain HP equal to Martial Arts die + WIS mod (WIS mod/Long Rest).' },
    { level: 11, name: 'Fleet Step', description: 'Use Step of the Wind whenever you take a Bonus Action other than Step of the Wind.' },
    { level: 17, name: 'Quivering Palm', description: 'Spend 4 Focus on a hit to set lethal vibrations (10d12 Force damage on Action).' },
  ],
};

export const SRD_SUBCLASS_RESOURCES_A: Record<string, ResourceTemplate[]> = {
  'barbarian:zealot': [
    { id: 'warrior-of-the-gods', name: 'Warrior of the Gods (d12)', max: 4, resetOn: 'long-rest', sourceLabel: 'Path of the Zealot' },
  ],
  'cleric:light': [
    { id: 'warding-flare', name: 'Warding Flare', max: 3, resetOn: 'long-rest', sourceLabel: 'Light Domain' },
  ],
  'cleric:war': [
    { id: 'war-priest', name: 'War Priest', max: 3, resetOn: 'short-rest', sourceLabel: 'War Domain' },
  ],
  'fighter:battle-master': [
    { id: 'superiority-dice', name: 'Superiority Dice', max: 4, resetOn: 'short-rest', sourceLabel: 'Battle Master' },
  ],
  'fighter:psi-warrior': [
    { id: 'psionic-energy-dice', name: 'Psionic Energy Dice', max: 4, resetOn: 'long-rest', sourceLabel: 'Psi Warrior' },
  ],
  'monk:open-hand': [
    { id: 'wholeness-of-body', name: 'Wholeness of Body', max: 3, resetOn: 'long-rest', sourceLabel: 'Warrior of the Open Hand' },
  ],
};
