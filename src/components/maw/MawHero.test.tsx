/**
 * MawHero in jsdom: there is no WebGL2 here, so the hero must end in its
 * static state (text visible, poster only, no runtime scripts injected).
 * No environment variables needed.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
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
    ).toEqual(['#top', 'mailto:gabrielgustavoandrade@gmail.com', '#work']);
    expect(container.querySelector('.maw-cue')).toHaveTextContent('Work');
  });

  it('shows the stack right under the role, with no tagline', () => {
    const { container } = renderHero();
    expect(container.querySelector('.maw-role-1')).toHaveTextContent(
      'Senior Full Stack Engineer',
    );
    expect(container.querySelector('.maw-role-2')).toHaveTextContent(
      'React, TypeScript, Next.js, Python',
    );
    expect(container.querySelectorAll('.maw-role')).toHaveLength(2);
    expect(container.textContent).not.toMatch(/not just|domain experts/i);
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

  it('pauses the motion of the whole page, and says what the button does', () => {
    renderHero();
    const button = screen.getByRole('button', { name: 'Pause motion' });
    // the label changes, so there is no pressed state on top of it
    expect(button).not.toHaveAttribute('aria-pressed');
    fireEvent.click(button);
    expect(button).toHaveAccessibleName('Resume motion');
    expect(document.documentElement.dataset.motion).toBe('paused');
    fireEvent.click(button);
    expect(document.documentElement.dataset.motion).toBe('on');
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
      screen.getByText('React, TypeScript, Next.js, Python'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Português' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
