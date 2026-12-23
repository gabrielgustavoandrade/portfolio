import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import { ThreeBodyTrigger } from './ThreeBodyTrigger';

describe('ThreeBodyTrigger', () => {
  it('opens the simulation dialog, switches modes and returns focus on close', async () => {
    render(<ThreeBodyTrigger />);
    const trigger = screen.getByRole('button', {
      name: 'Open a three-body gravity simulation',
    });
    expect(trigger).toHaveAttribute('data-easter', 'three-body');

    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('data-mode', 'figure8');
    expect(dialog).toHaveTextContent('no general closed-form solution');
    expect(dialog.textContent ?? '').not.toMatch(/no solution/i);

    const lagrange = screen.getByRole('button', { name: 'Lagrange' });
    const figure8 = screen.getByRole('button', { name: 'Figure-8' });
    expect(figure8).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(lagrange);
    expect(lagrange).toHaveAttribute('aria-pressed', 'true');
    expect(figure8).toHaveAttribute('aria-pressed', 'false');
    expect(dialog).toHaveAttribute('data-mode', 'lagrange');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('closes on Escape', async () => {
    render(<ThreeBodyTrigger />);
    fireEvent.click(screen.getByRole('button', { name: /three-body/i }));
    await screen.findByRole('dialog');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('speaks pt-BR on the Portuguese route', async () => {
    render(
      <MemoryRouter initialEntries={['/pt-BR/']}>
        <I18nProvider>
          <ThreeBodyTrigger />
        </I18nProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: /três corpos/i }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('sem solução geral em forma fechada');
  });
});
