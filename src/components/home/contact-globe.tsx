"use client";

import { useEffect, useRef } from "react";
import land from "./globe-land.json";

// Sampled from Natural Earth land geometry via world-atlas (ISC).
const radians = Math.PI / 180;
const routes = [
  [[23.8, 90.4], [51.5, -0.1]],
  [[51.5, -0.1], [40.7, -74]],
  [[23.8, 90.4], [1.3, 103.8]],
  [[25.2, 55.3], [35.7, 139.7]],
  [[40.7, -74], [25.2, 55.3]],
] as const;

type Vector = [number, number, number];
function unitVector(lat: number, lon: number): Vector {
  const latitude = lat * radians, longitude = lon * radians;
  return [Math.cos(latitude) * Math.cos(longitude), Math.sin(latitude), Math.cos(latitude) * Math.sin(longitude)];
}
const dots = land.map(([lat, lon]) => unitVector(lat, lon));
const arcs = routes.map(([from, to]) => {
  const a = unitVector(from[0], from[1]), b = unitVector(to[0], to[1]);
  const angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  return Array.from({ length: 65 }, (_, index): Vector => {
    const t = index / 64, lift = 1 + Math.sin(Math.PI * t) * 0.22;
    const first = Math.sin((1 - t) * angle) / Math.sin(angle), second = Math.sin(t * angle) / Math.sin(angle);
    return a.map((value, axis) => (value * first + b[axis] * second) * lift) as Vector;
  });
});

export function ContactGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const redraw = useRef<() => void>(() => {});
  const rotation = useRef({ longitude: 42, dragging: false, lastX: 0 });

  useEffect(() => {
    const canvas = canvasRef.current, stage = stageRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !stage || !context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, last = 0, elapsed = 0, visible = false;
    const resize = () => {
      const rect = stage.getBoundingClientRect();
      width = rect.width; height = rect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      redraw.current();
    };
    const draw = (time: number) => {
      if (!visible) { frame = 0; last = 0; return; }
      frame = reduced.matches ? 0 : window.requestAnimationFrame(draw);
      if (last && time - last < 32) return;
      const delta = last ? Math.min(time - last, 100) : 0;
      last = time;
      if (!reduced.matches) {
        elapsed += delta;
        if (!rotation.current.dragging) rotation.current.longitude += delta * 0.0025;
      }
      if (!width || !height) return;
      const cx = width / 2, cy = height / 2 + 8, radius = Math.min(width, height) * 0.38;
      const lon = rotation.current.longitude * radians, tilt = 18 * radians;
      const cosLon = Math.cos(lon), sinLon = Math.sin(lon), cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);
      const project = ([x, y, z]: Vector): Vector => {
        const front = x * cosLon + z * sinLon;
        return [z * cosLon - x * sinLon, y * cosTilt - front * sinTilt, y * sinTilt + front * cosTilt];
      };
      context.clearRect(0, 0, width, height);
      const glow = context.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius * 1.3);
      glow.addColorStop(0, "rgba(255,60,0,0.045)"); glow.addColorStop(1, "rgba(255,60,0,0)");
      context.fillStyle = glow; context.fillRect(0, 0, width, height);
      for (const dot of dots) {
        const [x, y, z] = project(dot);
        if (z < 0.035) continue;
        context.fillStyle = `rgba(185,185,190,${0.22 + 0.55 * z})`;
        context.beginPath(); context.arc(cx + x * radius, cy - y * radius, Math.max(0.65, radius / 145) * (0.7 + z * 0.3), 0, Math.PI * 2); context.fill();
      }
      arcs.forEach((arc, index) => {
        const phase = (elapsed / 2400 + index * 0.23) % 1;
        arc.forEach((point, step) => {
          const [x, y, z] = project(point);
          if (z < 0 && x * x + y * y < 1) return;
          const distance = Math.abs(step / 64 - phase), bright = distance < 0.08;
          context.fillStyle = `rgba(255,${bright ? 150 : 60},${bright ? 65 : 0},${bright ? 1 : 0.65})`;
          context.beginPath(); context.arc(cx + x * radius, cy - y * radius, bright ? 2 : 1.05, 0, Math.PI * 2); context.fill();
        });
      });
    };
    redraw.current = () => { if (visible && !frame) frame = window.requestAnimationFrame(draw); };
    const observer = new ResizeObserver(resize); observer.observe(stage); resize();
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      redraw.current();
    });
    visibility.observe(stage);
    const motionChanged = () => { if (reduced.matches) { window.cancelAnimationFrame(frame); frame = 0; } redraw.current(); };
    reduced.addEventListener("change", motionChanged);
    return () => { observer.disconnect(); visibility.disconnect(); reduced.removeEventListener("change", motionChanged); window.cancelAnimationFrame(frame); redraw.current = () => {}; };
  }, []);

  return <div ref={stageRef} className="home-contact-globe" role="group" tabIndex={0} aria-label="Interactive globe. Drag or use the left and right arrow keys to rotate."
    onPointerDown={(event) => { rotation.current.dragging = true; rotation.current.lastX = event.clientX; event.currentTarget.setPointerCapture(event.pointerId); }}
    onPointerMove={(event) => { if (rotation.current.dragging) { rotation.current.longitude -= (event.clientX - rotation.current.lastX) * 0.35; rotation.current.lastX = event.clientX; redraw.current(); } }}
    onPointerUp={() => { rotation.current.dragging = false; }} onPointerCancel={() => { rotation.current.dragging = false; }} onLostPointerCapture={() => { rotation.current.dragging = false; }}
    onKeyDown={(event) => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); rotation.current.longitude += event.key === "ArrowLeft" ? -12 : 12; redraw.current(); } }}>
    <canvas ref={canvasRef} aria-hidden="true" />
  </div>;
}
