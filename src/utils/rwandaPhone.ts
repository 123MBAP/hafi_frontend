// Rwandan mobile numbers, typed as 078 123 4567 or 781 234 567 (a pasted +250 is dropped).

/** Digits of the number as typed, without +250: at most 10 with a leading 0, otherwise 9. */
const localDigits = (value: string): string => {
  const digits = value.replace(/\D/g, '').replace(/^250/, '');
  return digits.slice(0, digits.startsWith('0') ? 10 : 9);
};

/** Text to show in the input while typing. */
export const formatRwandaPhone = (value: string): string => {
  const d = localDigits(value);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ');
};

/** The 9 digits after +250 (e.g. 781234567), or null if the number is not complete and valid. */
export const parseRwandaPhone = (value: string): string | null => {
  const match = localDigits(value).match(/^0?(7[2389]\d{7})$/);
  return match ? match[1] : null;
};
