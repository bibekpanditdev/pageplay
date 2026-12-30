const MIN_GAP = 300;

/** Calls `rescan` when the page scrolls, resizes or changes, at most once every 300 ms. */
export function watchPage(host: Element, rescan: () => void, signal: AbortSignal): void {
  let last = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const request = () => {
    timer ??= setTimeout(
      () => {
        timer = undefined;
        last = performance.now();
        rescan();
      },
      Math.max(0, MIN_GAP - (performance.now() - last)),
    );
  };

  // `style` is left out on purpose: progress bars and tickers change it many times per second.
  const observer = new MutationObserver((records) => {
    if (records.some((r) => r.target !== host)) request();
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'hidden', 'open'],
  });

  addEventListener('scroll', request, { signal, capture: true, passive: true });
  addEventListener('resize', request, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    clearTimeout(timer);
  });
}
