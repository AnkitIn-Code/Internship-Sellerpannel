import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDebounce } from '@/hooks/useDebounce';

describe('useDebounce', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('coalesces rapid updates until delayMs elapses', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 250),
      { initialProps: { value: '' } },
    );

    rerender({ value: 'E' });
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe('');

    rerender({ value: 'EL' });
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe('');

    rerender({ value: 'ELC' });
    act(() => vi.advanceTimersByTime(249));
    expect(result.current).toBe('');

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe('ELC');
  });

  it('emits intermediate values when typing is slower than delayMs and clears timer on unmount', () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    const { result, rerender, unmount } = renderHook(
      ({ value }) => useDebounce(value, 250),
      { initialProps: { value: '' } },
    );

    rerender({ value: 'ELC' });
    act(() => vi.advanceTimersByTime(260));
    expect(result.current).toBe('ELC');

    rerender({ value: 'ELC-00001' });
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
