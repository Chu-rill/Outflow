import { useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';

/** Every Home chart shares one frame, so switching views never moves the page. */
export const HEIGHT = 170;
export const BASE = 142;
export const PAD = 6;
/** Validated against the navy band (dataviz validator: all checks pass on #0b1f4b). */
export const HOT = '#f94f8a';
export const BAR = '#7398ef';
export const INK_2 = '#cfdaf8';
export const GHOST = '#8fa8e6';
export const RULE = '#ffffff40';

/**
 * Tracks the chart's rendered width. `ref` is a callback ref, so it follows the element as it mounts, unmounts or is
 * replaced (an empty month renders no chart at all), and `node` is the element for reading its position.
 */
export function useWidth<T extends Element>() {
  const [node, setNode] = useState<T | null>(null);
  const [width, setWidth] = useState(350);
  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  const ref = useCallback((el: T | null) => setNode(el), []);
  return { ref, node, width };
}

/** The hovered or keyboard-selected position: pointer to hover, arrow keys when focused. */
export function useActive(count: number) {
  const [active, setActive] = useState<number | null>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    if (!count) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const step = e.key === 'ArrowRight' ? 1 : -1;
      setActive((a) => Math.min(count - 1, Math.max(0, (a ?? (step > 0 ? -1 : count)) + step)));
    } else if (e.key === 'Escape') setActive(null);
  };
  return { active, setActive, onKeyDown, onBlur: () => setActive(null) };
}

/** One readout above the plot: the value leads, the label follows. */
export function Tooltip({ x, width, children }: { x: number; width: number; children: ReactNode }) {
  const w = 170;
  const left = Math.min(Math.max(0, x - w / 2), Math.max(0, width - w));
  return <div className="viz-tip" style={{ left, width: w }} aria-hidden="true">{children}</div>;
}

/** The same figures as a table, for screen readers. */
export function DataTable({ caption, head, rows }: { caption: string; head: [string, string]; rows: [string, string][] }) {
  return (
    // The wrapper is what shrinks to 1px: a table sizes to its content and ignores the width and height.
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead><tr><th scope="col">{head[0]}</th><th scope="col">{head[1]}</th></tr></thead>
        <tbody>{rows.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** A bar with a 4px rounded data end and a square foot on the baseline. */
export function barPath(x: number, w: number, top: number, base = BASE) {
  const h = base - top;
  if (h <= 0.5) return '';
  const r = Math.min(4, w / 2, h);
  return `M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + w - r}Q${x + w} ${top} ${x + w} ${top + r}V${base}Z`;
}
