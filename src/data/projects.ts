export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
}

/** Tag, descriptor, summary, highlights and the outcome figure live in i18n/messages.
 *  No screenshots: the work is presented with type, outcomes and links. */
export interface Project {
  slug: string;
  index: string;
  name: string;
  /** Keep the title on one line (e.g. hyphenated package names). */
  nowrapTitle?: boolean;
  metrics?: ProjectMetric[];
  links?: ProjectLink[];
  /** In-page anchor to a live demo further down (#projects). */
  demo?: string;
  lead?: boolean;
}

export const SMART_DATE_INPUT_LINKS = {
  npm: 'https://www.npmjs.com/package/@gabrielgustavoandrade/smart-date-input',
  github: 'https://github.com/gabrielgustavoandrade/smart-date-input',
  packageName: '@gabrielgustavoandrade/smart-date-input',
} as const;

export const projects: Project[] = [
  {
    slug: 'interactive-ai',
    index: '01',
    name: 'InteractiveAI',
    lead: true,
  },
  {
    slug: 'smart-date-input',
    index: '02',
    name: 'smart-date-input',
    nowrapTitle: true,
    links: [
      { label: 'npm', url: SMART_DATE_INPUT_LINKS.npm },
      { label: 'GitHub', url: SMART_DATE_INPUT_LINKS.github },
    ],
    demo: '#projects',
  },
  {
    slug: 'mms-design-your-own',
    index: '03',
    name: 'M&M’s Design Your Own',
  },
];
