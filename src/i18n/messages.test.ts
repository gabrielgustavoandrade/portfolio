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
        'Em casa',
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
  });

  it('keeps no in-page section menu (one linear scroll)', () => {
    for (const lang of LANGS) {
      const t = MESSAGES[lang];
      expect(Object.keys(t.nav).sort()).toEqual(['label', 'work']);
      expect(t.footer).not.toHaveProperty('sections');
      expect(t.footer).not.toHaveProperty('contact');
      expect(t.footer).not.toHaveProperty('email');
    }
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

  it('leads with the thesis: platforms where domain experts build agents', () => {
    expect(MESSAGES.en.hero.thesis.join(' ')).toBe(
      'Platforms where domain experts, not just engineers, build and run AI agents',
    );
    expect(MESSAGES.pt.hero.thesis.join(' ')).toBe(
      'Plataformas onde especialistas do negócio, não só engenheiros, criam agentes de IA',
    );
    expect(MESSAGES.en.hero.stack).toBe('React, TypeScript, Next.js, Python');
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

  it('gives each role scope, dates and one takeaway, nothing repeated', () => {
    for (const lang of LANGS) {
      const { work, experience } = MESSAGES[lang];
      const items = Object.values(experience.items);
      expect(items).toHaveLength(4);
      const stage = JSON.stringify(work.projects);
      for (const item of items) {
        expect(item).not.toHaveProperty('points');
        expect(item).not.toHaveProperty('engagement');
        expect(item.takeaway).toBeTruthy();
        expect(item.period).not.toMatch(/Contract|Contrato/);
        // The big Work figures are told once, in Work.
        expect(item.takeaway).not.toMatch(/50–60|500K|500 mil/);
        // A takeaway never retells the Work row word for word.
        expect(stage).not.toContain(item.takeaway);
      }
    }
    expect(MESSAGES.en.experience.items.Pacto.scope).toBe(
      '1,000+ daily users\u00a0· USD 1M+/day in payments',
    );
    expect(MESSAGES.en.experience.items.Pacto.takeaway).toMatch(/35%/);
  });

  it('states the Holdout eval claim exactly', () => {
    const en = JSON.stringify([
      MESSAGES.en.work.side.items.holdout,
      MESSAGES.en.harness,
    ]);
    const pt = JSON.stringify([
      MESSAGES.pt.work.side.items.holdout,
      MESSAGES.pt.harness,
    ]);
    expect(MESSAGES.en.work.side.items.holdout.summary).toMatch(
      /naive fix fails \(3\/8 checks\) and a correct one passes \(8\/8\)/,
    );
    expect(MESSAGES.pt.work.side.items.holdout.summary).toMatch(
      /ingênua falha \(3\/8 verificações\) e a correta passa \(8\/8\)/,
    );
    expect(MESSAGES.en.harness.personal).toBe('Personal project');
    expect(MESSAGES.pt.harness.personal).toBe('Projeto pessoal');
    expect(en).not.toMatch(/must fail|must pass/);
    expect(pt).not.toMatch(/deve falhar|deve passar/);
  });

  it('reads as natural pt-BR, with little English jargon', () => {
    const pt = JSON.stringify(MESSAGES.pt);
    for (const phrase of [
      'especialistas do negócio',
      'modulares',
      'escopo restrito',
      'por um barramento',
      'produtos de consumo',
      'Criei o agente Copilot, já em produção',
      '500 mil+',
      'mar. 2026',
    ]) {
      expect(pt).toContain(phrase);
    }
    expect(pt).not.toMatch(/componíveis|Contrato|\bchecks\b|\bpeers\b/);
    expect(pt).not.toMatch(/Mar 2026|500K/);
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
    expect(MESSAGES.pt.work.side.items['smart-date-input'].summary).toMatch(
      /inglês/,
    );
  });
});
