/**
 * MawHero in jsdom: there is no WebGL2 here, so the hero must end in its
 * static state (text visible, poster only, no runtime scripts injected).
 * No environment variables needed.
 */
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import { MawHero } from './MawHero';

const renderHero = (path = '/') =>
  render(
    <MemoryRouter
      initialEntries={[path]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <I18nProvider>
        <MawHero reducedMotion={false} />
      </I18nProvider>
    </MemoryRouter>,
  );

describe('MawHero', () => {
  it('renders the name as the page heading', () => {
    renderHero();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Gabriel Andrade' }),
    ).toBeInTheDocument();
  });

  it('keeps only the GA home link in the nav, and the Work cue below', () => {
    const { container } = renderHero();
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['#top']);
    expect(within(nav).getByRole('link')).toHaveAccessibleName(
      'Gabriel Andrade',
    );
    expect(
      Array.from(container.querySelectorAll('a')).map((a) =>
        a.getAttribute('href'),
      ),
    ).toEqual(['#top', '#work']);
    expect(container.querySelector('.maw-cue')).toHaveTextContent('Work');
  });

  it('states the thesis under the role, in two masked lines', () => {
    const { container } = renderHero();
    const thesis = container.querySelector('.maw-role-2');
    expect(thesis).toHaveTextContent(
      'Platforms where domain experts, not just engineers, build and run AI agents',
    );
    expect(thesis?.querySelectorAll('.maw-mask')).toHaveLength(2);
    expect(container).toHaveTextContent('React, TypeScript, Next.js, Python');
  });

  it('has a language group with EN and PT buttons', () => {
    renderHero();
    const group = screen.getByRole('group', { name: 'Language' });
    const en = within(group).getByRole('button', { name: 'English' });
    const pt = within(group).getByRole('button', { name: 'Português' });
    expect(en).toHaveAttribute('aria-pressed', 'true');
    expect(pt).toHaveAttribute('aria-pressed', 'false');
    expect(en).toHaveTextContent('EN');
    expect(pt).toHaveTextContent('PT');
  });

  it('has a pause button', () => {
    renderHero();
    expect(
      screen.getByRole('button', { name: 'Pause motion' }),
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('ends in the static state without WebGL2', () => {
    const { container } = renderHero();
    const root = container.querySelector('header#top.maw');
    expect(root).not.toBeNull();
    expect(root).not.toHaveAttribute('data-intro');
    expect(root).toHaveAttribute('data-webgl', 'false');
    expect(container.querySelectorAll('.maw-ch')).toHaveLength(14);
    expect(document.querySelector('script[data-maw-src]')).toBeNull();
    expect(document.querySelector('script[src*="/maw/"]')).toBeNull();
  });

  it('renders the Portuguese hero on the pt-BR route', () => {
    renderHero('/pt-BR/');
    expect(
      screen.getByText('Engenheiro Full Stack Sênior'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Principal' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Plataformas onde especialistas do negócio,'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Português' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
