import { describe, expect, it } from 'vitest';
import { LANGS, MESSAGES } from './messages';

describe('voyage logbook copy', () => {
  it('gives every stage of the trip one log line in both languages', () => {
    for (const lang of LANGS) {
      const t = MESSAGES[lang];
      const logs = [
        t.work.log,
        t.harness.log,
        t.craft.log,
        t.fourier.log,
        t.experience.log,
        t.about.log,
        t.contact.log,
        t.footer.log,
      ];
      logs.forEach((log, i) => {
        expect(log).toMatch(new RegExp(`0${i + 1} · `));
        expect(log.length).toBeLessThan(120);
      });
    }
  });

  it('ties the three easter eggs into the story', () => {
    expect(MESSAGES.en.harness.log).toMatch(/yellow/);
    expect(MESSAGES.en.fourier.log).toMatch(/three bodies/);
    expect(MESSAGES.en.footer.log).toMatch(/ember/);
    expect(MESSAGES.pt.harness.log).toMatch(/amarelo/);
    expect(MESSAGES.pt.fourier.log).toMatch(/três corpos/);
    expect(MESSAGES.pt.footer.log).toMatch(/brasa/);
  });

  it('never mentions private project names', () => {
    const all = JSON.stringify(MESSAGES);
    expect(all).not.toMatch(/LangGraph|agent-lab/i);
  });
});
