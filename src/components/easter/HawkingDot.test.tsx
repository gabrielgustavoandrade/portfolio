import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HawkingDot } from './HawkingDot';

describe('HawkingDot', () => {
  it('reveals the Hawking line only on the fifth tap', () => {
    const { container } = render(<HawkingDot />);
    const dot = screen.getByRole('button', { name: 'A distant amber point' });

    for (let i = 0; i < 4; i++) fireEvent.click(dot);
    expect(container.querySelector('[data-easter-line]')).toBeNull();

    fireEvent.click(dot);
    const line = container.querySelector('[data-easter-line="hawking"]');
    expect(line).not.toBeNull();
    expect(line).toHaveTextContent('Hawking radiation');

    fireEvent.click(dot);
    expect(container.querySelector('[data-easter-line]')).not.toBeNull();
  });
});
