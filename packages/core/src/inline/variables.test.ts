import { describe, expect, it } from 'vitest';

import { delimited, interpolate, placeholders, variablesIn } from './variables';

describe('interpolate', () => {
  it('fills known variables and leaves the rest', () => {
    expect(interpolate('{a} and { b } and {c}', { a: 1, b: 'two' })).toBe(
      '1 and two and {c}',
    );
  });

  it('ignores inherited properties', () => {
    expect(interpolate('Hi {constructor}', {})).toBe('Hi {constructor}');
  });

  it('works without data', () => {
    expect(interpolate('Hi {name}', undefined)).toBe('Hi {name}');
  });
});

describe('delimited', () => {
  it('handles other delimiters, including regex characters', () => {
    const { interpolate: fill, variablesIn: find } = delimited('$(', ')');
    expect(fill('Hi $(name)', { name: 'Ada' })).toBe('Hi Ada');
    expect(find('$(a) {b} $( c )')).toEqual(new Set(['a', 'c']));
  });
});

it('finds variables and builds placeholders', () => {
  expect(variablesIn('{a} {b} {a}')).toEqual(new Set(['a', 'b']));
  expect(placeholders({ count: 2 })).toEqual({ count: '{count}' });
  expect(placeholders(undefined)).toEqual({});
});
