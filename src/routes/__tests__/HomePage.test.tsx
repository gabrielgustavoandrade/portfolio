import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { vi } from 'vitest';
import { LANG_STORAGE_KEY } from '../../i18n/detectLanguage';
import { I18nProvider } from '../../i18n/I18nProvider';
import { HomePage } from '../HomePage';

function LocationProbe() {
  const { pathname, hash } = useLocation();
  return <output data-testid="location">{`${pathname}${hash}`}</output>;
}

const renderHomePage = (path = '/') =>
  render(
    <MemoryRouter
      initialEntries={[path]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <I18nProvider>
        <HomePage />
        <LocationProbe />
      </I18nProvider>
    </MemoryRouter>,
  );

const mockReducedMotion = () => {
  const original = window.matchMedia;
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });
  return () => {
    window.matchMedia = original;
  };
};

const BANNED = [
  /freelanc/i,
  /node\.?js/i,
  /plasma/i,
  /marmoraria/i,
  /langgraph/i,
  // The harness is publicly called Holdout.
  /agent-lab/i,
  /langfuse/i,
  /lang\s?chain/i,
  // No availability copy. Madrid appears only in Contact and the footer
  // Earth's map label (checked separately below).
  /goi[âa]nia/i,
  /\bremote\b/i,
  /brazil/i,
  /relocat/i,
  // M&M's stays "via Valtech" with no invented metrics.
  /\bmars\b/i,
  /\bMACH\b/,
  /amplience/i,
  /end-to-end/i,
  /joined early/i,
  /25% fewer bugs/i,
  /\$100M/i,
  /intentional youtube/i,
  /us remote/i,
  /\bcv\b|résumé|resume/i,
  // Retired hero and easter-egg pitfalls.
  /three\.js/i,
  /75 min/i,
  /falls up/i,
  /\bno solution\b/i,
  // The Fourier section is gone for good.
  /fourier/i,
  /capybara|capivara/i,
  // So are the voyage logbook lines and the Open source section.
  /\b(Log|Diário) 0[1-7]\b/,
  /try smart-date-input|teste o smart-date-input/i,
];

/** Page text without the footer Earth's map label (and optionally more). */
/** Text with no-break spaces read as plain spaces. */
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/\u00a0/g, ' ');

const pageText = (without: string[] = []) => {
  const clone = document.body.cloneNode(true) as HTMLElement;
  for (const node of clone.querySelectorAll(
    ['.night-earth', ...without].join(', '),
  )) {
    node.remove();
  }
  return clone.textContent ?? '';
};

describe('HomePage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the Maw hero with name, role and stack, no tagline, no section menu', () => {
    renderHomePage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Gabriel Andrade' }),
    ).toBeInTheDocument();
    const hero = document.querySelector('header.maw');
    expect(hero).not.toBeNull();
    for (const role of [
      'Senior Full Stack Engineer',
      'React, TypeScript, Next.js, Python',
    ]) {
      expect(hero?.textContent).toContain(role);
    }
    expect(hero?.textContent).not.toMatch(/in production/i);
    expect(document.body.textContent).not.toMatch(/not just/i);
    // One way in: the Work cue under the hero, plus the GA home link.
    expect(
      Array.from(hero?.querySelectorAll('a') ?? []).map((a) =>
        a.getAttribute('href'),
      ),
    ).toEqual(['#top', '#work']);
    expect(document.getElementById('work')).not.toBeNull();
    expect(
      screen.getByRole('button', { name: 'Pause motion' }),
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['#top']);
  });

  it('drops the old Earth hero, illustrated footer and decor', () => {
    renderHomePage();
    expect(document.querySelector('.earth, .earth__poster')).toBeNull();
    expect(document.querySelector('.cosmos, .space-decor')).toBeNull();
    expect(document.querySelector('img[src*="/space/"]')).toBeNull();
    expect(document.querySelector('img[src*="/textures/"]')).toBeNull();
  });

  it('wraps the trip in one voyage with the sky behind it', () => {
    renderHomePage();
    const voyage = document.querySelector('.voyage') as HTMLElement;
    expect(voyage).not.toBeNull();
    expect(voyage.firstElementChild).toHaveClass('voyage__sky');
    expect(voyage.querySelector('main#main-content')).not.toBeNull();
    expect(voyage.querySelector('footer')).not.toBeNull();
    // Hero stays outside the voyage.
    expect(voyage.querySelector('header.maw')).toBeNull();
    for (const leg of [
      ...document.querySelectorAll('section[id]'),
      document.querySelector('footer'),
    ]) {
      expect(leg).toHaveAttribute('data-live');
    }
  });

  it('walks the trip home in order', () => {
    renderHomePage();
    const order = Array.from(document.querySelectorAll('section[id]')).map(
      (section) => section.id,
    );
    expect(order).toEqual([
      'work',
      'platform',
      'harness',
      'experience',
      'about',
      'contact',
    ]);
    expect(document.getElementById('projects')).toBeNull();
  });

  it('lands without a second sitemap or contact list in the footer', () => {
    for (const path of ['/', '/pt-BR/']) {
      renderHomePage(path);
      const footer = document.querySelector('footer') as HTMLElement;
      expect(footer.querySelector('nav')).toBeNull();
      expect(footer.textContent).not.toMatch(/On this page|Nesta página/i);
      expect(footer.querySelector('a[href^="mailto:"]')).toBeNull();
      expect(
        Array.from(footer.querySelectorAll('a')).map((a) =>
          a.getAttribute('href'),
        ),
      ).toEqual(['#top']);
      cleanup();
    }
  });

  it('shows three production rows, then a discreet personal/OSS strip', () => {
    for (const [path, name, since, heads, kicker] of [
      [
        '/',
        'Work',
        'Since Mar 2026',
        ['InteractiveAI', 'Red Ventures', 'Valtech · M&M’s'],
        'Personal & open source',
      ],
      [
        '/pt-BR/',
        'Trabalhos',
        'Desde mar. 2026',
        ['InteractiveAI', 'Red Ventures', 'Valtech · M&M’s'],
        'Pessoal e open source',
      ],
    ] as const) {
      renderHomePage(path);
      const work = screen.getByRole('region', { name });
      const rows = within(work).getAllByRole('article');
      expect(rows).toHaveLength(3);
      expect(within(work).queryAllByRole('img')).toHaveLength(0);
      expect(
        rows.map((row) =>
          plain(within(row).getByRole('heading', { level: 3 }).textContent),
        ),
      ).toEqual(heads);
      // The dot never starts a wrapped line: it is glued to "Valtech".
      expect(
        within(rows[2]).getByRole('heading', { level: 3 }).textContent,
      ).toBe('Valtech\u00a0· M&M’s');
      const [interactive, redVentures, valtech] = rows;

      expect(interactive.querySelector('.work-row__since')).toHaveTextContent(
        since,
      );
      expect(interactive.querySelector('.work-row__value')).toBeNull();
      expect(interactive.textContent).toMatch(/Next\.js/);
      expect(interactive.textContent).not.toMatch(/Node\.js/);
      expect(redVentures.querySelector('.work-row__value')).toHaveTextContent(
        '~50–60%',
      );
      expect(redVentures.textContent).toMatch(/SaveOnEnergy/);
      expect(valtech.querySelector('.work-row__value')).toHaveTextContent(
        /^500(K| mil)\+$/,
      );
      expect(valtech.textContent).toMatch(/65%/);

      // Holdout and smart-date-input are no longer main rows.
      for (const row of rows) {
        expect(row.textContent).not.toMatch(/Holdout|smart-date-input/);
        expect(row.textContent).not.toMatch(/8\/8/);
      }
      expect(work.querySelectorAll('.work-row')).toHaveLength(3);

      const side = work.querySelector('aside.work-side') as HTMLElement;
      expect(side).not.toBeNull();
      expect(side.querySelector('.work-side__kicker')).toHaveTextContent(
        kicker,
      );
      const items = Array.from(side.querySelectorAll('.work-side__item'));
      expect(items).toHaveLength(2);
      expect(items[0]).toHaveTextContent('Holdout');
      expect(items[0]).toHaveTextContent(/3\/8/);
      expect(items[0]).toHaveTextContent(/8\/8/);
      expect(items[1]).toHaveTextContent('smart-date-input');
      // No giant numerals, no display titles, no jump links in the strip.
      expect(
        side.querySelector('.work-row__value, .work-row__title'),
      ).toBeNull();
      expect(side.querySelectorAll('a[href^="#"]')).toHaveLength(0);
      expect(
        within(items[0] as HTMLElement).queryAllByRole('link'),
      ).toHaveLength(0);
      const links = within(items[1] as HTMLElement).getAllByRole('link');
      expect(links.map((l) => l.getAttribute('href'))).toEqual([
        'https://www.npmjs.com/package/@gabrielgustavoandrade/smart-date-input',
        'https://github.com/gabrielgustavoandrade/smart-date-input',
      ]);
      // The strip comes after every production row.
      expect(
        rows[2].compareDocumentPosition(side) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      // Work stays an index: Platform and Harness ledes are not repeated.
      expect(work.textContent).not.toContain(
        'A harness for running coding agents as a team',
      );
      cleanup();
    }
  });

  it('reads as one linear scroll: no in-page jump links in the body', () => {
    for (const path of ['/', '/pt-BR/']) {
      renderHomePage(path);
      const main = document.querySelector('main#main-content') as HTMLElement;
      const jumps = Array.from(main.querySelectorAll('a[href^="#"]'));
      expect(jumps).toHaveLength(0);
      expect(main.textContent).not.toMatch(
        /try it live|see the replay|below|testar ao vivo|ver o replay/i,
      );
      cleanup();
    }
  });

  it('drops the Open source section; smart-date-input appears once, in the Work footnote', () => {
    renderHomePage();
    expect(document.getElementById('projects')).toBeNull();
    expect(screen.queryByRole('region', { name: /open source/i })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.querySelector('img[src*="milkyway-band"]')).toBeNull();
    expect(screen.getAllByText('smart-date-input')).toHaveLength(1);
  });

  it('shows the InteractiveAI platform loop as a schematic, no canvas', () => {
    renderHomePage();
    const platform = screen.getByRole('region', { name: 'Agent platform' });
    expect(platform).toHaveAttribute('id', 'platform');
    expect(platform.textContent).toContain('Orbit');
    expect(
      within(platform).getByRole('heading', {
        level: 3,
        name: 'InteractiveAI',
      }),
    ).toBeInTheDocument();
    expect(platform.textContent).toContain(
      'What I build here: one loop that keeps AI agents reliable in production.',
    );
    // ORBIT carries the three-body trigger in its head.
    expect(
      platform.querySelector('.section-head [data-easter="three-body"]'),
    ).not.toBeNull();

    const loop = within(platform).getByRole('figure', {
      name: 'Production agent loop',
    });
    const stages = within(loop)
      .getAllByRole('listitem')
      .map((item) => item.querySelector('.loop__name')?.textContent);
    expect(stages).toEqual(['Author', 'Run', 'Evaluate', 'Observe', 'Improve']);
    expect(loop.textContent).toContain('ClickHouse observability');
    expect(loop.textContent).toContain('Copilot agent');
    expect(loop.textContent).toContain('Back to Author');
    // Vector and CSS only: one hairline SVG, the single WebGL canvas stays in the hero.
    expect(loop.querySelectorAll('svg')).toHaveLength(1);
    expect(loop.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(platform.querySelector('canvas, img')).toBeNull();
    // The pulse and nodes are ambient loops, gated by data-live.
    expect(loop.querySelectorAll('.loop__node.amb')).toHaveLength(5);
    expect(loop.querySelectorAll('.loop__run.amb')).toHaveLength(2);

    const pillars = Array.from(
      platform.querySelectorAll('.platform__pillar'),
    ).map((pillar) => pillar.textContent);
    expect(pillars).toHaveLength(3);
    expect(pillars[0]).toMatch(/^01Composable operational specs/);
    expect(pillars[0]).toMatch(/Domain experts write policies/);
    expect(pillars[1]).toMatch(/^02Per-turn governance and observability/);
    expect(pillars[2]).toMatch(/^03Production platform architecture/);
    expect(pillars[2]).toMatch(/Python\/FastAPI services on Kubernetes/);
    // Zero invented numbers in the section body.
    const body = platform.querySelector('.section__body') as HTMLElement;
    expect(
      (body.textContent ?? '').replace(/0[1-5]|Next\.js/g, ''),
    ).not.toMatch(/\d/);
  });

  it('keeps Experience a lean timeline with one takeaway per role', () => {
    renderHomePage();

    const experience = screen.getByRole('region', { name: /experience/i });
    for (const company of [
      'InteractiveAI',
      'Red Ventures',
      'Valtech',
      'Pacto',
    ]) {
      expect(
        within(experience).getByRole('heading', { name: company }),
      ).toBeInTheDocument();
    }
    const periods = Array.from(
      experience.querySelectorAll('.experience__period'),
    ).map((node) => node.textContent);
    expect(periods).toEqual([
      'Mar 2026 – Present',
      'May 2024 – Mar 2026',
      'Sep 2021 – May 2024',
      'Jul 2019 – Sep 2021',
    ]);
    expect(experience.textContent).not.toMatch(/Contract/);
    expect(experience.querySelector('.experience__current')).toHaveTextContent(
      'Current',
    );
    // No bullet lists and no display figures: one takeaway per role.
    expect(within(experience).queryAllByRole('list')).toHaveLength(0);
    expect(
      experience.querySelector('.experience__points, .experience__headline'),
    ).toBeNull();
    const takeaways = Array.from(
      experience.querySelectorAll('.experience__takeaway'),
    ).map((node) => plain(node.textContent));
    expect(takeaways).toHaveLength(4);
    expect(takeaways[0]).toMatch(/production Copilot agent/);
    expect(takeaways[1]).toMatch(/trunk-based development/);
    expect(takeaways[2]).toMatch(/Catalyst\/LEAP/);
    expect(takeaways[3]).toMatch(/component library that cut dev time 35%/);
    // The big Work figures are told once, in Work.
    expect(experience.textContent).not.toMatch(/50–60%|500K\+/);
    // Pacto's scale lives in its scope line, once.
    const scopes = Array.from(
      experience.querySelectorAll('.experience__scope'),
    ).map((node) => plain(node.textContent));
    expect(scopes).toContain('1,000+ daily users · USD 1M+/day in payments');
    expect(experience.textContent?.match(/1,000\+ daily users/g)).toHaveLength(
      1,
    );
    expect(experience.textContent).not.toMatch(/in order/);
    const metrics = Array.from(
      experience.querySelectorAll('.experience__item strong'),
    ).map((node) => node.textContent);
    for (const metric of ['12-\u2060person team', '35%', 'USD 1M+/day']) {
      expect(metrics).toContain(metric);
    }
  });

  it('lists public contact links', () => {
    renderHomePage();
    const contact = screen.getByRole('region', { name: /contact/i });
    expect(contact.textContent).toContain(
      'Based in Madrid (CET). Email is the fastest way to reach me.',
    );
    expect(
      within(contact).getByRole('link', {
        name: /gabrielgustavoandrade@gmail\.com/i,
      }),
    ).toHaveAttribute('href', 'mailto:gabrielgustavoandrade@gmail.com');
    expect(
      within(contact).getByRole('link', { name: /linkedin/i }),
    ).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/gabrielgustavoandrade',
    );
    expect(
      within(contact).getByRole('link', { name: /github/i }),
    ).toHaveAttribute('href', 'https://github.com/gabrielgustavoandrade');
  });

  it('shows Holdout as in progress with a real session replay and no repo link', () => {
    const restore = mockReducedMotion();
    try {
      renderHomePage();
      const harness = screen.getByRole('region', { name: 'Agent harness' });
      expect(
        within(harness).getByRole('heading', { level: 3, name: 'Holdout' }),
      ).toBeInTheDocument();
      expect(
        within(harness).getByText('In progress').closest('.status-badge'),
      ).not.toBeNull();
      // A personal project, and visibly the smaller head of the two.
      expect(harness.querySelector('.harness__personal')).toHaveTextContent(
        'Personal project',
      );
      expect(harness.querySelector('.section-head--minor')).not.toBeNull();
      expect(harness.textContent).toContain('How I work:');
      expect(
        within(harness).getByText('Private repo for now.'),
      ).toBeInTheDocument();
      expect(harness.textContent).not.toMatch(
        /factory-style|still in progress/i,
      );
      const transcript = within(harness).getByRole('region', {
        name: /transcript/i,
      });
      expect(transcript).toHaveTextContent(
        '$ bun src/index.ts session start demo',
      );
      expect(transcript).toHaveTextContent(
        'evals look honest: naive fails, correct passes.',
      );
      // (the matcher collapses the recorded column padding)
      expect(transcript).toHaveTextContent('naive FAIL 3/8 checks');
      expect(transcript).toHaveTextContent('correct PASS 8/8 checks');
      // Verdict lines are marked so both read at a glance.
      expect(
        transcript.querySelector('.terminal__line--fail'),
      ).toHaveTextContent('naive FAIL 3/8 checks');
      expect(
        transcript.querySelector('.terminal__line--pass'),
      ).toHaveTextContent('correct PASS 8/8 checks');
      // Trimmed to the key steps: no degraded ping echoes or graph vocabulary.
      expect(transcript.textContent).not.toMatch(/\] ping|"node"/);
      expect(transcript.textContent).not.toMatch(
        /\/tmp\/|\/workspace\/|\/Users\//,
      );
      expect(within(harness).queryAllByRole('link')).toHaveLength(0);
    } finally {
      restore();
    }
  });

  it('drops the Fourier section and moves the three-body trigger to Platform', () => {
    renderHomePage();
    expect(document.getElementById('fourier')).toBeNull();
    expect(screen.queryByRole('region', { name: /fourier/i })).toBeNull();
    expect(pageText()).not.toMatch(/fourier|capybara/i);
    const platform = screen.getByRole('region', { name: 'Agent platform' });
    const trigger = platform.querySelector(
      '.section-head [data-easter="three-body"]',
    );
    expect(trigger).not.toBeNull();
    expect(
      screen
        .getByRole('region', { name: 'Experience' })
        .querySelector('[data-easter]'),
    ).toBeNull();
    expect(trigger).toHaveAccessibleName(
      'Open a three-body gravity simulation',
    );
  });

  it('places all three easter eggs, in both languages, with no log lines', async () => {
    const cases = [
      {
        path: '/',
        harness: 'Agent harness',
        platform: 'Agent platform',
        banana: 'A banana adrift in deep space',
        threeBody: 'Open a three-body gravity simulation',
        hawking: 'A distant amber point',
        bananaFact: '511 keV',
        hawkingLine: 'Hawking radiation',
        dialog: 'no general closed-form solution',
        close: 'Close',
      },
      {
        path: '/pt-BR/',
        harness: 'Harness de agentes',
        platform: 'Plataforma de agentes',
        banana: 'Uma banana à deriva no espaço profundo',
        threeBody: 'Abrir uma simulação gravitacional de três corpos',
        hawking: 'Um ponto âmbar distante',
        bananaFact: '511 keV',
        hawkingLine: 'Radiação Hawking',
        dialog: 'sem solução geral em forma fechada',
        close: 'Fechar',
      },
    ];
    for (const c of cases) {
      renderHomePage(c.path);
      const harness = screen.getByRole('region', { name: c.harness });
      expect(
        harness.querySelector('[data-easter="banana"]'),
      ).toHaveAccessibleName(c.banana);
      const footer = document.querySelector('footer');
      expect(
        footer?.querySelector('[data-easter="hawking"]'),
      ).toHaveAccessibleName(c.hawking);
      const platform = screen.getByRole('region', { name: c.platform });
      expect(
        platform.querySelector('.section-head [data-easter="three-body"]'),
      ).toHaveAccessibleName(c.threeBody);
      expect(document.querySelectorAll('[data-easter]')).toHaveLength(3);
      expect(
        document.querySelector('.section-head__log, .footer__log'),
      ).toBeNull();
      expect(document.body.textContent).not.toMatch(/\b(Log|Diário) 0[1-7]\b/);

      // Each egg still opens on its own, with no story line to lean on.
      fireEvent.click(screen.getByRole('button', { name: c.banana }));
      expect(
        document.querySelector('[data-easter-card="banana"]'),
      ).toHaveTextContent(c.bananaFact);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(document.querySelector('[data-easter-card="banana"]')).toBeNull();

      // A press outside the banana card closes it too.
      fireEvent.click(screen.getByRole('button', { name: c.banana }));
      expect(
        document.querySelector('[data-easter-card="banana"]'),
      ).not.toBeNull();
      fireEvent.pointerDown(document.body);
      expect(document.querySelector('[data-easter-card="banana"]')).toBeNull();

      const dot = screen.getByRole('button', { name: c.hawking });
      for (let i = 1; i <= 4; i++) {
        fireEvent.click(dot);
        // Each tap before the reveal shows: the dot charges up.
        expect(dot).toHaveAttribute('data-charge', String(i));
        expect(dot.querySelector('.egg-hawking__ring')).not.toBeNull();
      }
      fireEvent.click(dot);
      expect(
        document.querySelector('[data-easter-line="hawking"]'),
      ).toHaveTextContent(c.hawkingLine);

      fireEvent.click(screen.getByRole('button', { name: c.threeBody }));
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveTextContent(c.dialog);
      fireEvent.click(within(dialog).getByRole('button', { name: c.close }));
      expect(screen.queryByRole('dialog')).toBeNull();
      // ...and Escape closes it as well.
      fireEvent.click(screen.getByRole('button', { name: c.threeBody }));
      await screen.findByRole('dialog');
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('dialog')).toBeNull();
      cleanup();
    }
  });

  it('shows the Earth once, at the very end, with one line leading there', () => {
    renderHomePage();
    const earths = [...document.querySelectorAll('.voyage img[src*="earth"]')];
    expect(earths.length).toBeGreaterThan(0);
    for (const img of earths) expect(img.closest('footer')).not.toBeNull();
    // Experience hands the line over to About and Contact; the footer lands it.
    expect(
      document.querySelector('#experience .experience__exit'),
    ).not.toBeNull();
    for (const id of ['#about', '#contact']) {
      expect(
        document.querySelector(`${id} > .route`)?.getAttribute('aria-hidden'),
      ).toBe('true');
    }
    expect(document.querySelectorAll('footer .landing')).toHaveLength(1);
    // one Madrid per framing (phone, desktop): the line needs a target
    expect(document.querySelectorAll('footer [data-madrid]')).toHaveLength(2);
  });

  it('opens Agent harness on the galaxy, with its full credit', () => {
    renderHomePage();
    const harness = document.querySelector('#harness') as HTMLElement;
    const galaxy = harness.querySelector('.harness__galaxy');
    expect(galaxy?.getAttribute('src')).toBe('/deep/ngc1300-large.webp');
    expect(galaxy?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(harness.querySelector('.harness__credit')?.textContent).toMatch(
      /Hubble Heritage Team \(STScI\/AURA\).*Knezek/,
    );
  });

  it('ends at home: night Earth over Madrid and the WebGL credit', () => {
    renderHomePage();
    const footer = document.querySelector('footer') as HTMLElement;
    expect(footer.querySelector('.footer__meta')?.textContent).toMatch(
      /^Built with React, TypeScript and WebGL · Gabriel Andrade © \d{4}$/,
    );
    // "Home" once (the kicker), no end-of-page caption.
    expect(footer.textContent).not.toMatch(/end of page/i);
    expect(footer.textContent?.match(/Home/g)).toHaveLength(1);
    expect(footer.textContent).toContain('Back to top');
    const earth = footer.querySelector('.night-earth');
    expect(earth).not.toBeNull();
    expect(earth?.textContent).toContain('Madrid · 40.4° N, 3.7° W');
    // Reading order: kicker, back to top with the dot, then the credit line.
    const order = [
      '.footer__kicker',
      '.footer__top',
      '.egg-hawking',
      '.footer__meta',
    ].map((sel) => footer.querySelector(sel) as HTMLElement);
    for (let i = 1; i < order.length; i++) {
      expect(
        order[i - 1].compareDocumentPosition(order[i]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    // One still per framing, decorative and lazy: the figure has the label.
    const stills = [...footer.querySelectorAll('img')];
    expect(stills).toHaveLength(2);
    for (const img of stills) {
      expect(img.getAttribute('src')).toMatch(/^\/deep\/earth-home-/);
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('loading')).toBe('lazy');
    }
  });

  it('keeps retired copy off the page', () => {
    const check = () => {
      const text = pageText();
      for (const pattern of BANNED) {
        expect(text).not.toMatch(pattern);
      }
      // Madrid appears once in text (Contact) plus the Earth's map label.
      expect(pageText(['#contact'])).not.toMatch(/madri/i);
      expect(text).not.toMatch(
        /agentic|selected systems|craft proof|capybara, in circles|lives in|keep it honest|fail-open|exposed secrets/i,
      );
    };

    renderHomePage();
    check();
    cleanup();

    const restore = mockReducedMotion();
    try {
      renderHomePage();
      check();
    } finally {
      restore();
    }
  });

  it('skips scroll animations with reduced motion', () => {
    const restore = mockReducedMotion();
    try {
      renderHomePage();
      for (const row of document.querySelectorAll('.work-row')) {
        expect(row).toHaveAttribute('data-reveal', 'in');
      }
      expect(screen.queryByRole('button', { name: 'Replay' })).toBeNull();
      // Nothing is held back: every reveal is already at rest.
      expect(document.querySelector('[data-reveal="pending"]')).toBeNull();
      for (const el of document.querySelectorAll('[data-r]')) {
        expect(el).toHaveAttribute('data-reveal', 'in');
      }
      // No frame loop runs.
      expect(document.querySelector('[data-loop="running"]')).toBeNull();
    } finally {
      restore();
    }
  });

  describe('language toggle', () => {
    const setNavigatorLanguages = (languages: string[]) => {
      const spy = vi
        .spyOn(window.navigator, 'languages', 'get')
        .mockReturnValue(languages);
      return () => spy.mockRestore();
    };

    afterEach(() => {
      document.documentElement.lang = 'en';
    });

    it('switches every section to pt-BR via /pt-BR/, updates <html lang> and persists', async () => {
      const user = userEvent.setup();
      renderHomePage('/#contact');

      const toggle = screen.getByRole('group', { name: 'Language' });
      const en = within(toggle).getByRole('button', { name: 'English' });
      const pt = within(toggle).getByRole('button', { name: 'Português' });
      expect(en).toHaveAttribute('aria-pressed', 'true');
      expect(pt).toHaveAttribute('aria-pressed', 'false');
      expect(document.documentElement.lang).toBe('en');

      await user.click(pt);

      expect(screen.getByTestId('location')).toHaveTextContent(
        '/pt-BR/#contact',
      );
      expect(pt).toHaveAttribute('aria-pressed', 'true');
      expect(en).toHaveAttribute('aria-pressed', 'false');
      expect(document.documentElement.lang).toBe('pt-BR');
      expect(document.title).toBe(
        'Gabriel Andrade — Engenheiro Full Stack Sênior',
      );
      expect(window.localStorage.getItem(LANG_STORAGE_KEY)).toBe('pt');

      const nav = screen.getByRole('navigation', { name: 'Principal' });
      expect(
        within(nav)
          .getAllByRole('link')
          .map((link) => link.getAttribute('href')),
      ).toEqual(['#top']);
      expect(document.querySelector('.maw-cue')).toHaveTextContent('Trabalhos');
      expect(screen.getByRole('group', { name: 'Idioma' })).toBeInTheDocument();

      const harness = screen.getByRole('region', {
        name: 'Harness de agentes',
      });
      expect(within(harness).getByText('Em andamento')).toBeInTheDocument();
      expect(within(harness).getByText('Projeto pessoal')).toBeInTheDocument();
      expect(harness.textContent).toContain('Espaço profundo');
      expect(
        screen.getByRole('region', { name: 'Experiência' }).textContent,
      ).toMatch(/mar\. 2026 – atual/);
      expect(
        screen.getByRole('region', { name: 'Experiência' }).textContent,
      ).not.toMatch(/Contrato/);
      const platform = screen.getByRole('region', {
        name: 'Plataforma de agentes',
      });
      expect(platform).toHaveAttribute('id', 'platform');
      expect(platform.textContent).toContain('Órbita');
      expect(
        Array.from(platform.querySelectorAll('.loop__name')).map(
          (node) => node.textContent,
        ),
      ).toEqual(['Criar', 'Executar', 'Avaliar', 'Observar', 'Melhorar']);
      expect(platform.textContent).toContain('Volta para Criar');
      expect(platform.querySelectorAll('.platform__pillar')).toHaveLength(3);
      expect(screen.queryByRole('textbox')).toBeNull();
      expect(
        screen
          .getByRole('region', { name: 'Trabalhos' })
          .querySelector('.work-row__since'),
      ).toHaveTextContent('Desde mar. 2026');
      expect(
        screen.queryByRole('link', { name: /testar ao vivo|ver o replay/i }),
      ).toBeNull();
      const footer = document.querySelector('footer') as HTMLElement;
      expect(footer.textContent).toContain(
        'Feito com React, TypeScript e WebGL · Gabriel Andrade ©',
      );
      expect(footer.querySelector('.footer__kicker')).toHaveTextContent(
        'Em casa',
      );
      expect(footer.textContent).not.toMatch(/fim da página/i);
      expect(
        screen.getByRole('region', { name: 'Contato' }).textContent,
      ).toContain('Moro em Madri (CET).');
      expect(document.querySelector('header.maw')).toHaveTextContent(
        'Engenheiro Full Stack Sênior',
      );
      expect(document.body.textContent).not.toMatch(
        /não só engenheiros|not just/i,
      );
      expect(pageText(['#contact'])).not.toMatch(/madri/i);
      expect(footer.textContent).toContain('Voltar ao topo');

      // Brazilian, not European, Portuguese; and none of the retired copy.
      const text = pageText();
      expect(text).not.toMatch(
        /\b(ecrã|telemóvel|ficheiro|equipa|utilizador)/i,
      );
      for (const pattern of BANNED) {
        expect(text).not.toMatch(pattern);
      }

      await user.click(within(toggle).getByRole('button', { name: 'English' }));
      expect(screen.getByTestId('location')).toHaveTextContent('/#contact');
      expect(document.documentElement.lang).toBe('en');
      expect(window.localStorage.getItem(LANG_STORAGE_KEY)).toBe('en');
      expect(
        screen.getByRole('region', { name: 'Agent harness' }),
      ).toBeInTheDocument();
    });

    it('renders pt-BR at /pt-BR/ regardless of browser language', () => {
      const restore = setNavigatorLanguages(['en-US']);
      try {
        renderHomePage('/pt-BR/');
        expect(
          screen.getByRole('button', { name: 'Português' }),
        ).toHaveAttribute('aria-pressed', 'true');
        expect(document.documentElement.lang).toBe('pt-BR');
        expect(document.querySelector('header.maw')).toHaveTextContent(
          'Engenheiro Full Stack Sênior',
        );
      } finally {
        restore();
      }
    });

    it('sends / to /pt-BR/ when pt-BR was saved on a previous visit', () => {
      window.localStorage.setItem(LANG_STORAGE_KEY, 'pt');
      renderHomePage('/#work');
      expect(screen.getByTestId('location')).toHaveTextContent('/pt-BR/#work');
      expect(screen.getByRole('button', { name: 'Português' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(
        screen.getByRole('heading', { level: 1, name: 'Gabriel Andrade' }),
      ).toBeInTheDocument();
      expect(document.documentElement.lang).toBe('pt-BR');
    });

    it('stays in English on / without a saved choice, even for pt browsers', () => {
      const restore = setNavigatorLanguages(['pt-BR', 'en']);
      try {
        renderHomePage();
        expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
        expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
        expect(document.documentElement.lang).toBe('en');
      } finally {
        restore();
      }
    });
  });
});
