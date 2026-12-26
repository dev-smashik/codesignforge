import type { CSSProperties } from "react";

export function HeroGradientBars({ className = "" }: { className?: string }) {
  return <div className={`project-overview-hero-bars ${className}`} aria-hidden="true">
    {Array.from({ length: 15 }, (_, index) => {
      const distance = Math.abs(index / 14 - 0.5) * 2;
      const scale = 0.3 + 0.7 * Math.pow(distance, 1.2);
      return <span key={index} style={{ "--bar-scale": scale, animationDelay: `${index * 0.1}s` } as CSSProperties} />;
    })}
  </div>;
}
