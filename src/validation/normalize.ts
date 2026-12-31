export interface NormalizedInput {
  /** Original input, exactly as received. */
  raw: string;
  /** Trimmed and uppercased. Internal characters, including spaces and hyphens, are preserved. */
  normalized: string;
}

/**
 * Cleans user input without deciding whether it is valid.
 * Only surrounding whitespace is trimmed and letters are uppercased;
 * internal separators are kept so validation can report them.
 */
export function normalizeInput(raw: string): NormalizedInput {
  return {
    raw,
    normalized: raw.trim().toUpperCase(),
  };
}

/**
 * Returns characters that do not match the allowed-character pattern,
 * in order of appearance, without duplicates.
 *
 * The pattern should match a single character and must not use the `g` flag.
 */
export function findUnsupportedCharacters(value: string, allowedCharacter: RegExp): string[] {
  const unsupported: string[] = [];

  for (const character of value) {
    if (!allowedCharacter.test(character) && !unsupported.includes(character)) {
      unsupported.push(character);
    }
  }

  return unsupported;
}
