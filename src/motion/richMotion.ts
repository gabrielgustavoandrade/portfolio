/**
 * Desktop-only motion layer. Reached only through `import()` from
 * useRichMotion, so phones, touch devices and reduced-motion visitors never
 * download GSAP. Only transform, opacity and clip-path are animated.
 *
 * Content is visible in CSS by default. Entrances are one-shot tweens that
 * are created only for elements still below the fold, so nothing that is on
 * screen ever gets hidden, and everything is visible again if this chunk
 * fails to load or is reverted (language switch, resize past the query).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RICH_QUERY } from './query';

gsap.registerPlugin(ScrollTrigger);

const EXPO = 'expo.out';

const all = <T extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
) => Array.from(root.querySelectorAll<T>(selector));

export function initRichMotion(root: HTMLElement) {
  const mm = gsap.matchMedia();

  mm.add(
    RICH_QUERY,
    () => {
      // One read pass, then writes.
      const vh = window.innerHeight;
      const below = (el: Element) => el.getBoundingClientRect().top > vh * 0.9;

      const heads = all(root, '.section__head').filter(below);
      const cards = all(root, '.work-card').filter(below);
      const splits = all(root, '.section__split').filter(below);
      const rows = all(root, '.experience__item').filter(below);
      const contactBody = all(root, '.contact__body').filter(below);

      // Section heads: hairline draws, the big line rises out of its mask.
      for (const head of heads) {
        const rule = head.querySelector('.section__rule');
        const lines = all(head, '.mask__inner');
        const side = head.querySelector('.section__label--side');
        const tl = gsap.timeline({
          defaults: { ease: EXPO },
          scrollTrigger: { trigger: head, start: 'top 82%', once: true },
        });
        if (rule) {
          tl.fromTo(
            rule,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.9, clearProps: 'transform' },
            0,
          );
        }
        if (lines.length) {
          tl.fromTo(
            lines,
            { yPercent: 110 },
            {
              yPercent: 0,
              duration: 1,
              stagger: 0.08,
              clearProps: 'transform',
            },
            '<0.05',
          );
        }
        if (side) {
          tl.fromTo(
            side,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.5, clearProps: 'opacity,visibility' },
            '<0.2',
          );
        }
      }

      // Work cards: rise in batches, the frame wipes open, the image settles.
      if (cards.length) {
        const frames = cards.flatMap((card) => all(card, '.work-card__frame'));
        const images = cards.flatMap((card) =>
          all(card, '.work-card__shot img'),
        );
        gsap.set(cards, { autoAlpha: 0, y: 40 });
        gsap.set(frames, { clipPath: 'inset(0% 0% 100% 0%)' });
        gsap.set(images, { scale: 1.12 });
        ScrollTrigger.batch(cards, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) => {
            const batchFrames = batch.flatMap((card) =>
              all(card as HTMLElement, '.work-card__frame'),
            );
            const batchImages = batch.flatMap((card) =>
              all(card as HTMLElement, '.work-card__shot img'),
            );
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.9,
              ease: EXPO,
              stagger: 0.09,
              clearProps: 'opacity,visibility,transform',
            });
            gsap.to(batchFrames, {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 1.1,
              ease: EXPO,
              stagger: 0.09,
              clearProps: 'clipPath',
            });
            // clearProps is required here: the CSS hover scale takes over.
            gsap.to(batchImages, {
              scale: 1,
              duration: 1.4,
              ease: EXPO,
              stagger: 0.09,
              clearProps: 'transform',
            });
          },
        });
      }

      // Harness, Open source, Fourier: copy then figure.
      for (const split of splits) {
        const copy = [
          ...all(split, '.section__intro .section__copy > *'),
          ...all(split, '.section__intro > :not(.section__copy)'),
        ];
        const figure = split.querySelector('.section__figure');
        const tl = gsap.timeline({
          defaults: { ease: EXPO },
          scrollTrigger: { trigger: split, start: 'top 80%', once: true },
        });
        if (copy.length) {
          tl.from(
            copy,
            {
              y: 28,
              autoAlpha: 0,
              duration: 0.8,
              stagger: 0.07,
              clearProps: 'all',
            },
            0,
          );
        }
        if (figure) {
          tl.from(
            figure,
            { y: 40, autoAlpha: 0, duration: 1, clearProps: 'all' },
            0,
          );
        }
      }

      // Experience rows: rule draws (via --rule), company rises, rest follows.
      for (const row of rows) {
        const company = row.querySelector('.experience__company .mask__inner');
        const rest = all(
          row,
          '.experience__engagement, .experience__clients, .experience__points',
        );
        const tl = gsap.timeline({
          defaults: { ease: EXPO },
          scrollTrigger: { trigger: row, start: 'top 85%', once: true },
        });
        tl.fromTo(
          row,
          { '--rule': 0 },
          { '--rule': 1, duration: 0.9, clearProps: '--rule' },
          0,
        );
        if (company) {
          tl.fromTo(
            company,
            { yPercent: 110 },
            { yPercent: 0, duration: 1, clearProps: 'transform' },
            0.05,
          );
        }
        if (rest.length) {
          tl.from(
            rest,
            {
              y: 20,
              autoAlpha: 0,
              duration: 0.8,
              stagger: 0.06,
              clearProps: 'opacity,visibility,transform',
            },
            0.1,
          );
        }
      }

      // Contact: lede, email masks, link rows.
      for (const body of contactBody) {
        const lede = body.querySelector('.section__lede');
        const email = all(body, '.contact__email .mask__inner');
        const links = all(body, '.contact__links li');
        const tl = gsap.timeline({
          defaults: { ease: EXPO },
          scrollTrigger: { trigger: body, start: 'top 80%', once: true },
        });
        if (lede) {
          tl.from(
            lede,
            { autoAlpha: 0, duration: 0.8, clearProps: 'opacity,visibility' },
            0,
          );
        }
        if (email.length) {
          tl.fromTo(
            email,
            { yPercent: 105 },
            {
              yPercent: 0,
              duration: 1.1,
              stagger: 0.1,
              clearProps: 'transform',
            },
            0.05,
          );
        }
        if (links.length) {
          tl.from(
            links,
            {
              y: 16,
              autoAlpha: 0,
              duration: 0.8,
              stagger: 0.06,
              clearProps: 'opacity,visibility,transform',
            },
            0.2,
          );
        }
      }
    },
    root,
  );

  // Fonts change line boxes; re-measure once they are in.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return () => mm.revert();
}
