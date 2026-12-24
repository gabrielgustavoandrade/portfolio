import { describe, expect, it } from 'vitest';
import { LANGS, MESSAGES } from './messages';

describe('voyage logbook copy', () => {
  it('gives every stage of the trip one log line in both languages', () => {
    for (const lang of LANGS) {
      const t = MESSAGES[lang];
      const stages = [
        t.work,
        t.harness,
        t.craft,
        t.experience,
        t.about,
        t.contact,
        t.footer,
      ];
      stages.forEach(({ log, kicker }, i) => {
        // Numbered 01..07 with no gaps.
        expect(log).toMatch(new RegExp(`^(Log|Diário) 0${i + 1} · `));
        expect(log.length).toBeLessThan(120);
        // A log never opens by echoing its own kicker ("Approach. …").
        const opener = log.split(' · ')[1] ?? '';
        expect(opener.toLowerCase().startsWith(kicker.toLowerCase())).toBe(
          false,
        );
      });
    }
  });

  it('ties the three easter eggs into the story', () => {
    expect(MESSAGES.en.harness.log).toMatch(/yellow/);
    expect(MESSAGES.en.experience.log).toMatch(/three bodies/);
    expect(MESSAGES.en.footer.log).toMatch(/ember/);
    expect(MESSAGES.pt.harness.log).toMatch(/amarelo/);
    expect(MESSAGES.pt.experience.log).toMatch(/três corpos/);
    expect(MESSAGES.pt.footer.log).toMatch(/brasa/);
  });

  it('never mentions private project names or retired tooling', () => {
    const all = JSON.stringify(MESSAGES);
    expect(all).not.toMatch(/LangGraph|Langfuse|agent-lab/i);
  });

  it('has no trace of the retired Fourier section', () => {
    const all = JSON.stringify(MESSAGES);
    expect(all).not.toMatch(/fourier|capybara|capivara/i);
    expect(MESSAGES.en).not.toHaveProperty('fourier');
    expect(MESSAGES.pt).not.toHaveProperty('fourier');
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

  it('uses lowercase months and plain "workers" in pt-BR', () => {
    const pt = MESSAGES.pt;
    for (const item of Object.values(pt.experience.items)) {
      expect(item.period).not.toMatch(
        /\b(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\b/,
      );
    }
    expect(pt.work.projects['interactive-ai'].figure.label).toBe(
      'Desde mar. 2026',
    );
    expect(JSON.stringify(pt)).not.toMatch(/agentes workers/);
  });

  it('is honest that the date parser reads English', () => {
    expect(MESSAGES.pt.craft.lede).toMatch(/inglês/);
    expect(MESSAGES.pt.liveDemo.placeholder).toMatch(/inglês/);
  });
});
