"use client";

import { Children, Fragment, isValidElement, useLayoutEffect, useRef, useState, type ReactNode } from "react";

function blocks(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap(child =>
    isValidElement<{ children: ReactNode }>(child) && child.type === Fragment ? blocks(child.props.children) : [child]);
}

export function FitPages({ children, label }: { children: ReactNode; label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const content = blocks(children);
  const count = (pages.at(-1) ?? 0) + 1;
  const page = Math.min(index, count - 1);

  useLayoutEffect(() => {
    const area = root.current;
    const list = items.current;
    const nav = controls.current;
    if (!area || !list || !nav) return;
    function measure() {
      if (!area || !list || !nav || !area.clientHeight) return;
      const gap = Number.parseFloat(getComputedStyle(list).rowGap) || 0;
      const heights = Array.from(list.children, block => {
        let height = block.getBoundingClientRect().height;
        block.querySelectorAll("details[open]").forEach(details => {
          if (details.parentElement?.closest("details[open]")) return;
          const summary = details.querySelector("summary");
          if (summary) height -= details.getBoundingClientRect().height - summary.getBoundingClientRect().height;
        });
        return height;
      });
      const total = heights.reduce((sum, height) => sum + height, gap * Math.max(0, heights.length - 1));
      const capacity = total <= area.clientHeight + 1 ? area.clientHeight : Math.max(20, area.clientHeight - nav.offsetHeight - gap);
      let used = 0;
      let target = 0;
      const next = heights.map(height => {
        if (used && used + gap + height > capacity + 1) {
          target += 1;
          used = 0;
        }
        used += (used ? gap : 0) + height;
        return target;
      });
      setPages(previous => previous.length === next.length && previous.every((value, i) => value === next[i]) ? previous : next);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(nav);
    for (const block of list.children) observer.observe(block);
    measure();
    return () => observer.disconnect();
  }, [children]);

  return <div ref={root} className="fit-pages">
    <div ref={items} className="fit-pages-items" data-expanded={expanded} onToggle={() => {
      setExpanded(Boolean(items.current?.querySelector(".fit-block:not([inert]) details[open]")));
    }}>
      {content.map((child, i) => <div key={i} className="fit-block" inert={(pages[i] ?? 0) !== page}>{child}</div>)}
    </div>
    <div ref={controls} className="fit-pages-nav" aria-label={label} data-inactive={count === 1}>
      <button className="button outline" type="button" disabled={page === 0} onClick={() => { items.current?.scrollTo(0, 0); setExpanded(false); setIndex(page - 1); }}>Précédent</button>
      <span aria-live="polite">{page + 1} / {count}</span>
      <button className="button outline" type="button" disabled={page + 1 >= count} onClick={() => { items.current?.scrollTo(0, 0); setExpanded(false); setIndex(page + 1); }}>Suivant</button>
    </div>
  </div>;
}
