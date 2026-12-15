import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DevServerClient } from '../services/DevServerClient';
import { DevServerProvider, useDevServerContext } from '../ui/Toolbar/context/DevServerProvider';
import { FlagsProvider } from '../ui/Toolbar/context/api/FlagsProvider';

const project = { projectKey: 'demo', getProjects: vi.fn() };
const api = { apiReady: true, getFlags: vi.fn() };
const auth = { authenticated: true };
const contexts = { contexts: [] };

vi.mock('../ui/Toolbar/context/api', () => ({
  useProjectContext: () => project,
  useApi: () => api,
  useAuthContext: () => auth,
}));
vi.mock('../ui/Toolbar/context/api/ProjectProvider', () => ({ useProjectContext: () => project }));
vi.mock('../ui/Toolbar/context/api/ApiProvider', () => ({ useApi: () => api }));
vi.mock('../ui/Toolbar/context/api/AuthProvider', () => ({ useAuthContext: () => auth }));
vi.mock('../ui/Toolbar/context/api/ContextsProvider', () => ({ useContextsContext: () => contexts }));

const config = { devServerUrl: 'http://localhost:8765', pollIntervalInMs: 5000 };
const metadata = (name: string) => ({ items: [{ key: 'checkout-v2', name }] });
const localData = {
  flagsState: { 'checkout-v2': { value: true, version: 1 } },
  sourceEnvironmentKey: 'test',
  _lastSyncedFromSource: 100,
};

function Providers({ children }: React.PropsWithChildren) {
  return (
    <FlagsProvider>
      <DevServerProvider config={config}>{children}</DevServerProvider>
    </FlagsProvider>
  );
}

async function advance(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function renderFlags() {
  const { result, rerender } = renderHook(useDevServerContext, { wrapper: Providers });
  await advance();
  return {
    flag: () => result.current.state.flags['checkout-v2'],
    rerender,
    result,
  };
}

describe('dev-server flag metadata', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    project.projectKey = 'demo';
    auth.authenticated = true;
    api.apiReady = true;
    api.getFlags.mockReset().mockResolvedValue(metadata('Express checkout'));
    vi.spyOn(DevServerClient.prototype, 'getProjectData').mockResolvedValue(localData);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each(['API', 'authentication'])(
    'uses the shared response when %s becomes ready after local data',
    async (dependency) => {
      api.apiReady = dependency !== 'API';
      auth.authenticated = dependency !== 'authentication';
      const { flag, rerender } = await renderFlags();
      expect(flag()?.name).toBe('Checkout V2');

      api.apiReady = true;
      auth.authenticated = true;
      rerender();
      await advance();

      expect(flag()?.name).toBe('Express checkout');
      expect(api.getFlags).toHaveBeenCalledTimes(1);
    },
  );

  it('uses metadata that arrives before the first local snapshot', async () => {
    const local = Promise.withResolvers<typeof localData>();
    vi.mocked(DevServerClient.prototype.getProjectData).mockReturnValue(local.promise);
    const { flag } = await renderFlags();
    expect(flag()).toBeUndefined();
    await act(async () => {
      local.resolve(localData);
    });

    expect(flag()?.name).toBe('Express checkout');
    expect(api.getFlags).toHaveBeenCalledTimes(1);
  });

  it('does not apply metadata from the previous project to a matching flag key', async () => {
    const { flag, rerender } = await renderFlags();
    expect(flag()?.name).toBe('Express checkout');

    const next = Promise.withResolvers<ReturnType<typeof metadata>>();
    api.getFlags.mockReturnValueOnce(next.promise);
    project.projectKey = 'other';
    rerender();
    await advance();
    expect(flag()?.name).toBe('Checkout V2');

    await act(async () => {
      next.resolve(metadata('Other checkout'));
    });
    expect(flag()?.name).toBe('Other checkout');
    expect(api.getFlags.mock.calls).toEqual([['demo'], ['other']]);
  });

  it('loads metadata once and refreshes it only when the source changes', async () => {
    const { flag } = await renderFlags();
    expect(flag()?.name).toBe('Express checkout');
    const getProjectData = vi.mocked(DevServerClient.prototype.getProjectData);
    getProjectData.mockClear();
    await advance(2 * config.pollIntervalInMs);
    expect(getProjectData).toHaveBeenCalledTimes(2);
    expect(api.getFlags).toHaveBeenCalledTimes(1);

    getProjectData.mockResolvedValue({ ...localData, _lastSyncedFromSource: 101 });
    api.getFlags.mockResolvedValue(metadata('Updated checkout'));
    await advance(config.pollIntervalInMs);
    expect(flag()?.name).toBe('Updated checkout');
    expect(api.getFlags).toHaveBeenCalledTimes(2);
  });

  it('keeps local flags usable and allows a manual retry after a failed initial load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    api.getFlags.mockRejectedValueOnce(new Error('Network unavailable'));
    const { flag, result } = await renderFlags();
    expect(flag()?.name).toBe('Checkout V2');
    expect(result.current.state.connectionStatus).toBe('connected');

    await act(() => result.current.refresh());
    expect(flag()?.name).toBe('Express checkout');
    expect(api.getFlags).toHaveBeenCalledTimes(2);
  });

  it('keeps a manual refresh when the initial metadata response arrives later', async () => {
    const initial = Promise.withResolvers<ReturnType<typeof metadata>>();
    api.getFlags.mockReturnValueOnce(initial.promise);
    const { flag, result } = await renderFlags();
    expect(flag()?.name).toBe('Checkout V2');
    await act(() => result.current.refresh());
    expect(flag()?.name).toBe('Express checkout');

    await act(async () => {
      initial.resolve(metadata('Old name'));
    });
    expect(flag()?.name).toBe('Express checkout');
    expect(api.getFlags).toHaveBeenCalledTimes(2);
  });

  it('keeps local overrides made while metadata is loading', async () => {
    const initial = Promise.withResolvers<ReturnType<typeof metadata>>();
    api.getFlags.mockReturnValueOnce(initial.promise);
    const { flag, result } = await renderFlags();
    vi.spyOn(DevServerClient.prototype, 'setOverride').mockResolvedValue({ override: true, value: false });
    vi.mocked(DevServerClient.prototype.getProjectData).mockResolvedValue({
      ...localData,
      overrides: { 'checkout-v2': { value: false, version: 2 } },
    });
    await act(() => result.current.setOverride('checkout-v2', false));
    expect(flag()?.isOverridden).toBe(true);

    await act(async () => {
      initial.resolve(metadata('Express checkout'));
    });
    expect(flag()).toMatchObject({ name: 'Express checkout', currentValue: false, isOverridden: true });
    expect(api.getFlags).toHaveBeenCalledTimes(1);
  });
});
