import { describe, it, expect } from 'vitest';
import {
  countLifecycleEligibleFlags,
  filterIndicesByLifecycle,
  passesFlagLifecycleFilter,
} from '../ui/Toolbar/components/new/FeatureFlags/flagLifecycleFilter';

describe('passesFlagLifecycleFilter', () => {
  const live = { deprecated: false };
  const deprecated = { deprecated: true };

  it('excludes deprecated flags by default', () => {
    expect(passesFlagLifecycleFilter(live, false)).toBe(true);
    expect(passesFlagLifecycleFilter(deprecated, false)).toBe(false);
  });

  it('includes deprecated when includeDeprecated is true', () => {
    expect(passesFlagLifecycleFilter(live, true)).toBe(true);
    expect(passesFlagLifecycleFilter(deprecated, true)).toBe(true);
  });

  it('does not hide flags when deprecated is a loose non-boolean (only true excludes)', () => {
    expect(passesFlagLifecycleFilter({ deprecated: 1 as unknown as boolean }, false)).toBe(true);
    expect(passesFlagLifecycleFilter({ deprecated: 'true' as unknown as boolean }, false)).toBe(true);
  });
});

describe('countLifecycleEligibleFlags', () => {
  const flags = [{ deprecated: false }, { deprecated: true }, { deprecated: false }];

  it('counts only live flags by default', () => {
    expect(countLifecycleEligibleFlags(flags, false)).toBe(2);
  });

  it('counts all flags when includeDeprecated is true', () => {
    expect(countLifecycleEligibleFlags(flags, true)).toBe(3);
  });

  it('returns 0 for an empty array', () => {
    expect(countLifecycleEligibleFlags([], false)).toBe(0);
  });
});

describe('filterIndicesByLifecycle', () => {
  const flags = [{ deprecated: false }, { deprecated: true }, { deprecated: false }];

  it('drops indices for deprecated flags by default', () => {
    expect(filterIndicesByLifecycle([0, 1, 2], flags, false)).toEqual([0, 2]);
  });

  it('preserves all indices when includeDeprecated is true', () => {
    expect(filterIndicesByLifecycle([0, 1, 2], flags, true)).toEqual([0, 1, 2]);
  });

  it('returns empty array when given empty indices', () => {
    expect(filterIndicesByLifecycle([], flags, false)).toEqual([]);
  });

  it('skips out-of-bounds indices', () => {
    expect(filterIndicesByLifecycle([0, 5, 99], flags, true)).toEqual([0]);
  });

  it('filters a subset of indices', () => {
    expect(filterIndicesByLifecycle([1, 2], flags, false)).toEqual([2]);
  });
});
