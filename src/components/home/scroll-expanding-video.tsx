"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";

interface ScrollExpandingVideoProps {
  title: string;
  src?: string;
  playLabel: string;
}

export function ScrollExpandingVideo({ title, src, playLabel }: ScrollExpandingVideoProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [startInset, setStartInset] = useState({ vertical: 17, horizontal: 10 });
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const clipPath = useTransform(
    scrollYProgress,
    [0, 0.34, 1],
    isMobile
      ? ["inset(0% round 16px)", "inset(0% round 16px)", "inset(0% round 16px)"]
      : [
          `inset(${startInset.vertical}% ${startInset.horizontal}% round 24px)`,
          "inset(0% 0% round 0px)",
          "inset(0% 0% round 0px)",
        ],
  );
  const mobileScale = useTransform(scrollYProgress, [0, 0.34, 1], [0.84, 1, 1]);
  const backgroundDim = useTransform(scrollYProgress, [0, 0.34, 1], [0, 0.92, 0.92]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const updateInset = () => {
      setIsMobile(media.matches);
      setStartInset(media.matches ? { vertical: 25, horizontal: 5 } : { vertical: 17, horizontal: 10 });
    };
    updateInset();
    media.addEventListener("change", updateInset);
    return () => media.removeEventListener("change", updateInset);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video || !src) return;

    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        video.preload = "auto";
        video.load();
        preloadObserver.disconnect();
      },
      { rootMargin: "900px 0px" },
    );

    preloadObserver.observe(section);
    return () => preloadObserver.disconnect();
  }, [src]);

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video || !src) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.muted = true;
          setMuted(true);
          void video.play().catch(() => {
            // The custom play button remains available if autoplay is blocked.
          });
        } else {
          video.muted = true;
          setMuted(true);
          video.pause();
        }
      },
      { threshold: 0.08 },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [src]);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    if (video.paused) void video.play().catch(() => undefined);
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  };

  const restartMuted = (event: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    video.muted = true;
    setMuted(true);
    video.currentTime = 0;
    void video.play().catch(() => setPlaying(false));
  };

  return (
    <section ref={sectionRef} className="scroll-video-section" aria-label={title}>
      <div className="scroll-video-sticky">
        <motion.div className="scroll-video-dim" style={{ opacity: isMobile ? 0 : backgroundDim }} aria-hidden="true" />
        <motion.div
          className="scroll-video-frame"
          style={{
            clipPath: isMobile ? "inset(0% round 16px)" : clipPath,
            scale: isMobile ? 1 : mobileScale,
          }}
        >
          {src ? (
            <video
              ref={videoRef}
              className="scroll-video-player"
              src={src}
              autoPlay
              muted
              playsInline
              preload="metadata"
              aria-label={playLabel}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={restartMuted}
              onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
            />
          ) : (
            <div className="scroll-video-empty" aria-label={playLabel}>
              <span aria-hidden="true">▶</span>
            </div>
          )}
          {src && (
            <div className="scroll-video-controls" aria-label="Video controls">
              <button
                className="scroll-video-control"
                type="button"
                onClick={togglePlayback}
                aria-label={playing ? "Pause video" : "Play video"}
              >
                {playing ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 12 7-12 7z" /></svg>
                )}
              </button>
              <button
                className="scroll-video-control scroll-video-sound"
                type="button"
                onClick={toggleSound}
                aria-label={muted ? "Turn video sound on" : "Mute video"}
                aria-pressed={!muted}
              >
                {muted ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM16 9l5 6m0-6-5 6" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13" /></svg>
                )}
                <span>{muted ? "Sound off" : "Sound on"}</span>
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
