import { describe, expect, it } from 'vitest';
import { LANGS, MESSAGES } from './messages';

describe('stage copy', () => {
  it('gives every stage of the trip a dry kicker and no logbook line', () => {
    const expected = {
      en: [
        'Departure',
        'Orbit',
        'Deep space',
        'Approach',
        'Atmosphere',
        'Landing',
        'Home',
      ],
      pt: [
        'Partida',
        'Órbita',
        'Espaço profundo',
        'Aproximação',
        'Atmosfera',
        'Pouso',
        'Casa',
      ],
    };
    for (const lang of LANGS) {
      const t = MESSAGES[lang];
      const stages = [
        t.work,
        t.platform,
        t.harness,
        t.experience,
        t.about,
        t.contact,
        t.footer,
      ];
      expect(stages.map((stage) => stage.kicker)).toEqual(expected[lang]);
      for (const stage of stages) {
        expect(stage).not.toHaveProperty('log');
        // No narration: a kicker is a stage name, never a sentence.
        expect(stage.kicker).not.toMatch(/[:.·]/);
      }
    }
  });

  it('has no poetic Log / Diário lines anywhere', () => {
    const all = JSON.stringify(MESSAGES);
    expect(all).not.toMatch(/\b(Log|Diário) 0[1-7]\b/);
  });

  it('never mentions private project names or retired tooling', () => {
    const all = JSON.stringify(MESSAGES);
    expect(all).not.toMatch(/LangGraph|Langfuse|agent-lab/i);
    expect(all).not.toMatch(/node\.?js/i);
  });

  it('has no trace of the retired Fourier and Open source sections', () => {
    const all = JSON.stringify(MESSAGES);
    expect(all).not.toMatch(/fourier|capybara|capivara/i);
    for (const lang of LANGS) {
      const t = MESSAGES[lang];
      expect(t).not.toHaveProperty('fourier');
      expect(t).not.toHaveProperty('craft');
      expect(t).not.toHaveProperty('liveDemo');
      expect(t.nav).not.toHaveProperty('projects');
    }
    expect(MESSAGES.en.nav.platform).toBe('Platform');
    expect(MESSAGES.pt.nav.platform).toBe('Plataforma');
  });

  it('describes the platform loop in five stages, closing back on Author', () => {
    expect(MESSAGES.en.platform.stages.map((stage) => stage.name)).toEqual([
      'Author',
      'Run',
      'Evaluate',
      'Observe',
      'Improve',
    ]);
    expect(MESSAGES.pt.platform.stages.map((stage) => stage.name)).toEqual([
      'Criar',
      'Executar',
      'Avaliar',
      'Observar',
      'Melhorar',
    ]);
    expect(MESSAGES.en.platform.loopBack).toMatch(/Author/);
    expect(MESSAGES.pt.platform.loopBack).toMatch(/Criar/);
    for (const lang of LANGS) {
      const { platform } = MESSAGES[lang];
      expect(platform.pillars).toHaveLength(3);
      expect(JSON.stringify(platform)).toMatch(/ClickHouse/);
      expect(JSON.stringify(platform)).toMatch(/Copilot/);
      // No invented numbers: the only digits allowed are in product names.
      expect(JSON.stringify(platform).replace(/Next\.js/g, '')).not.toMatch(
        /\d/,
      );
    }
  });

  it('keeps the positioning on platforms, not on deploying agents', () => {
    expect(MESSAGES.en.hero.headline[1]).toBe('Platforms for AI agents');
    expect(MESSAGES.pt.hero.headline[1]).toBe('Plataformas para agentes de IA');
    for (const lang of LANGS) {
      const t = MESSAGES[lang];
      expect(JSON.stringify(t.hero)).not.toMatch(
        /agents in production|agentes de IA em produção/i,
      );
      // One casing for the role everywhere it appears.
      for (const text of [t.meta.title, t.meta.description, t.about.text]) {
        expect(text).toMatch(/Full Stack/);
      }
      expect(JSON.stringify(t)).not.toMatch(/full[- ]stack/);
    }
  });

  it('shows the lead role’s start date as metadata, not as a big figure', () => {
    for (const lang of LANGS) {
      const lead = MESSAGES[lang].work.projects['interactive-ai'];
      expect(lead.figure).toBeUndefined();
      expect(lead.since).toBeTruthy();
    }
    expect(MESSAGES.en.work.projects['interactive-ai'].since).toBe(
      'Since Mar 2026',
    );
    expect(MESSAGES.pt.work.projects['interactive-ai'].since).toBe(
      'Desde mar. 2026',
    );
  });

  it('never repeats an experience headline as the first words of a point', () => {
    for (const lang of LANGS) {
      for (const item of Object.values(MESSAGES[lang].experience.items)) {
        const headline = item.metrics[0];
        if (!headline) continue;
        for (const point of item.points) {
          if (point === headline) continue;
          expect(point.startsWith(headline)).toBe(false);
        }
      }
    }
  });

  it('uses lowercase months and plain "workers" in pt-BR', () => {
    const pt = MESSAGES.pt;
    for (const item of Object.values(pt.experience.items)) {
      expect(item.period).not.toMatch(
        /\b(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\b/,
      );
    }
    expect(JSON.stringify(pt)).not.toMatch(/agentes workers/);
  });

  it('is honest that the date parser reads English', () => {
    expect(MESSAGES.pt.work.projects['smart-date-input'].descriptor).toMatch(
      /inglês/,
    );
  });
});
