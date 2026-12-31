import { describe, expect, it } from 'vitest';
import { formatRwandaPhone, parseRwandaPhone } from '../rwandaPhone';

describe('Rwandan phone input', () => {
  it('accepts a number with or without the leading zero', () => {
    for (const typed of ['078 123 4567', '0781234567', '781 234 567', '781234567', '+250 781 234 567', '+2500781234567']) {
      expect(parseRwandaPhone(typed), typed).toBe('781234567');
    }
  });

  it('rejects incomplete numbers and unknown networks', () => {
    for (const typed of ['', '078', '78123456', '078123456', '0711234567', '812345678']) {
      expect(parseRwandaPhone(typed), typed).toBeNull();
    }
  });

  it('groups digits and stops at the right length', () => {
    expect(formatRwandaPhone('07812345678')).toBe('078 123 4567');
    expect(formatRwandaPhone('7812345678')).toBe('781 234 567');
    expect(formatRwandaPhone('+250781234567')).toBe('781 234 567');
    expect(formatRwandaPhone('0781')).toBe('078 1');
  });
});
