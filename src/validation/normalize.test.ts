import { describe, expect, it } from 'vitest';
import { findUnsupportedCharacters, normalizeInput } from './normalize';

describe('normalizeInput', () => {
  it('trims surrounding whitespace and uppercases without removing internal separators', () => {
    expect(normalizeInput('  l17110-mh 1973-plc-019786 \t')).toEqual({
      raw: '  l17110-mh 1973-plc-019786 \t',
      normalized: 'L17110-MH 1973-PLC-019786',
    });
  });

  it('keeps the LLPIN hyphen', () => {
    expect(normalizeInput(' aab-1234 ')).toEqual({
      raw: ' aab-1234 ',
      normalized: 'AAB-1234',
    });
  });

  it('does not treat hyphens or internal whitespace as removable formatting', () => {
    expect(normalizeInput(' - - ').normalized).toBe('- -');
    expect(normalizeInput('aab 1234').normalized).toBe('AAB 1234');
  });

  it.each(['', '   ', '\t\n'])('normalizes whitespace-only input %j to an empty string', (input) => {
    expect(normalizeInput(input)).toEqual({ raw: input, normalized: '' });
  });
});

describe('findUnsupportedCharacters', () => {
  const alphanumericOnly = /^[A-Z0-9]$/;
  const alphanumericAndHyphen = /^[A-Z0-9-]$/;

  it('returns nothing when every character is allowed', () => {
    expect(findUnsupportedCharacters('AAB-1234', alphanumericAndHyphen)).toEqual([]);
  });

  it('reports a hyphen when only A-Z and 0-9 are allowed', () => {
    expect(findUnsupportedCharacters('AAB-1234', alphanumericOnly)).toEqual(['-']);
  });

  it('reports each unsupported character once, in order of appearance', () => {
    expect(findUnsupportedCharacters('A@B_12@_', alphanumericOnly)).toEqual(['@', '_']);
  });

  it('reports internal spaces even when hyphens are allowed', () => {
    expect(findUnsupportedCharacters('AAB -1234', alphanumericAndHyphen)).toEqual([' ']);
  });
});
