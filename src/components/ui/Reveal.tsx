/**
 * Marks content to fade in and slide up when it scrolls into view.
 * This is a plain server component: there is no JavaScript per item.
 * One small <RevealObserver /> (see RevealObserver.tsx) animates every marked element.
 */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  // delay is given in seconds by existing callers; convert to "steps" of 60 ms used by the CSS.
  const step = Math.round((delay * 1000) / 60);
  return <div data-reveal className={className} style={step ? ({ "--i": step } as React.CSSProperties) : undefined}>{children}</div>;
}
