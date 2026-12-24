export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
}

/** Tag, descriptor, summary, highlights and the figure (or start date) live in i18n/messages.
 *  No screenshots: the work is presented with type, outcomes and links. */
export interface Project {
  slug: string;
  index: string;
  name: string;
  /** Keep the title on one line (e.g. hyphenated package names). */
  nowrapTitle?: boolean;
  metrics?: ProjectMetric[];
  links?: ProjectLink[];
  lead?: boolean;
}

export const SMART_DATE_INPUT_LINKS = {
  npm: 'https://www.npmjs.com/package/@gabrielgustavoandrade/smart-date-input',
  github: 'https://github.com/gabrielgustavoandrade/smart-date-input',
} as const;

/** Main WORK rows: real production work only. */
export const projects: Project[] = [
  { slug: 'interactive-ai', index: '01', name: 'InteractiveAI', lead: true },
  { slug: 'red-ventures', index: '02', name: 'Red Ventures' },
  // No line ever starts with the dot: it stays glued to "Valtech".
  { slug: 'valtech', index: '03', name: 'Valtech\u00a0· M&M’s' },
];

export interface SideProject {
  slug: string;
  name: string;
  links?: ProjectLink[];
}

/** Personal and open-source work: a discreet footnote under the main rows. */
export const sideProjects: SideProject[] = [
  { slug: 'holdout', name: 'Holdout' },
  {
    slug: 'smart-date-input',
    name: 'smart-date-input',
    links: [
      { label: 'npm', url: SMART_DATE_INPUT_LINKS.npm },
      { label: 'GitHub', url: SMART_DATE_INPUT_LINKS.github },
    ],
  },
];
