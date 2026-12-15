import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FlagList } from '../../ui/Toolbar/components/new/FeatureFlags/FlagList';

function makeFlags(deprecatedKey?: string) {
  return Object.fromEntries(
    ['first', 'edited', 'last'].map((key) => [
      key,
      { key, name: key, type: 'string', currentValue: key, deprecated: key === deprecatedKey },
    ]),
  );
}

let flags = makeFlags();
let mode: 'dev-server' | 'sdk';
let includeDeprecatedFlags = false;
const setOverride = vi.fn();

vi.mock('../../ui/Toolbar/context', () => ({
  useToolbarState: () => ({ mode, includeDeprecatedFlags }),
  useDevServerContext: () => ({ state: { flags }, setOverride }),
  FlagSdkOverrideProvider: ({ children }: React.PropsWithChildren) => <>{children}</>,
  useFlagSdkOverrideContext: () => ({ flags, setOverride }),
  usePlugins: () => ({ flagOverridePlugin: {} }),
  useProjectContext: () => ({ projectKey: 'test' }),
  useStarredFlags: () => ({ isStarred: () => false }),
  useAnalytics: () => ({ trackFlagOverride: vi.fn() }),
}));

vi.mock('../../ui/Toolbar/components/new/context', () => ({
  useTabSearchContext: () => ({ searchTerms: {} }),
  useSubtabFilters: () => ({ activeFilters: new Set(['all']) }),
}));

function startEditing() {
  const { rerender } = render(<FlagList />);
  const row = within(screen.getByTestId('flag-item-edited'));
  fireEvent.click(row.getByLabelText('Edit'));
  fireEvent.change(row.getByRole('textbox'), { target: { value: 'draft' } });
  return () => rerender(<FlagList />);
}

describe.each(['dev-server', 'sdk'] as const)('%s flag editor', (listMode) => {
  beforeEach(() => {
    mode = listMode;
    flags = makeFlags();
    includeDeprecatedFlags = false;
    setOverride.mockClear();
    // Give the real virtualizer a viewport in jsdom.
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(450);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the draft on the edited flag when metadata hides a preceding row', () => {
    const updateList = startEditing();
    flags = makeFlags('first');
    updateList();

    expect(screen.queryByTestId('flag-item-first')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Confirm'));
    expect(setOverride).toHaveBeenCalledWith('edited', 'draft');
  });

  it('closes the editor when metadata hides the edited flag', () => {
    const updateList = startEditing();
    flags = makeFlags('edited');
    updateList();

    expect(screen.queryByTestId('flag-item-edited')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(setOverride).not.toHaveBeenCalled();
  });

  it('keeps the draft on the edited flag when including deprecated flags inserts a preceding row', () => {
    flags = makeFlags('first');
    const updateList = startEditing();
    includeDeprecatedFlags = true;
    updateList();

    expect(screen.getByTestId('flag-item-first')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Confirm'));
    expect(setOverride).toHaveBeenCalledWith('edited', 'draft');
  });
});
