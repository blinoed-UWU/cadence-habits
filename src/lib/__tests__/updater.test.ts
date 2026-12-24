import { describe, expect, it } from 'vitest';
import { isNewerVersion, parseSemver } from '../updater';

describe('updater semver logic', () => {
  it('parses tags with or without v prefix and suffixes', () => {
    expect(parseSemver('v2.1.0')).toEqual([2, 1, 0]);
    expect(parseSemver('2.10.3')).toEqual([2, 10, 3]);
    expect(parseSemver('v3.0.1-beta.1')).toEqual([3, 0, 1]);
    expect(parseSemver('latest')).toBeNull();
  });

  it('compares versions numerically rather than lexicographically', () => {
    expect(isNewerVersion('v2.10.0', '2.2.0')).toBe(true);
    expect(isNewerVersion('v2.1.0', '2.0.9')).toBe(true);
    expect(isNewerVersion('v3.0.0', '2.9.9')).toBe(true);
    expect(isNewerVersion('v2.1.0', '2.1.0')).toBe(false);
    expect(isNewerVersion('v2.0.0', '2.1.0')).toBe(false);
    expect(isNewerVersion('invalid', '2.1.0')).toBe(false);
  });
});
