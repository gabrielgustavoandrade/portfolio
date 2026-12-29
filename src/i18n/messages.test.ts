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
        t.about,
        t.platform,
        t.harness,
        t.work,
        t.experience,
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
      expect(Object.keys(t.nav).sort()).toEqual(['email', 'label', 'work']);
      expect(t.footer).not.toHaveProperty('sections');
      expect(t.footer).not.toHaveProperty('contact');
      expect(t.footer).not.toHaveProperty('email');
    }
  });

  it('describes what I do in five areas, with no numbers to defend', () => {
    expect(MESSAGES.en.platform.stages.map((stage) => stage.name)).toEqual([
      'Front end',
      'Back end',
      'AI agents',
      'Performance',
      'Delivery',
    ]);
    for (const lang of LANGS) {
      const { platform } = MESSAGES[lang];
      expect(platform.stages).toHaveLength(5);
      expect(JSON.stringify(platform)).not.toMatch(/\d|InteractiveAI/);
    }
  });

  it('introduces the person first: origin, move, life off work', () => {
    expect(MESSAGES.en.about.text).toMatch(/Goiânia, Brazil/);
    expect(MESSAGES.en.about.text).toMatch(/In 2025 I moved to Madrid/);
    expect(MESSAGES.pt.about.text).toMatch(/me mudei para Madri/);
    expect(MESSAGES.en.about.text).toMatch(/Europe and the United States/);
    expect(MESSAGES.pt.about.text).toMatch(/Europa e dos Estados Unidos/);
    // Short enough to be read: the whole of About stays under 120 words.
    for (const lang of LANGS) {
      const { text, more } = MESSAGES[lang].about;
      expect(`${text} ${more.join(' ')}`.split(/\s+/).length).toBeLessThan(120);
      // Titles are marked in pairs.
      for (const p of more) expect(p.split('_').length % 2).toBe(1);
    }
  });

  it('has a plain hero (role + stack, no tagline) and no "not just" copy', () => {
    expect('thesis' in MESSAGES.en.hero).toBe(false);
    expect('thesis' in MESSAGES.pt.hero).toBe(false);
    for (const lang of LANGS) {
      expect(JSON.stringify(MESSAGES[lang])).not.toMatch(
        /not just|não só engenheiros|nao so engenheiros/i,
      );
    }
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
        expect(item.takeaway).not.toMatch(/25%|50–60|500K|500 mil/);
        // A takeaway never retells the Work row word for word.
        expect(stage).not.toContain(item.takeaway);
      }
    }
    expect(MESSAGES.en.experience.items.Pacto.scope).toBe(
      '1,000+ daily users\u00a0· USD 1M+/day in payments',
    );
    expect(MESSAGES.en.experience.items.Pacto.takeaway).toMatch(/35%/);
  });

  it('describes Holdout without overclaiming', () => {
    const en = JSON.stringify(MESSAGES.en.harness);
    const pt = JSON.stringify(MESSAGES.pt.harness);
    expect(en).toMatch(/hidden evals/);
    expect(pt).toMatch(/avaliações ocultas/);
    expect(en).not.toMatch(/must fail|must pass/);
    expect(pt).not.toMatch(/deve falhar|deve passar/);
  });

  it('reads as natural pt-BR, with little English jargon', () => {
    const pt = JSON.stringify(MESSAGES.pt);
    for (const phrase of [
      'por um barramento',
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
    expect(MESSAGES.pt.harness.dateInput).toMatch(/inglês/);
  });
});
