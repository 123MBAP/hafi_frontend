import { useEffect, useRef } from 'react';

/**
 * Runs `callback` now and then every `intervalMs`, but only while the browser tab is visible.
 * When the tab becomes visible again it runs once immediately, so data is fresh on return.
 *
 * The latest `callback` is always used without restarting the timer, so the callback can
 * read current state freely. Pass `enabled: false` to stop polling.
 */
export function useVisiblePolling(callback: () => void | Promise<void>, intervalMs: number, enabled = true) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setInterval> | null = null;
    const run = () => {
      void callbackRef.current();
    };
    const start = () => {
      if (timer) return;
      run();
      timer = setInterval(run, intervalMs);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibilityChange = () => (document.hidden ? stop() : start());

    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [intervalMs, enabled]);
}
