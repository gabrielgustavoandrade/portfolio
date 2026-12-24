import { describe, expect, it } from 'vitest';
import { parseSeek } from './seek';

describe('parseSeek', () => {
  it('parses seek params', () => {
    expect(parseSeek('?replay=0.5', 'replay')).toBe(0.5);
    expect(parseSeek('?replay=50', 'replay')).toBe(0.5);
    expect(parseSeek('?replay=50%', 'replay')).toBe(0.5);
    expect(parseSeek('?replay=end', 'replay')).toBe(1);
    expect(parseSeek('?replay=nope', 'replay')).toBeNull();
    expect(parseSeek('?replay=-1', 'replay')).toBeNull();
    expect(parseSeek('', 'replay')).toBeNull();
  });
});
