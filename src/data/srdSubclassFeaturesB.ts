import type { LevelFeature, ResourceTemplate } from '@/types';

export const SRD_SUBCLASS_FEATURES_B: Record<string, LevelFeature[]> = {
  'paladin:devotion': [
    { level: 3, name: 'Oath of Devotion Spells & Sacred Weapon', description: 'Imbue a weapon with Channel Divinity to add CHA mod to attack rolls and emit bright light.' },
    { level: 7, name: 'Aura of Devotion', description: 'You and allies in your Aura of Protection have Immunity to the Charmed condition.' },
    { level: 15, name: 'Smite of Protection', description: 'Divine Smite grants Half Cover to you and allies in your aura until the start of your next turn.' },
    { level: 20, name: 'Holy Nimbus', description: 'Bonus Action: emit sunlight dealing Radiant damage and granting Advantage on saves vs. Fiends/Undead.' },
  ],
  'paladin:glory': [
    { level: 3, name: 'Oath of Glory Spells, Inspiring Smite & Peerless Athlete', description: 'Channel Divinity to grant Temp HP after Divine Smite or boost Athletics/Acrobatics and jump distance.' },
    { level: 7, name: 'Aura of Alacrity', description: 'Your speed increases by 10 ft.; allies starting their turn in your aura gain +10 ft. speed.' },
    { level: 15, name: 'Glorious Defense', description: 'Reaction: add CHA mod to an ally’s AC and make a weapon attack if the attack misses.' },
    { level: 20, name: 'Living Legend', description: 'Bonus Action: Advantage on CHA checks, turn missed attacks into hits, and reroll failed saves.' },
  ],
  'paladin:ancients': [
    { level: 3, name: 'Oath of the Ancients Spells & Nature’s Wrath', description: 'Channel Divinity to restrain creatures within 15 ft. with spectral vines.' },
    { level: 7, name: 'Aura of Warding', description: 'You and allies in your Aura of Protection have Resistance to Necrotic, Psychic, and Radiant damage.' },
    { level: 15, name: 'Undying Sentinel', description: 'Drop to 1 HP instead of 0 HP (1/Long Rest); you suffer none of the drawbacks of old age.' },
    { level: 20, name: 'Elder Champion', description: 'Bonus Action: regain 10 HP per turn, cast Paladin spells as Bonus Actions, and give foes Disadvantage on saves.' },
  ],
  'paladin:vengeance': [
    { level: 3, name: 'Oath of Vengeance Spells & Vow of Enmity', description: 'Spend Channel Divinity when attacking to gain Advantage on attacks against one creature for 1 minute.' },
    { level: 7, name: 'Relentless Avenger', description: 'Move up to half your speed without Opportunity Attacks when you hit with an Opportunity Attack.' },
    { level: 15, name: 'Soul of Vengeance', description: 'Reaction: make a melee attack when your Vow of Enmity target makes an attack.' },
    { level: 20, name: 'Avenging Angel', description: 'Bonus Action: gain 60-ft. Fly speed and frighten enemies in a 30-ft. aura for 10 minutes.' },
  ],
  'ranger:beast-master': [
    { level: 3, name: 'Primal Companion', description: 'Bond with a Beast of the Land, Sea, or Sky that acts on your turn.' },
    { level: 7, name: 'Exceptional Training', description: 'Command your beast as a Bonus Action to Dash, Disengage, Dodge, or Help; attacks deal Force damage.' },
    { level: 11, name: 'Bestial Fury', description: 'Your Primal Companion makes two attacks when commanded to take the Beast’s Strike action.' },
    { level: 15, name: 'Share Spells', description: 'Spells you cast targeting yourself also affect your Primal Companion within 30 ft.' },
  ],
  'ranger:fey-wanderer': [
    { level: 3, name: 'Dreadful Strikes, Fey Wanderer Spells & Otherworldly Glamour', description: 'Deal +1d4 Psychic damage once per turn per target; add WIS mod to CHA checks.' },
    { level: 7, name: 'Beguiling Twist', description: 'Advantage on saves vs. Charmed/Frightened; Reaction to redirect a failed save onto another creature.' },
    { level: 11, name: 'Fey Reinforcements', description: 'Cast Summon Fey without Material components (1/Long Rest) and without Concentration for 1 minute.' },
    { level: 15, name: 'Misty Wanderer', description: 'Cast Misty Step without a slot (WIS mod/Long Rest) and bring one willing creature along.' },
  ],
  'ranger:gloom-stalker': [
    { level: 3, name: 'Dread Ambusher, Gloom Stalker Spells & Umbral Sight', description: 'Add WIS mod to Initiative, +2d6 Psychic on a hit (WIS mod/Long Rest), and Invisible to Darkvision.' },
    { level: 7, name: 'Iron Mind', description: 'Gain proficiency in Wisdom saving throws (or INT/CHA if already proficient).' },
    { level: 11, name: 'Stalker’s Flurry', description: 'Dread Ambusher deals 2d8 Psychic and can frighten nearby foes or trigger a bonus attack.' },
    { level: 15, name: 'Shadowy Dodge', description: 'Reaction: impose Disadvantage on an attack roll against you and teleport 30 ft.' },
  ],
  'ranger:hunter': [
    { level: 3, name: 'Hunter’s Lore & Hunter’s Prey', description: 'Learn target immunities/resistances via Hunter’s Mark; choose Colossus Slayer (+1d8) or Horde Breaker.' },
    { level: 7, name: 'Defensive Tactics', description: 'Choose Escape the Horde (Opportunity Attacks have Disadvantage) or Multiattack Defense.' },
    { level: 11, name: 'Superior Hunter’s Prey', description: 'Once per turn, deal Hunter’s Mark damage to a second creature within 30 ft. of your mark.' },
    { level: 15, name: 'Superior Hunter’s Defense', description: 'Reaction: gain Resistance to triggering damage and all damage of that type until end of turn.' },
  ],
  'rogue:arcane-trickster': [
    { level: 3, name: 'Spellcasting & Mage Hand Legerdemain', description: 'Cast Wizard spells using Intelligence; Invisible Mage Hand can pick locks and disarm traps at range.' },
    { level: 9, name: 'Magical Ambush', description: 'Targets have Disadvantage on saves against your spells if you have the Invisible condition.' },
    { level: 13, name: 'Versatile Trickster', description: 'Use Trip Cunning Strike on a creature within 5 ft. of your Mage Hand.' },
    { level: 17, name: 'Spell Thief', description: 'Reaction: negate a spell cast at you and steal it to cast within 8 hours (1/Long Rest).' },
  ],
  'rogue:assassin': [
    { level: 3, name: 'Assassinate & Assassin’s Tools', description: 'Advantage on Initiative and attacks vs. creatures that haven’t acted; +Rogue level damage on Round 1.' },
    { level: 9, name: 'Infiltration Expertise', description: 'Adopt a false identity and mimic speech and handwriting flawlessly.' },
    { level: 13, name: 'Envenom Weapons', description: 'Poison Cunning Strike deals +2d6 Poison damage and ignores Poison Resistance.' },
    { level: 17, name: 'Death Strike', description: 'Round 1 Sneak Attack forces a CON save or doubles the attack’s damage.' },
  ],
  'rogue:soulknife': [
    { level: 3, name: 'Psionic Power & Psychic Blades', description: 'Gain Psionic Energy Dice (d6, scaling); manifest thrown/melee Psychic Blades dealing Psychic damage.' },
    { level: 9, name: 'Soul Blades', description: 'Add a Psionic Die to missed Psychic Blade attacks (Homing Strikes) or teleport via Psychic Teleportation.' },
    { level: 13, name: 'Psychic Veil', description: 'Action: become Invisible for 1 hour (1/Long Rest or spend a Psionic Die).' },
    { level: 17, name: 'Rend Mind', description: 'Psychic Blade Sneak Attack can force a WIS save or Stun the target for 1 minute.' },
  ],
  'rogue:thief': [
    { level: 3, name: 'Fast Hands & Second-Story Work', description: 'Use Cunning Action for Sleight of Hand or Magic items; gain Climb speed and DEX-based jumping.' },
    { level: 9, name: 'Supreme Sneak', description: 'Unlock Stealth Attack Cunning Strike to stay Hidden after attacking behind cover.' },
    { level: 13, name: 'Use Magic Device', description: 'Attune to 4 magic items, chance to not expend charges, and cast any Spell Scroll using INT.' },
    { level: 17, name: 'Thief’s Reflexes', description: 'Take two turns during the first round of combat (1/Long Rest).' },
  ],
  'sorcerer:aberrant': [
    { level: 3, name: 'Psionic Spells & Telepathic Speech', description: 'Always-prepared psionic spells; Bonus Action telepathy out to 30 ft.' },
    { level: 6, name: 'Psionic Sorcery', description: 'Cast Psionic Spells using Sorcery Points equal to spell level without Verbal/Somatic components.' },
    { level: 14, name: 'Revelation in Flesh', description: 'Spend Sorcery Points for Fly speed, Blindsight, squeezing, or Swim speed for 10 minutes.' },
    { level: 18, name: 'Warping Implosion', description: 'Action: teleport 120 ft., pulling creatures into a 30-ft. vortex for 3d10 Force damage.' },
  ],
  'sorcerer:clockwork': [
    { level: 3, name: 'Clockwork Spells & Restore Balance', description: 'Always-prepared order spells; Reaction: cancel Advantage or Disadvantage on a d20 test.' },
    { level: 6, name: 'Bastion of Law', description: 'Action: spend 1–5 Sorcery Points to create a ward of d8 damage-reducing dice.' },
    { level: 14, name: 'Trance of Order', description: 'Bonus Action: attacks against you can’t have Advantage and your d20 rolls treat 9 or lower as 10.' },
    { level: 18, name: 'Clockwork Cavalcade', description: 'Action: heal 100 HP distributed in a 30-ft. cube, repair objects, and end low-level spells.' },
  ],
  'sorcerer:draconic': [
    { level: 3, name: 'Draconic Resilience & Draconic Spells', description: '+1 HP per Sorcerer level; unarmored AC = 10 + DEX + CHA; always-prepared draconic spells.' },
    { level: 6, name: 'Elemental Affinity', description: 'Resistance to your draconic element and add CHA mod to one damage roll of matching spells.' },
    { level: 14, name: 'Dragon Wings', description: 'Bonus Action: sprout dragon wings gaining a 60-ft. Fly speed for 1 hour.' },
    { level: 18, name: 'Dragon Companion', description: 'Cast Summon Dragon without Material components (1/Long Rest) and without Concentration.' },
  ],
  'sorcerer:wild-magic': [
    { level: 3, name: 'Wild Magic Surge & Tides of Chaos', description: 'Gain Advantage on one d20 test (1/Long Rest or Wild Magic Surge); trigger unpredictable surges.' },
    { level: 6, name: 'Bend Luck', description: 'Reaction: spend 1 Sorcery Point to add or subtract 1d4 from another creature’s d20 test.' },
    { level: 14, name: 'Controlled Chaos', description: 'Roll twice on the Wild Magic Surge table and use either number.' },
    { level: 18, name: 'Tamed Surge', description: 'Choose a specific Wild Magic Surge effect when you cast a Sorcerer spell (1/Long Rest).' },
  ],
  'warlock:archfey': [
    { level: 3, name: 'Archfey Spells & Steps of the Fey', description: 'Cast Misty Step without a slot (CHA mod/Long Rest) with Refreshing or Taunting Step effects.' },
    { level: 6, name: 'Misty Escape', description: 'Reaction: cast Misty Step when taking damage with Disappearing or Dreadful Step effects.' },
    { level: 10, name: 'Beguiling Defenses', description: 'Immunity to Charmed; Reaction to halve damage and reflect Psychic damage onto an attacker.' },
    { level: 14, name: 'Bewitching Magic', description: 'Cast Misty Step for free as part of casting an Enchantment or Illusion spell.' },
  ],
  'warlock:celestial': [
    { level: 3, name: 'Celestial Spells & Healing Light', description: 'Bonus Action: heal a creature within 60 ft. from a pool of (1 + Warlock level) d6s.' },
    { level: 6, name: 'Radiant Soul', description: 'Resistance to Radiant damage; add CHA mod to one Radiant or Fire damage roll per spell.' },
    { level: 10, name: 'Celestial Resilience', description: 'Gain Temp HP equal to Warlock level + CHA mod on Short/Long Rest and grant half to allies.' },
    { level: 14, name: 'Searing Vengeance', description: 'When making a Death Save, spring up with half HP, blind nearby foes, and deal Radiant damage.' },
  ],
  'warlock:fiend': [
    { level: 3, name: 'Fiend Spells & Dark One’s Blessing', description: 'Gain CHA mod + Warlock level Temp HP when you reduce an enemy to 0 HP.' },
    { level: 6, name: 'Dark One’s Own Luck', description: 'Add 1d10 to an ability check or saving throw (CHA mod/Long Rest).' },
    { level: 10, name: 'Fiendish Resilience', description: 'Choose a damage type after each Short or Long Rest to gain Resistance to it.' },
    { level: 14, name: 'Hurl Through Hell', description: 'Send a hit target through the lower planes for 8d10 Psychic damage and Incapacitated (1/Long Rest).' },
  ],
  'warlock:great-old-one': [
    { level: 3, name: 'Awakened Mind, Great Old One Spells & Psychic Spells', description: 'Telepathy out to 30 ft.; cast Enchantment/Illusion spells without Verbal/Somatic components and deal Psychic.' },
    { level: 6, name: 'Clairvoyant Combatant', description: 'Bonus Action: impose Disadvantage on a creature’s attacks against you and gain Advantage against it.' },
    { level: 10, name: 'Eldritch Hex & Thought Shield', description: 'Hex gives Disadvantage on saves; Resistance to Psychic damage and reflect it back.' },
    { level: 14, name: 'Create Thrall', description: 'Cast Summon Aberration without Material components and bind it without Concentration.' },
  ],
  'wizard:abjurer': [
    { level: 3, name: 'Abjuration Savant & Arcane Ward', description: 'Add 2 Abjuration spells; create a protective ward with HP = 2 × Wizard level + INT mod.' },
    { level: 6, name: 'Projected Ward', description: 'Reaction: absorb damage dealt to an ally within 30 ft. using your Arcane Ward.' },
    { level: 10, name: 'Spell Breaker', description: 'Counterspell and Dispel Magic always prepared; add Proficiency Bonus to their ability checks.' },
    { level: 14, name: 'Spell Resistance', description: 'Advantage on saving throws against spells and Resistance to the damage of spells.' },
  ],
  'wizard:diviner': [
    { level: 3, name: 'Divination Savant & Portent', description: 'Roll two d20s after a Long Rest and replace any d20 test you can see with a stored roll.' },
    { level: 6, name: 'Expert Divination', description: 'Casting a Divination spell of level 2+ regains a lower-level expended spell slot.' },
    { level: 10, name: 'The Third Eye', description: 'Bonus Action: gain Darkvision, Ethereal Sight, or See Invisibility until your next rest.' },
    { level: 14, name: 'Greater Portent', description: 'Roll three d20s for Portent instead of two.' },
  ],
  'wizard:evoker': [
    { level: 3, name: 'Evocation Savant & Potent Cantrip', description: 'Creatures that succeed on saves against your damaging cantrips still take half damage.' },
    { level: 6, name: 'Sculpt Spells', description: 'Protect allies from your Evocation spells (automatic save success and 0 damage).' },
    { level: 10, name: 'Empowered Evocation', description: 'Add your Intelligence modifier to one damage roll of any Wizard Evocation spell.' },
    { level: 14, name: 'Overchannel', description: 'Deal maximum damage with a level 1–5 Wizard spell (1/Long Rest free, Necrotic backlash thereafter).' },
  ],
  'wizard:illusionist': [
    { level: 3, name: 'Illusion Savant & Improved Illusions', description: 'Cast Illusion spells without Verbal components; Minor Illusion creates both image and sound.' },
    { level: 6, name: 'Phantasmal Creatures', description: 'Summon Beast and Summon Fey always prepared as Illusion spells; cast once free without a slot.' },
    { level: 10, name: 'Illusory Self', description: 'Reaction: create an illusory duplicate to force an incoming attack to miss (1/Short or Long Rest).' },
    { level: 14, name: 'Illusory Reality', description: 'Bonus Action: make one inanimate object from an Illusion spell real for 1 minute.' },
  ],
};

export const SRD_SUBCLASS_RESOURCES_B: Record<string, ResourceTemplate[]> = {
  'rogue:soulknife': [
    { id: 'psionic-energy-dice', name: 'Psionic Energy Dice', max: 4, resetOn: 'long-rest', sourceLabel: 'Soulknife' },
  ],
  'sorcerer:wild-magic': [
    { id: 'tides-of-chaos', name: 'Tides of Chaos', max: 1, resetOn: 'long-rest', sourceLabel: 'Wild Magic Sorcery' },
  ],
  'warlock:archfey': [
    { id: 'steps-of-the-fey', name: 'Steps of the Fey', max: 3, resetOn: 'long-rest', sourceLabel: 'Archfey Patron' },
  ],
  'warlock:celestial': [
    { id: 'healing-light', name: 'Healing Light (d6)', max: 4, resetOn: 'long-rest', sourceLabel: 'Celestial Patron' },
  ],
  'wizard:diviner': [
    { id: 'portent', name: 'Portent Dice', max: 2, resetOn: 'long-rest', sourceLabel: 'Diviner' },
  ],
};
