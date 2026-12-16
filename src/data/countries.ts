const COUNTRY_NAMES: Record<string, { uk: string; en: string }> = {
  UA: { uk: 'Україна', en: 'Ukraine' },
  PL: { uk: 'Польща', en: 'Poland' },
  DE: { uk: 'Німеччина', en: 'Germany' },
  GB: { uk: 'Велика Британія', en: 'United Kingdom' },
  US: { uk: 'США', en: 'United States' },
  CZ: { uk: 'Чехія', en: 'Czechia' },
  SK: { uk: 'Словаччина', en: 'Slovakia' },
  RO: { uk: 'Румунія', en: 'Romania' },
  MD: { uk: 'Молдова', en: 'Moldova' },
  FR: { uk: 'Франція', en: 'France' },
  IT: { uk: 'Італія', en: 'Italy' },
  ES: { uk: 'Іспанія', en: 'Spain' },
  CA: { uk: 'Канада', en: 'Canada' },
};

/** "UA" -> "Україна"; an unknown code is shown as it is. */
export function countryName(code: string, lang: 'uk' | 'en') {
  const upper = code.toUpperCase();
  return COUNTRY_NAMES[upper]?.[lang] ?? upper;
}

export const COUNTRY_CODES = Object.keys(COUNTRY_NAMES);

/** The flag of a country as an emoji, built from its two-letter code. */
export const flagOf = (code: string) => String.fromCodePoint(...[...code.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
