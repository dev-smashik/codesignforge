"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import type { FeaturedCard } from "@/lib/featured-projects";

export function FeaturedProjectCards({ cards, resultsLabel, action, preview = false }: { cards: FeaturedCard[]; resultsLabel: string; action: string; preview?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return <div ref={ref} className="featured-stack">{cards.map((card, index) => <FeaturedCardItem key={card.id} card={card} index={index} count={cards.length} progress={scrollYProgress} resultsLabel={resultsLabel} action={action} preview={preview} />)}</div>;
}

function FeaturedCardItem({ card, index, count, progress, resultsLabel, action, preview }: {
  card: FeaturedCard; index: number; count: number; progress: MotionValue<number>; resultsLabel: string; action: string; preview: boolean;
}) {
  const reduced = useReducedMotion();
  const scale = useTransform(progress, [0, 1], [1, 1 - Math.max(0, count - index - 1) * 0.025]);
  return <motion.article className="featured-stack-card" style={{ top: `calc(96px + ${index * 52}px)`, zIndex: index + 1, scale: reduced ? 1 : scale, transformOrigin: "top center" }}>
    <div className="featured-stack-head"><span className="featured-stack-number">{String(index + 1).padStart(2, "0")}</span><span>{card.label}</span><small>{card.category}</small></div>
    <div className="featured-stack-body"><div className="featured-stack-copy">
      <h3>{card.title}</h3>
      {card.description && <p className="featured-stack-description">{card.description}</p>}
      {card.tags.length > 0 && <div className="featured-stack-tags">{card.tags.map((tag, i) => <span key={`${tag}-${i}`}>{tag}</span>)}</div>}
      {card.results.length > 0 && <div className="featured-stack-results"><strong>{resultsLabel}</strong><ul>{card.results.map((result, i) => <li key={`${result}-${i}`}>{result}</li>)}</ul></div>}
      <a className="featured-stack-link" href={card.href} target={preview ? "_blank" : undefined} rel={preview ? "noreferrer" : undefined}>{action}<ArrowUpRight size={18} aria-hidden="true" /></a>
    </div><div className="featured-stack-media">{card.image && <Image src={card.image} alt={card.imageAlt} fill sizes="(max-width: 760px) 100vw, 50vw" />}</div></div>
  </motion.article>;
}
