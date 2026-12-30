const ACCENT_GROUPS: Record<string, string> = {
  a: '[aáàäâ]',
  e: '[eéèëê]',
  i: '[iíìïî]',
  o: '[oóòöô]',
  u: '[uúùüû]',
  n: '[nñ]',
};

export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const buildAccentInsensitiveRegex = (value: string): RegExp => {
  const stripped = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let pattern = '';

  for (const char of stripped) {
    pattern += ACCENT_GROUPS[char.toLowerCase()] ?? escapeRegex(char);
  }

  return new RegExp(pattern, 'i');
};