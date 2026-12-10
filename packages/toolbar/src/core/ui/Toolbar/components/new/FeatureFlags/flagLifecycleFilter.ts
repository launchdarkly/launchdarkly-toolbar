import type { NormalizedFlag } from './types';

/**
 * Returns whether a flag should appear given the lifecycle preference.
 * Default (includeDeprecated false): deprecated flags are hidden.
 */
export function passesFlagLifecycleFilter(
  flag: Pick<NormalizedFlag, 'deprecated'>,
  includeDeprecated: boolean,
): boolean {
  // Only an explicit boolean `true` hides a flag. Loose truthy values (e.g. some API
  // payloads or corrupted local state) must not hide flags; SDK-only rows default to false.
  return includeDeprecated || flag.deprecated !== true;
}

/** Counts flags that pass the current lifecycle filter (denominator for "X of Y flags"). */
export function countLifecycleEligibleFlags(
  flags: readonly Pick<NormalizedFlag, 'deprecated'>[],
  includeDeprecated: boolean,
): number {
  return flags.filter((f) => passesFlagLifecycleFilter(f, includeDeprecated)).length;
}

/** Keeps only indices whose flags pass the lifecycle filter. */
export function filterIndicesByLifecycle(
  indices: readonly number[],
  flagsByIndex: readonly Pick<NormalizedFlag, 'deprecated'>[],
  includeDeprecated: boolean,
): number[] {
  return indices.filter((index) => {
    const flag = flagsByIndex[index];
    return flag !== undefined && passesFlagLifecycleFilter(flag, includeDeprecated);
  });
}
