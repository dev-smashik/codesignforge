"use client";

import { useEffect, useState } from "react";

export type BlogTocItem = { id: string; text: string; level: number };

/** TOC with scrollspy: the heading currently in view is highlighted bold. */
export function BlogToc({ items }: { items: BlogTocItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;

    // The last heading whose top has passed the offset line under the navbar
    // is the "current" section.
    const onScroll = () => {
      const line = 140;
      let current = headings[0];
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) current = heading;
        else break;
      }
      setActiveId(current.id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  return (
    <nav className="blog-toc" aria-label="Table of contents">
      <p className="blog-toc-title">On this page</p>
      <ul>
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? "is-sub" : undefined}>
            <a
              href={`#${item.id}`}
              className={item.id === activeId ? "is-active" : undefined}
              aria-current={item.id === activeId ? "true" : undefined}
              onClick={() => setActiveId(item.id)}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
