"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface HyperTextProps {
  text: string;
  duration?: number;
  framerProps?: Variants;
  className?: string;
  animateOnLoad?: boolean;
}

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const defaultVariants: Variants = {
  initial: { opacity: 0, y: -10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 3 },
};

export function HyperText({ text, duration = 800, framerProps = defaultVariants, className, animateOnLoad = true }: HyperTextProps) {
  const element = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const [run, setRun] = useState(0);
  const trigger = useCallback(() => {
    if (!reducedMotion) setRun((value) => value + 1);
  }, [reducedMotion]);

  useEffect(() => {
    const node = element.current;
    if (!node || !animateOnLoad || reducedMotion) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        trigger();
        observer.disconnect();
      }
    }, { threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [animateOnLoad, reducedMotion, trigger, text]);

  useEffect(() => {
    if (!run || reducedMotion || duration <= 0) return;
    let frame = 0;
    let started: number | undefined;
    const tick = (now: number) => {
      started ??= now;
      const progress = Math.min(1, (now - started) / duration);
      const resolved = Math.floor(progress * text.length);
      const step = Math.floor(now / 45);
      setDisplay(Array.from(text, (letter, index) => {
        if (index < resolved || !/[a-z]/i.test(letter)) return letter;
        const random = alphabet[(step * 17 + index * 13) % alphabet.length];
        return letter === letter.toLowerCase() ? random.toLowerCase() : random;
      }).join(""));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setDisplay(text);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, text, duration, reducedMotion]);

  const visible = reducedMotion || !run ? text : display;
  const characters = Array.from(visible);
  let offset = 0;
  return (
    <span ref={element} className={cn("hyper-text", className)} aria-label={text} onMouseEnter={trigger}>
      {text.split(/(\s+)/).map((word, wordIndex) => {
        if (/^\s+$/.test(word)) { offset += Array.from(word).length; return <span key={wordIndex} aria-hidden="true">{word}</span>; }
        const start = offset;
        offset += Array.from(word).length;
        return <span key={wordIndex} className="hyper-text-word" aria-hidden="true">
          {Array.from(word).map((letter, index) => (
            <span className="hyper-text-letter" key={index}>
              <span className="hyper-text-measure">{letter}</span>
              <motion.span className="hyper-text-glyph" variants={framerProps} initial={reducedMotion ? false : "initial"} animate="animate">
                {characters[start + index] ?? letter}
              </motion.span>
            </span>
          ))}
        </span>;
      })}
    </span>
  );
}
