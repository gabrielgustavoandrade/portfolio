/** Scope, dates and the one takeaway per role live in i18n/messages.
 *  Client lists keep each dot glued to the name before it, so a wrapped
 *  line never starts with "·". */
export interface Experience {
  company: string;
  clients?: string;
}

export const experience: Experience[] = [
  {
    company: 'InteractiveAI',
  },
  {
    company: 'Red Ventures',
    clients: 'SaveOnEnergy\u00a0· ChooseEnergy\u00a0· ChooseTexasPower',
  },
  {
    company: 'Valtech',
    clients: 'Good Eggs\u00a0· M&M’s Design Your Own',
  },
  {
    company: 'Pacto',
  },
];
