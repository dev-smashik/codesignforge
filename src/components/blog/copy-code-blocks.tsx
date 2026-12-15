"use client";

import { useEffect } from "react";

/** Adds a Copy button to every <pre> code block in the article body. */
export function CopyCodeBlocks() {
  useEffect(() => {
    const blocks = document.querySelectorAll<HTMLElement>(".blog-article-body pre");
    const cleanups: Array<() => void> = [];

    blocks.forEach((pre) => {
      if (pre.parentElement?.classList.contains("blog-pre-wrap")) return;

      const wrap = document.createElement("div");
      wrap.className = "blog-pre-wrap";
      pre.parentElement?.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "blog-copy-btn";
      button.textContent = "Copy";
      button.setAttribute("aria-label", "Copy code to clipboard");
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onClick = async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText.replace(/\n$/, ""));
          button.textContent = "Copied ✓";
        } catch {
          button.textContent = "Copy failed";
        }
        clearTimeout(timer);
        timer = setTimeout(() => { button.textContent = "Copy"; }, 2000);
      };
      button.addEventListener("click", onClick);
      wrap.appendChild(button);

      cleanups.push(() => {
        clearTimeout(timer);
        button.removeEventListener("click", onClick);
        if (pre.parentElement === wrap) {
          wrap.parentElement?.insertBefore(pre, wrap);
          wrap.remove();
        }
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
