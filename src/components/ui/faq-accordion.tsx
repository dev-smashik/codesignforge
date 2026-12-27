"use client";

import { useId, useState } from "react";
import type { FaqItem } from "@/lib/marketing-faqs";

export function FaqAccordion({ items, variant = "home", limit, contactHref = "/contact#contact" }: {
  items: FaqItem[];
  variant?: "home" | "service" | "pricing";
  limit?: number;
  contactHref?: string;
}) {
  const id = useId();
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const visible = limit && !showAll ? items.slice(0, limit) : items;
  const listId = `${id}-list`;
  return <div className={variant === "home" ? "faq-accordion" : undefined}>
    <div id={listId} className={variant === "home" ? "faq-list" : `${variant === "service" ? "service-page" : "pricing"}-faq-list`}>
      {visible.map((item, index) => {
        const open = active === index;
        const panelId = `${id}-answer-${index}`;
        const buttonId = `${id}-question-${index}`;
        const content = <>
          <button id={buttonId} type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setActive(open ? -1 : index)}>
            <span>{item.question}</span><span className={variant === "home" ? "accordion-symbol" : variant === "service" ? "service-page-faq-icon" : undefined} aria-hidden="true">{open ? "−" : "+"}</span>
          </button>
          <div id={panelId} className={variant === "home" ? "accordion-panel" : "faq-answer-panel"} hidden={!open}>
            {item.answer.split(/\n\s*\n/).filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          </div>
        </>;
        return variant === "home"
          ? <div key={item.question} className={`accordion-row${open ? " is-open" : ""}`}>{content}</div>
          : <article key={item.question} className={open ? "is-open" : ""}>{content}</article>;
      })}
    </div>
    {limit && items.length > limit ? <button className="faq-more" type="button" aria-expanded={showAll} aria-controls={listId} onClick={() => {
      if (showAll && active >= limit) setActive(0);
      setShowAll(!showAll);
    }}><span>{showAll ? "Show less" : "Show more"}</span><span aria-hidden="true">{showAll ? "−" : "+"}</span></button> : null}
    <a className="faq-contact-link" href={contactHref}>Discuss your project <span aria-hidden="true">→</span></a>
  </div>;
}
