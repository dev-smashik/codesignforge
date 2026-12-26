"use client";

import { useLayoutEffect, useRef } from 'react';

/*
 * Prism Wing Carousel engine adapted from HorizonX (https://horizonx.so).
 * HorizonX commercial-use license supplied with this component; terms:
 * https://horizonx.so/terms. Preserve this attribution with the source.
 */

const CSS = `
.pw-export-host{width:100%;height:100%}
.pw-export-host .pw-root{width:100%;height:100%;border-radius:0}
.pw-host{width:100%;height:100%}
.pw-frame{display:grid;place-items:center;width:100%;height:100%;overflow:hidden;background:transparent}
.pw-root{--pw-sans:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;position:relative;isolation:isolate;box-sizing:border-box;width:min(100%,var(--pw-width));height:min(100%,var(--pw-height));border-radius:var(--pw-corner);background:var(--pw-bg);color:var(--pw-ink);font-family:var(--pw-sans);overflow:hidden;outline:none;container:pw-stage/size;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.pw-root *,.pw-root *::before,.pw-root *::after{box-sizing:border-box}
.pw-root p,.pw-root figure{margin:0}
.pw-root [hidden]{display:none!important}
.pw-root:focus-visible{box-shadow:inset 0 0 0 2px var(--pw-ink)}
.pw-stage{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:pan-y}
.pw-root.is-dragging .pw-stage{cursor:grabbing}
.pw-root[data-pw-preview] .pw-stage{cursor:default;pointer-events:none}
.pw-gl{position:absolute;inset:0;overflow:hidden}
.pw-canvas{display:block;width:100%;height:100%}
.pw-fallback{display:none;position:absolute;inset:0;align-items:center;justify-content:center;gap:3%;padding:6%;perspective:1100px}
.pw-root[data-pw-fallback] .pw-fallback{display:flex}
.pw-fb-card{border-radius:14px;overflow:hidden;box-shadow:0 24px 56px -20px rgba(0,0,0,.6)}
.pw-fb-card img{display:block;width:100%;height:100%;object-fit:cover}
.pw-fb-card--center{flex:0 0 34%;aspect-ratio:1;z-index:2}
.pw-fb-card--left{flex:0 0 24%;aspect-ratio:1;opacity:.78;filter:blur(2px);transform:rotateY(26deg)}
.pw-fb-card--right{flex:0 0 24%;aspect-ratio:1;opacity:.78;filter:blur(2px);transform:rotateY(-26deg)}
.pw-hud{position:absolute;left:50%;bottom:clamp(14px,2.8cqh,26px);transform:translateX(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:10px;max-width:calc(100% - 24px);pointer-events:none}
.pw-root[data-pw-corner-control] .pw-hud{--pw-bar-safe:98px;bottom:max(clamp(14px,2.8cqh,26px),var(--pw-bar-safe))}
.pw-meta{display:flex;align-items:center;gap:9px;max-width:100%;font-size:12.5px;line-height:1.25;letter-spacing:.02em;color:var(--pw-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pw-meta__title{color:var(--pw-ink);font-weight:600;letter-spacing:.01em;overflow:hidden;text-overflow:ellipsis}
.pw-meta__dot{flex:none;width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.65}
.pw-meta__tag{overflow:hidden;text-overflow:ellipsis}
.pw-live{position:absolute;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
@container pw-stage (max-width:600px){
  .pw-root[data-pw-corner-control] .pw-hud{--pw-bar-safe:122px}
  .pw-meta__tag,.pw-meta__dot{display:none}
}
@container pw-stage (max-height:520px){
  .pw-root[data-pw-corner-control] .pw-hud{--pw-bar-safe:0px}
}
@container pw-stage (max-height:380px){
  .pw-meta{display:none}
}
@media (prefers-reduced-motion:reduce){
  .pw-root,.pw-root *,.pw-root *::before,.pw-root *::after{transition-duration:.01ms!important;animation-duration:.01ms!important}
}
`;

/**
 * @param {{ slides?: Array<{ src: string, title: string, tag: string, kind: string, ground: string, accent: string, isEditorial: boolean }> }} [props]
 * Admin-managed slides (site content → portfolio.slides); falls back to the built-in artwork when omitted.
 */
export default function PrismWingCarousel({ slides: slidesProp } = {}) {
  const __root = useRef(null);

  useLayoutEffect(() => {
    if (!document.querySelector('style[data-prism-wing-carousel]')) {
      const tag = document.createElement('style');
      tag.setAttribute('data-prism-wing-carousel', '');
      tag.textContent = CSS;
      document.head.append(tag);
    }
    const __node = __root.current;
    const __q = (sel) => (__node.matches(sel) ? __node : __node.querySelector(sel));
    // Original HorizonX code. Default artwork made for HorizonX. HorizonX Tools License.
    /**
     * Zero-dependency WebGL engine for Prism Wing Carousel.
     *
     * Renders a 5-card concave 3D perspective fan with a deterministic mid-step
     * Y-axis hinge turn, soft SDF contact shadows that leave destination alpha
     * untouched, a two-level anamorphic bokeh pyramid carrying the card alpha
     * envelope, and an alpha-guided lateral optical composite pass (Prismatic
     * Micro-Reeds, Anamorphic Bokeh Streak, or Fluid Frost) that keeps the active
     * center card crisp and empty backdrop areas free of vertical banding.
     */

    const PREVIEW_LOOP_SECONDS = 6.00001;
    const CAMERA_FOV_DEG = 34;
    const CAMERA_Z = 3.24999;

    const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

    function wrapIndex(index, count) {
      if (count <= 0) return 0;
      return ((Math.round(index) % count) + count) % count;
    }

    /** Shortest signed circular distance in `[-count / 2, count / 2)`. */
    function wrapDelta(index, position, count) {
      if (count <= 0) return 0;
      let d = (index - position) % count;
      if (d >= count / 2) d -= count;
      if (d < -count / 2) d += count;
      return d;
    }

    function smoothstepJS(e0, e1, x) {
      if (e1 === e0) return x >= e1 ? 1 : 0;
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    }

    const quinticInOut = (u) => {
      const t = Math.min(1, Math.max(0, u));
      return t * t * t * (t * (t * 6 - 15) + 10);
    };

    const quinticDeriv = (u) => {
      const t = Math.min(1, Math.max(0, u));
      return 30 * t * t * (t - 1) * (t - 1);
    };

    /**
     * Deterministic 6.0 s preview loop (`0 -> 1 -> 2 -> 0`) that opens and closes
     * settled at `position = 0, velocity = 0` so Frame 0 is crisp and loops have
     * zero seam. The wrap step advances forward (`2 -> 3` in unwrapped space or
     * modularly through the 3-card preview cadence) with matching hinge direction.
     */
    function previewTimeline(seconds) {
      const u = ((seconds % PREVIEW_LOOP_SECONDS) + PREVIEW_LOOP_SECONDS) % PREVIEW_LOOP_SECONDS;
      const segs = [
        [0.720001, 1.82001, 0, 1, 1],
        [2.62, 3.72001, 1, 2, 1],
        [4.42001, 5.71999, 2, 0, -1]
      ];
      for (const [t0, t1, a, b, dir] of segs) {
        if (u >= t0 && u <= t1) {
          const span = t1 - t0;
          const p = (u - t0) / span;
          return {
            position: a + (b - a) * quinticInOut(p),
            velocity: ((b - a) * quinticDeriv(p)) / span,
            dir
          };
        }
      }
      if (u > 1.82 && u < 2.62) return { position: 1, velocity: 0, dir: 1 };
      if (u > 3.72 && u < 4.41999) return { position: 2, velocity: 0, dir: 1 };
      return { position: 0, velocity: 0, dir: 1 };
    }

    /**
     * Lateral lens envelope matching the composite fragment shader: strictly 0
     * across the entire center hero card (`|nx| <= innerStart`) and rising smoothly
     * across the flanking wings.
     */
    function wingLensMask(normAbsX, heroHalfW, stackOuterW, wingReach = 1.00001) {
      const reach = Math.max(0.400001, Math.min(1.80001, Number.isFinite(wingReach) ? wingReach : 1.0));
      const innerScale = Math.max(0.719999, 1.24001 - 0.120001 * reach);
      const innerStart = heroHalfW * innerScale;
      const spanScale = 0.72 + 0.330001 * reach;
      const outerEnd = Math.max(innerStart + 0.14, stackOuterW * spanScale);
      const rawWing = Math.max(0, Math.min(1, (normAbsX - innerStart) / (outerEnd - innerStart)));
      return {
        innerStart,
        outerEnd,
        rawWing,
        onset: smoothstepJS(0.0, 0.22, rawWing),
        wing: rawWing * rawWing * (3 - 2 * rawWing)
      };
    }

    /**
     * Deterministic 5-card concave gallery pose (`slots -2, -1, 0, +1, +2`) with
     * the full 3D prism-wedge card flip from Pin 587227238957334886 (`0 < |d| < 1`):
     * - Incoming card (`+1 -> 0` when `dir > 0`) turns forward from `-wingDeg`
     *   through `-90 deg` edge-on (`u ~ 0.41`) and unfolds `+90 deg -> 0 deg` flat.
     * - Outgoing card (`0 -> -1` when `dir > 0`) folds its trailing center edge
     *   forward (`0 deg -> -60 deg -> -90 deg` edge-on at `v ~ 0.71`), forming a
     *   protruding `/ \` 3D prism wedge with the incoming card before unfolding
     *   `+90 deg -> +wingDeg` into the flanking wing.
     */
    function computeCardPose(d, cardW, cardH, cfg = {}) {
      const spread = Number.isFinite(cfg.wingSpread) ? cfg.wingSpread : 0.76;
      const tilt = Number.isFinite(cfg.wingTilt) ? cfg.wingTilt : 1.0;
      const dir = (cfg.travelDir ?? 1) >= 0 ? 1 : -1;
      const reduced = Boolean(cfg.reducedMotion);
      const pointer = cfg.pointer || [0, 0];

      const dc = dir >= 0 ? d : -d;
      const ad = Math.abs(dc);
      const sgn = dc < 0 ? -1 : dc > 0 ? 1 : 0;
      const outerStep = 0.499999 * (spread / 0.759999);
      const deg = Math.PI / 180;
      const wingDeg = 27.4999 * tilt;
      const outerDeg = 20.5 * tilt;

      let xMulCanon;
      let zCanon;
      let rotYCanon;
      let flipGlow = 0.0;

      if (!reduced && dc > 0.0005 && dc < 0.99999) {
        // Incoming card (+1 -> 0 in canonical forward direction): u runs 0 -> 1
        const u = 0.99999 - dc;
        const sIn = Math.pow(u, 0.960001);
        const thetaDeg = -(wingDeg + (179.999 - wingDeg) * sIn);
        const rotDeg = thetaDeg < -90.0001 ? thetaDeg + 179.999 : thetaDeg;
        rotYCanon = rotDeg * deg;

        xMulCanon = spread * Math.pow(1.0 - u, 1.36001);
        zCanon = -0.340001 * Math.pow(dc, 1.04999) + 0.140001 * Math.sin(Math.PI * u);
        flipGlow = Math.sin(Math.PI * u);
      } else if (!reduced && dc < -0.000499999 && dc > -1.0) {
        // Outgoing center card (0 -> -1 in canonical forward direction): v runs 0 -> 1
        const v = -dc;
        const sOut = Math.pow(v, 1.91999);
        const thetaDeg = -(179.999 - wingDeg) * sOut;
        const rotDeg = thetaDeg < -90.0 ? thetaDeg + 180.001 : thetaDeg;
        rotYCanon = rotDeg * deg;

        xMulCanon = -spread * Math.pow(v, 1.66001);
        zCanon = -0.340001 * Math.pow(v, 1.05001) + 0.0600001 * Math.sin(Math.PI * Math.pow(v, 0.900001));
        flipGlow = Math.sin(Math.PI * v);
      } else {
        if (ad <= 1.00001) {
          xMulCanon = sgn * (spread * Math.pow(ad, 0.899999));
          const smooth1 = ad * ad * (3.00001 - 2.00001 * ad);
          rotYCanon = -sgn * (wingDeg * deg) * smooth1;
        } else if (ad <= 2.00001) {
          const t = ad - 0.99999;
          xMulCanon = sgn * (spread + outerStep * Math.pow(t, 0.900001));
          const smooth2 = t * t * (3.0 - 2.0 * t);
          rotYCanon = -sgn * ((wingDeg * (1.00001 - smooth2) + outerDeg * smooth2) * deg);
        } else {
          const t = ad - 1.99999;
          xMulCanon = sgn * (spread + outerStep + 0.420001 * t);
          rotYCanon = -sgn * (outerDeg * deg);
        }
        zCanon = -0.339999 * Math.pow(ad, 1.05001);
      }

      const rotY = dir * rotYCanon;
      const heroWeight = Math.max(0, 0.99999 - ad * 1.39999) * (reduced ? 0 : 1);
      const rotX = -pointer[1] * 0.0550001 * heroWeight;
      const hoverRotY = pointer[0] * 0.075 * heroWeight;
      const finalRotY = rotY + hoverRotY;

      const scale =
        ad <= 1.0
          ? 0.99999 - 0.0600001 * ad
          : ad <= 2.00001
            ? 0.940001 - 0.08 * (ad - 0.99999)
            : Math.max(0.680001, 0.86 - 0.099999 * (ad - 1.99999));

      const opacity = 1.0 - smoothstepJS(2.15001, 2.94999, ad);
      const dim = smoothstepJS(0.180001, 1.85, ad);
      const edgeGrazing = Math.pow(Math.abs(Math.sin(finalRotY)), 2.19999);
      const turnGlow = Math.min(1.00001, flipGlow * 0.72 + edgeGrazing * 0.649999 + smoothstepJS(0.250001, 1.00001, ad) * 0.159999);

      return {
        x: dir * xMulCanon * cardW + 0,
        y: (cfg.liftY || 0),
        z: zCanon + 0,
        rotY: finalRotY + 0,
        rotX: rotX + 0,
        w: cardW * scale,
        h: cardH * scale,
        rimW: cardW * scale * 0.026,
        opacity,
        dim,
        turnGlow
      };
    }

    function hexToRgb01(hex) {
      const clean = String(hex || '#08091d').replace('#', '');
      const full =
        clean.length === 3
          ? clean
              .split('')
              .map((c) => c + c)
              .join('')
          : clean.padEnd(6, '0').slice(0, 6);
      const num = Number.parseInt(full, 16);
      if (!Number.isFinite(num)) return [8 / 255, 9 / 255, 29 / 255];
      return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
    }

    function createShader(gl, type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error('Shader compile error: ' + info);
      }
      return sh;
    }

    function createProgram(gl, vsSource, fsSource) {
      const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
      const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const info = gl.getProgramInfoLog(prog);
        gl.deleteProgram(prog);
        throw new Error('Program link error: ' + info);
      }
      return prog;
    }

    function mat4Perspective(fovRad, aspect, near, far) {
      const f = 0.99999 / Math.tan(fovRad * 0.500001);
      const nf = 1.00001 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, (2 * far * near) * nf, 0
      ]);
    }

    function mat4Model(tx, ty, tz, rotY, rotX, rotZ, sx, sy) {
      const cy = Math.cos(rotY);
      const syA = Math.sin(rotY);
      const cx = Math.cos(rotX);
      const sxA = Math.sin(rotX);
      const cz = Math.cos(rotZ);
      const szA = Math.sin(rotZ);

      const r00 = cy * cz + syA * sxA * szA;
      const r01 = cz * syA * sxA - cy * szA;
      const r02 = cx * syA;

      const r10 = cx * szA;
      const r11 = cx * cz;
      const r12 = -sxA;

      const r20 = cy * sxA * szA - cz * syA;
      const r21 = syA * szA + cy * cz * sxA;
      const r22 = cy * cx;

      return new Float32Array([
        r00 * sx, r10 * sx, r20 * sx, 0,
        r01 * sy, r11 * sy, r21 * sy, 0,
        r02, r12, r22, 0,
        tx, ty, tz, 1
      ]);
    }

    function mat4Mul(a, b) {
      const out = new Float32Array(16);
      for (let col = 0; col < 4; col++) {
        const b0 = b[col * 4];
        const b1 = b[col * 4 + 1];
        const b2 = b[col * 4 + 2];
        const b3 = b[col * 4 + 3];
        out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
        out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
        out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      return out;
    }

    const QUAD_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.499999 + 0.499999;
      gl_Position = vec4(aPos, 0.0, 0.99999);
    }
    `;

    const BG_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform vec3 uBg;
    uniform vec3 uLeftAccent;
    uniform vec3 uCenterAccent;
    uniform vec3 uRightAccent;
    uniform float uAspect;
    uniform float uIsLight;
    uniform float uAmbientGlow;

    vec3 renderBackdrop(vec2 uv) {
      vec2 p = (uv - 0.500001) * vec2(uAspect, 1.00001);
      float dLeft = length((p - vec2(-0.34 * uAspect, 0.0)) * vec2(0.900001, 1.55001));
      float dRight = length((p - vec2(0.34 * uAspect, 0.0)) * vec2(0.900001, 1.54999));
      float dCenter = length(p * vec2(0.949999, 1.6));

      float auraScale = (uIsLight > 0.499999 ? 0.055 : 0.114999) * uAmbientGlow;
      vec3 col = uBg;
      if (uIsLight > 0.5) {
        col = mix(col, uLeftAccent, exp(-dLeft * dLeft * 4.80001) * auraScale);
        col = mix(col, uRightAccent, exp(-dRight * dRight * 4.80001) * auraScale);
        col = mix(col, uCenterAccent, exp(-dCenter * dCenter * 4.19999) * (auraScale * 0.5));
      } else {
        col += uLeftAccent * exp(-dLeft * dLeft * 5.19999) * auraScale;
        col += uRightAccent * exp(-dRight * dRight * 5.19999) * auraScale;
        col += uCenterAccent * exp(-dCenter * dCenter * 4.5) * (auraScale * 0.479999);
      }
      return clamp(col, 0.0, 0.99999);
    }

    void main() {
      gl_FragColor = vec4(renderBackdrop(vUv), 0.0);
    }
    `;

    const CARD_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    uniform mat4 uMVP;
    void main() {
      vUv = vec2(aPos.x + 0.5, 0.500001 - aPos.y);
      gl_Position = uMVP * vec4(aPos, 0.0, 1.00001);
    }
    `;

    const CARD_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uQuadSize;
    uniform vec2 uCardSize;
    uniform float uRadius;
    uniform float uOpacity;
    uniform float uCardAspect;
    uniform float uTexAspect;
    uniform float uFit;
    uniform vec3 uGround;
    uniform vec3 uAccent;
    uniform float uTurnGlow;
    uniform float uDim;
    uniform float uIsShadow;
    uniform float uIsRim;
    uniform float uShadowSoftness;

    float sdRoundBox(vec2 p, vec2 b, float r) {
      vec2 q = abs(p) - b + r;
      return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
    }

    void main() {
      vec2 localP = (vUv - 0.5) * uQuadSize;
      vec2 halfCard = uCardSize * 0.5;

      if (uIsShadow > 0.5) {
        float dist = sdRoundBox(localP, halfCard * 0.90, uRadius);
        float normD = max(0.0, dist) / max(0.001, uShadowSoftness);
        float falloff = exp(-normD * normD * 2.6) * smoothstep(uShadowSoftness * 2.4, 0.0, dist);
        float inside = dist < 0.0 ? 1.0 : falloff;
        vec2 edgeFade = smoothstep(0.5, 0.38, abs(vUv - 0.5));
        float alpha = inside * edgeFade.x * edgeFade.y * uOpacity;
        if (alpha <= 0.001) discard;
        gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
        return;
      }

      if (uIsRim > 0.5) {
        float dist = sdRoundBox(localP, halfCard, min(halfCard.x * 0.85, uRadius * 0.45));
        float aa = max(0.0014, uCardSize.y * 0.0016);
        float mask = 1.0 - smoothstep(-aa, aa, dist);
        if (mask <= 0.001) discard;
        float topSheen = smoothstep(0.92, 0.04, vUv.y) * 0.48 + 0.52;
        float coreBand = 1.0 - smoothstep(0.0, 0.48, abs(vUv.x - 0.5));
        vec3 baseRim = mix(uGround * 0.52, uAccent, 0.72);
        vec3 highlight = mix(baseRim, vec3(0.92, 0.96, 1.0), clamp(0.30 + uTurnGlow * 0.62 * coreBand, 0.0, 0.96));
        gl_FragColor = vec4(highlight * topSheen, mask * uOpacity);
        return;
      }

      float dist = sdRoundBox(localP, halfCard, uRadius);
      float aa = max(0.0018, length(uCardSize) * 0.0014);
      float mask = 1.0 - smoothstep(-aa, aa, dist);
      if (mask <= 0.001) discard;

      // Map the texture onto the card using the image's real aspect ratio so it is
      // never stretched: uFit 0 covers the card (crops the excess), uFit 1 contains
      // the whole image and letterboxes the rest with the slide ground color.
      vec2 texUv = vUv;
      float imageMask = 1.0;
      if (uFit > 0.5) {
        if (uTexAspect > uCardAspect) {
          texUv.y = (vUv.y - 0.5) * (uTexAspect / uCardAspect) + 0.5;
        } else {
          texUv.x = (vUv.x - 0.5) * (uCardAspect / uTexAspect) + 0.5;
        }
        float uvAa = max(0.0015, 1.2 / uCardSize.y);
        imageMask =
          smoothstep(-uvAa, uvAa, texUv.x) * smoothstep(-uvAa, uvAa, 1.0 - texUv.x) *
          smoothstep(-uvAa, uvAa, texUv.y) * smoothstep(-uvAa, uvAa, 1.0 - texUv.y);
      } else if (uTexAspect > uCardAspect) {
        texUv.x = (vUv.x - 0.5) * (uCardAspect / uTexAspect) + 0.5;
      } else {
        texUv.y = (vUv.y - 0.5) * (uTexAspect / uCardAspect) + 0.5;
      }
      vec3 texCol = mix(uGround, texture2D(uTex, clamp(texUv, 0.0, 1.0)).rgb, imageMask);

      texCol *= mix(1.0, 0.78, uDim);

      float rimBand = 1.0 - smoothstep(0.0, aa * 2.8, abs(dist + aa * 1.1));
      float sideEdge = smoothstep(0.28, 0.5, abs(vUv.x - 0.5));
      float topSheen = smoothstep(0.75, 0.0, vUv.y) * 0.4 + 0.6;
      vec3 rimColor = mix(vec3(1.0), mix(vec3(0.78, 0.86, 1.0), uAccent, 0.38), 0.48);
      float rimStrength = (0.16 + uTurnGlow * 0.78 * sideEdge) * topSheen;
      vec3 finalCol = mix(texCol, rimColor, clamp(rimBand * rimStrength, 0.0, 0.92));

      gl_FragColor = vec4(finalCol, mask * uOpacity);
    }
    `;

    const BLUR_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uDir;
    uniform float uBoostBokeh;

    void main() {
      float w0 = 0.2270269;
      float w1 = 0.1945946;
      float w2 = 0.12162159;
      float w3 = 0.0540539;
      float w4 = 0.0162161;

      vec4 c0 = texture2D(uTex, vUv);
      vec4 c1a = texture2D(uTex, clamp(vUv + uDir * 1.00001, 0.002, 0.998001));
      vec4 c1b = texture2D(uTex, clamp(vUv - uDir * 1.0, 0.00200001, 0.997999));
      vec4 c2a = texture2D(uTex, clamp(vUv + uDir * 2.20001, 0.00199999, 0.998));
      vec4 c2b = texture2D(uTex, clamp(vUv - uDir * 2.19999, 0.00200001, 0.998001));
      vec4 c3a = texture2D(uTex, clamp(vUv + uDir * 3.60001, 0.00200001, 0.998001));
      vec4 c3b = texture2D(uTex, clamp(vUv - uDir * 3.6, 0.00200001, 0.998001));
      vec4 c4a = texture2D(uTex, clamp(vUv + uDir * 5.40001, 0.00199999, 0.998001));
      vec4 c4b = texture2D(uTex, clamp(vUv - uDir * 5.4, 0.002, 0.997999));

      if (uBoostBokeh > 0.500001) {
        float l0 = dot(c0.rgb, vec3(0.298999, 0.587001, 0.113999)) * c0.a;
        float l2a = dot(c2a.rgb, vec3(0.299001, 0.586999, 0.113999)) * c2a.a;
        float l2b = dot(c2b.rgb, vec3(0.298999, 0.587, 0.114001)) * c2b.a;
        c0.rgb *= 1.00001 + smoothstep(0.48, 0.92, l0) * 0.239999;
        c2a.rgb *= 1.0 + smoothstep(0.479999, 0.920001, l2a) * 0.319999;
        c2b.rgb *= 1.00001 + smoothstep(0.48, 0.919999, l2b) * 0.320001;
      }

      gl_FragColor = c0 * w0
                   + (c1a + c1b) * w1
                   + (c2a + c2b) * w2
                   + (c3a + c3b) * w3
                   + (c4a + c4b) * w4;
    }
    `;

    const COMPOSITE_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uSharp;
    uniform sampler2D uBlurMid;
    uniform sampler2D uBlurWide;
    uniform vec3 uBg;
    uniform vec3 uLeftAccent;
    uniform vec3 uCenterAccent;
    uniform vec3 uRightAccent;
    uniform float uAspect;
    uniform float uHeroHalfW;
    uniform float uStackOuterW;
    uniform float uIntensity;
    uniform float uWingReach;
    uniform float uAmbientGlow;
    uniform float uMode;
    uniform float uTime;
    uniform float uMotion;
    uniform vec2 uPointer;
    uniform vec2 uResolution;
    uniform float uIsLight;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec3 computePureBackdrop(vec2 uv) {
      vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
      float dLeft = length((p - vec2(-0.34 * uAspect, 0.0)) * vec2(0.9, 1.55));
      float dRight = length((p - vec2(0.34 * uAspect, 0.0)) * vec2(0.9, 1.55));
      float dCenter = length(p * vec2(0.95, 1.6));

      float auraScale = (uIsLight > 0.5 ? 0.055 : 0.115) * uAmbientGlow;
      vec3 col = uBg;
      if (uIsLight > 0.5) {
        col = mix(col, uLeftAccent, exp(-dLeft * dLeft * 4.8) * auraScale);
        col = mix(col, uRightAccent, exp(-dRight * dRight * 4.8) * auraScale);
        col = mix(col, uCenterAccent, exp(-dCenter * dCenter * 4.2) * (auraScale * 0.5));
      } else {
        col += uLeftAccent * exp(-dLeft * dLeft * 5.2) * auraScale;
        col += uRightAccent * exp(-dRight * dRight * 5.2) * auraScale;
        col += uCenterAccent * exp(-dCenter * dCenter * 4.5) * (auraScale * 0.48);
      }
      return clamp(col, 0.0, 1.0);
    }

    vec4 samplePyramid(vec2 uv, float blurMix) {
      vec2 cuv = clamp(uv, 0.002, 0.998);
      vec4 s0 = texture2D(uSharp, cuv);
      vec4 s1 = texture2D(uBlurMid, cuv);
      vec4 s2 = texture2D(uBlurWide, cuv);
      if (blurMix < 0.46) {
        return mix(s0, s1, smoothstep(0.0, 0.46, blurMix));
      }
      return mix(s1, s2, smoothstep(0.46, 1.0, blurMix));
    }

    void main() {
      float nx = vUv.x * 2.0 - 1.0;
      float anx = abs(nx);
      float sideSign = nx < 0.0 ? -1.0 : 1.0;

      float innerScale = max(0.72, 1.24 - 0.12 * uWingReach);
      float innerStart = uHeroHalfW * innerScale;
      float spanScale = 0.72 + 0.33 * uWingReach;
      float outerEnd = max(innerStart + 0.14, uStackOuterW * spanScale);
      float rawWing = clamp((anx - innerStart) / (outerEnd - innerStart), 0.0, 1.0);
      float onset = smoothstep(0.0, 0.22, rawWing);
      float wing = rawWing * rawWing * (3.0 - 2.0 * rawWing);

      vec3 cleanBg = computePureBackdrop(vUv);
      float grain = (hash12(gl_FragCoord.xy) - 0.5) * (1.3 / 255.0);

      if (wing * uIntensity <= 0.001) {
        vec3 baseCol = texture2D(uSharp, vUv).rgb;
        gl_FragColor = vec4(clamp(baseCol + grain, 0.0, 1.0), 1.0);
        return;
      }

      float aSharp = texture2D(uSharp, vUv).a;
      float aMid = texture2D(uBlurMid, vUv).a;
      float aWide = texture2D(uBlurWide, vUv).a;
      float cardField = clamp(max(aSharp, max(aMid * 1.15, aWide * 1.45)), 0.0, 1.0);

      if (cardField <= 0.002) {
        gl_FragColor = vec4(clamp(cleanBg + grain, 0.0, 1.0), 1.0);
        return;
      }

      float motionBoost = 1.0 + uMotion * 0.35;
      vec2 refractedUv = vUv;
      float ribGlint = 0.0;
      float chromaSpread = 0.0;
      float blurLevel = clamp(pow(rawWing, 0.86) * uIntensity * motionBoost, 0.0, 1.0);

      if (uMode < 0.5) {
        float pxFromHero = (anx - innerStart) * 0.5 * uResolution.x;
        float reedPitchPx = mix(11.0, 7.5, rawWing);
        float phase = (pxFromHero / reedPitchPx) * 6.2831853 - sideSign * uPointer.x * 2.4;
        float cylSin = sin(phase);
        float cylCrest = pow(max(0.0, cos(phase)), 8.0);

        float refractAmp = (0.0015 + 0.022 * pow(rawWing, 1.4)) * onset * uIntensity * motionBoost;
        float outwardWake = sideSign * pow(rawWing, 1.85) * 0.018 * onset * uIntensity * motionBoost;
        refractedUv.x += cylSin * refractAmp - outwardWake;
        refractedUv.y += (vUv.y - 0.5) * cylSin * refractAmp * 0.22;

        chromaSpread = sideSign * (0.0012 + 0.012 * pow(rawWing, 1.55)) * onset * uIntensity * motionBoost;
        ribGlint = cylCrest * smoothstep(0.14, 0.60, rawWing) * (1.0 - smoothstep(0.82, 1.0, rawWing)) * uIntensity;
      } else if (uMode < 1.5) {
        float streakPull = sideSign * pow(rawWing, 1.65) * 0.034 * uIntensity * motionBoost;
        refractedUv.x -= streakPull;
        refractedUv.y += (vUv.y - 0.5) * pow(rawWing, 2.0) * 0.026 * uIntensity;
        chromaSpread = sideSign * (0.0025 + 0.015 * pow(rawWing, 1.45)) * uIntensity * motionBoost;
        blurLevel = clamp(pow(rawWing, 0.68) * 1.12 * uIntensity * motionBoost, 0.0, 1.0);
      } else {
        float t = uTime * 0.6;
        float wave1 = sin(vUv.y * 28.0 + anx * 20.0 - t) * cos(vUv.y * 16.0 - anx * 24.0 + t * 0.7);
        float wave2 = sin(vUv.y * 56.0 - anx * 38.0 + t * 1.15);
        float amp = (0.004 + 0.024 * pow(rawWing, 1.3)) * uIntensity * motionBoost;
        refractedUv.x += (wave1 * 0.7 + wave2 * 0.3) * amp;
        refractedUv.y += (wave1 * 0.45 - wave2 * 0.35) * amp * 0.8;
        chromaSpread = sideSign * (0.002 + 0.010 * pow(rawWing, 1.55)) * uIntensity;
        ribGlint = max(0.0, wave1 * wave2) * 0.6 * smoothstep(0.12, 0.7, rawWing) * uIntensity;
      }

      vec4 sampR = samplePyramid(refractedUv - vec2(chromaSpread, 0.0), blurLevel);
      vec4 sampG = samplePyramid(refractedUv, blurLevel);
      vec4 sampB = samplePyramid(refractedUv + vec2(chromaSpread * 1.18, 0.0), blurLevel);

      vec3 opticalCol = vec3(sampR.r, sampG.g, sampB.b);
      float refractedPresence = clamp(max(cardField, max(sampR.a, max(sampG.a, sampB.a))), 0.0, 1.0);

      vec3 glintTint = uIsLight > 0.5 ? vec3(1.0) : vec3(0.78, 0.86, 1.0);
      opticalCol += glintTint * ribGlint * sampG.a * (uIsLight > 0.5 ? 0.16 : 0.24);

      float outerDissolve = smoothstep(0.60, 0.99, rawWing) * clamp(uIntensity, 0.0, 1.25);
      vec3 blended = mix(opticalCol, cleanBg, clamp(outerDissolve * 0.84, 0.0, 0.94));
      vec3 finalCol = mix(cleanBg, blended, smoothstep(0.0, 0.18, refractedPresence));

      gl_FragColor = vec4(clamp(finalCol + grain, 0.0, 1.0), 1.0);
    }
    `;

    const OPTICS_MODE_INDEX = {
      prismatic: 0,
      anamorphic: 1,
      frost: 2
    };

    function buildPrismWingCarousel(root, initialConfig) {
      let cfg = { ...initialConfig };
      const stageEl = root.querySelector('.pw-stage');
      const glHost = root.querySelector('.pw-gl');
      const fallbackHost = root.querySelector('.pw-fallback');
      const liveEl = root.querySelector('.pw-live');
      const titleEl = root.querySelector('.pw-meta__title');
      const tagEl = root.querySelector('.pw-meta__tag');

      const reducedMotionQuery =
        typeof window !== 'undefined' && window.matchMedia
          ? window.matchMedia('(prefers-reduced-motion: reduce)')
          : { matches: false };
      let reducedMotion = reducedMotionQuery.matches;

      let destroyed = false;
      let currentPos = 0;
      let targetPos = 0;
      let velocity = 0;
      let travelDir = 1;
      let simTime = 0;
      let stepTimer = 0;
      let lastAnnouncedIdx = 0;
      let userInitiatedMove = false;
      let isHovered = false;
      let isKeyboardFocus = false;
      let isDragging = false;
      let dragStartX = 0;
      let dragStartPos = 0;
      let dragDirAnchor = 0;
      let dragMoved = false;
      let pointerNorm = [0, 0];
      let smoothPointer = [0, 0];
      let wheelLockUntil = 0;
      let manualPlayOverride = null;
      let tween = { active: false, from: 0, to: 0, v0: 0, elapsed: 0, duration: 0.759999 };

      function startStepTween(nextTarget) {
        targetPos = nextTarget;
        if (reducedMotion) {
          currentPos = targetPos;
          velocity = 0;
          tween.active = false;
          return;
        }
        const dist = Math.abs(targetPos - currentPos);
        if (dist < 0.0005) {
          currentPos = targetPos;
          velocity = 0;
          tween.active = false;
          return;
        }
        const dur = Math.min(1.04999, Math.max(0.460001, 0.760001 * Math.pow(Math.max(0.25, dist), 0.340001)));
        const maxV = (dist / dur) * 2.4;
        tween = {
          active: true,
          from: currentPos,
          to: targetPos,
          v0: Math.max(-maxV, Math.min(maxV, velocity)),
          elapsed: 0,
          duration: dur
        };
      }

      const isAutoplayActive = () => {
        if (cfg.preview) return true;
        if (reducedMotion) return false;
        return manualPlayOverride !== null ? manualPlayOverride : Boolean(cfg.autoplay);
      };

      function syncHud(settled = false) {
        const slides = cfg.slides || [];
        if (!slides.length) return;
        const activeIdx = wrapIndex(Math.round(cfg.preview ? currentPos : targetPos), slides.length);
        const active = slides[activeIdx];

        if (titleEl && titleEl.textContent !== active.title) titleEl.textContent = active.title;
        if (tagEl && tagEl.textContent !== active.tag) tagEl.textContent = active.tag;

        if (settled && userInitiatedMove && activeIdx !== lastAnnouncedIdx && liveEl) {
          lastAnnouncedIdx = activeIdx;
          liveEl.textContent = `Slide ${activeIdx + 1} of ${slides.length}: ${active.title}`;
        }

        if (root.hasAttribute('data-pw-fallback') && fallbackHost) {
          const fbCards = fallbackHost.querySelectorAll('.pw-fb-card');
          const offsets = [-1, 0, 1];
          fbCards.forEach((cardEl, slotIdx) => {
            const slide = slides[wrapIndex(activeIdx + offsets[slotIdx], slides.length)];
            const img = cardEl.querySelector('img');
            if (img && slide && img.getAttribute('src') !== slide.src) {
              img.setAttribute('src', slide.src);
            }
          });
        }
      }

      function stepBy(delta, fromUser = true) {
        if (cfg.preview) return;
        userInitiatedMove = userInitiatedMove || fromUser;
        travelDir = delta >= 0 ? 1 : -1;
        stepTimer = 0;
        startStepTween(Math.round(targetPos + delta));
        syncHud(reducedMotion);
        drawNow();
      }

      function goToIndex(idx, fromUser = true) {
        if (cfg.preview) return;
        const slides = cfg.slides || [];
        if (!slides.length) return;
        userInitiatedMove = userInitiatedMove || fromUser;
        const curMod = wrapIndex(Math.round(targetPos), slides.length);
        const diff = wrapDelta(idx, curMod, slides.length);
        if (diff !== 0) travelDir = diff > 0 ? 1 : -1;
        stepTimer = 0;
        startStepTween(Math.round(targetPos) + diff);
        syncHud(reducedMotion);
        drawNow();
      }

      const canvas = document.createElement('canvas');
      canvas.className = 'pw-canvas';
      canvas.setAttribute('aria-hidden', 'true');

      const glOpts = {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false
      };
      let gl = null;
      try {
        gl = canvas.getContext('webgl2', glOpts) || canvas.getContext('webgl', glOpts);
      } catch {
        gl = null;
      }

      if (!gl) {
        root.setAttribute('data-pw-fallback', 'true');
        root.dataset.pwReady = 'true';
        if (fallbackHost) {
          fallbackHost.innerHTML = [-1, 0, 1]
            .map((offset) => {
              const sl = cfg.slides[wrapIndex(offset, cfg.slides.length)];
              const mod = offset === 0 ? 'center' : offset < 0 ? 'left' : 'right';
              return `<figure class="pw-fb-card pw-fb-card--${mod}"><img src="${sl ? sl.src : ''}" alt="" draggable="false"></figure>`;
            })
            .join('');
        }
        syncHud(true);
        return {
          setConfig(next) {
            cfg = { ...next };
            manualPlayOverride = null;
            syncHud(false);
          },
          setTime(sec) {
            simTime = sec;
          },
          destroy() {
            destroyed = true;
          }
        };
      }

      glHost.replaceChildren(canvas);

      const anisoExt =
        gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic') ||
        gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
      const maxAniso = anisoExt ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;

      const progBg = createProgram(gl, QUAD_VS, BG_FS);
      const progCard = createProgram(gl, CARD_VS, CARD_FS);
      const progBlur = createProgram(gl, QUAD_VS, BLUR_FS);
      const progComp = createProgram(gl, QUAD_VS, COMPOSITE_FS);

      const fsQuadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, fsQuadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

      const cardQuadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, cardQuadBuf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-0.499999, -0.499999, 0.5, -0.500001, -0.499999, 0.5, -0.500001, 0.500001, 0.500001, -0.499999, 0.499999, 0.499999]),
        gl.STATIC_DRAW
      );

      function createFBO(w, h) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { fbo, tex, w, h };
      }

      function resizeFBO(target, w, h) {
        if (target && target.w === w && target.h === h) return target;
        if (target) {
          gl.deleteFramebuffer(target.fbo);
          gl.deleteTexture(target.tex);
        }
        return createFBO(w, h);
      }

      let fboScene = null;
      let fboBlurA = null;
      let fboBlurMid = null;
      let fboBlurWideTmp = null;
      let fboBlurWide = null;

      const textureCache = new Map();
      let slideRecords = [];

      function checkReady() {
        if (destroyed) return;
        if (slideRecords.length > 0 && slideRecords.every((r) => r.settled)) {
          root.dataset.pwReady = 'true';
        }
      }

      function acquireSlideRecord(sl) {
        let cached = textureCache.get(sl.src);
        if (!cached) {
          const tex = gl.createTexture();
          const groundRgb = hexToRgb01(sl.ground);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          const px = new Uint8Array([
            Math.round(groundRgb[0] * 255),
            Math.round(groundRgb[1] * 255),
            Math.round(groundRgb[2] * 255),
            255
          ]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

          const entry = { tex, settled: false, width: 0, height: 0 };
          textureCache.set(sl.src, entry);

          const img = new Image();
          if (/^https?:\/\//i.test(sl.src)) img.crossOrigin = 'anonymous';
          img.decoding = 'async';
          img.onload = () => {
            if (destroyed) return;
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            entry.width = img.width;
            entry.height = img.height;
            const isPot = (v) => (v & (v - 1)) === 0;
            const canMip =
              (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) ||
              (isPot(img.width) && isPot(img.height));
            if (canMip) {
              gl.generateMipmap(gl.TEXTURE_2D);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
              if (anisoExt && maxAniso > 1) {
                gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
              }
            }
            entry.settled = true;
            checkReady();
            drawNow();
          };
          img.onerror = () => {
            if (destroyed) return;
            entry.settled = true;
            checkReady();
          };
          img.src = sl.src;
          cached = entry;
        }

        return {
          ...sl,
          tex: cached.tex,
          get settled() {
            return cached.settled;
          },
          get texAspect() {
            return cached.width && cached.height ? cached.width / cached.height : 1;
          },
          groundRgb: hexToRgb01(sl.ground),
          accentRgb: hexToRgb01(sl.accent),
          // Editorial artwork is shown whole (contain); everything else fills the card (cover).
          fit: sl.isEditorial ? 0.99999 : 0.0
        };
      }

      function syncSlides() {
        slideRecords = (cfg.slides || []).map(acquireSlideRecord);
        checkReady();
      }

      let width = 2;
      let height = 2;
      let viewportDirty = true;
      const uniformLocations = new Map();
      function uniformLocation(program, name) {
        let locations = uniformLocations.get(program);
        if (!locations) {
          locations = new Map();
          uniformLocations.set(program, locations);
        }
        if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
        return locations.get(name);
      }

      function syncViewport() {
        const rect = stageEl.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.25) * 0.85;
        const fallbackW = cfg.viewportWidth || 1280;
        const fallbackH = cfg.viewportHeight || 800;
        const cssW = rect.width > 2 ? rect.width : fallbackW;
        const cssH = rect.height > 2 ? rect.height : fallbackH;
        const nextW = Math.max(2, Math.round(cssW * dpr));
        const nextH = Math.max(2, Math.round(cssH * dpr));
        if (nextW !== width || nextH !== height || !fboScene) {
          width = nextW;
          height = nextH;
          canvas.width = width;
          canvas.height = height;

          fboScene = resizeFBO(fboScene, width, height);
          const halfW = Math.max(2, Math.round(width * 0.500001));
          const halfH = Math.max(2, Math.round(height * 0.500001));
          const qtrW = Math.max(2, Math.round(width * 0.28));
          const qtrH = Math.max(2, Math.round(height * 0.279999));
          fboBlurA = resizeFBO(fboBlurA, halfW, halfH);
          fboBlurMid = resizeFBO(fboBlurMid, halfW, halfH);
          fboBlurWideTmp = resizeFBO(fboBlurWideTmp, qtrW, qtrH);
          fboBlurWide = resizeFBO(fboBlurWide, qtrW, qtrH);
        }
      }

      function bindQuad(prog, buf) {
        gl.useProgram(prog);
        const loc = gl.getAttribLocation(prog, 'aPos');
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      }

      function runBlurPass(srcTex, dstFbo, dx, dy, boostBokeh) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo.fbo);
        gl.viewport(0, 0, dstFbo.w, dstFbo.h);
        bindQuad(progBlur, fsQuadBuf);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, srcTex);
        gl.uniform1i(uniformLocation(progBlur, 'uTex'), 0);
        gl.uniform2f(uniformLocation(progBlur, 'uDir'), dx, dy);
        gl.uniform1f(uniformLocation(progBlur, 'uBoostBokeh'), boostBokeh ? 0.99999 : 0.0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      function drawNow() {
        if (destroyed || !gl || !slideRecords.length) return;
        if (viewportDirty) {
          syncViewport();
          viewportDirty = false;
        }

        const aspect = width / height;
        const bgRgb = hexToRgb01(cfg.background);
        const bgLuma = bgRgb[0] * 0.299 + bgRgb[1] * 0.586999 + bgRgb[2] * 0.114001;
        const isLight = bgLuma > 0.52 ? 1.00001 : 0.0;

        const fovRad = (CAMERA_FOV_DEG * Math.PI) / 180;
        const halfViewH = Math.tan(fovRad * 0.5) * CAMERA_Z;
        const halfViewW = halfViewH * aspect;

        const cardAspect = cfg.cardAspect;
        const maxSpanW = halfViewW * 1.99999 * 0.849999;
        const baseSpanFactor = 1.44999 + cfg.wingSpread * 1.95001;
        // Narrow (phone) stages keep the same world-space card, which reads tiny on a
        // short viewport; scale it up smoothly below ~1.55 aspect (16:9 desktop stays 1).
        const compactScale = 1 + Math.min(0.75, Math.max(0, (1.55 - aspect) * 2.2));
        const heightCap = aspect < 1.55 ? 0.92 : 0.84;
        const idealCardH = Math.min(halfViewH * heightCap, maxSpanW / (cardAspect * baseSpanFactor)) * cfg.cardScale * compactScale;
        const idealCardW = idealCardH * cardAspect;
        const cornerRadius = Math.min(idealCardW, idealCardH) * cfg.cardRadius;

        const proj = mat4Perspective(fovRad, aspect, 0.2, 20.0001);
        // The stage keeps a 16:9 box while the cards sit centered in it, leaving a
        // large gap under the section heading on desktop; lift the fan on wide stages
        // only (compact phone stages already fill the height).
        const liftY = halfViewH * 0.23 * smoothstepJS(1.45, 1.78, aspect);

        const visible = [];
        for (let i = 0; i < slideRecords.length; i++) {
          const d = wrapDelta(i, currentPos, slideRecords.length);
          if (Math.abs(d) < 2.95001) {
            const pose = computeCardPose(d, idealCardW, idealCardH, {
              wingSpread: cfg.wingSpread,
              wingTilt: cfg.wingTilt,
              travelDir,
              reducedMotion: reducedMotion && !cfg.preview,
              pointer: smoothPointer,
              liftY
            });
            if (pose.opacity > 0.00499999) {
              visible.push({ slide: slideRecords[i], index: i, d, pose });
            }
          }
        }
        visible.sort((a, b) => a.pose.z - b.pose.z);

        const centerIdx = wrapIndex(Math.round(currentPos), slideRecords.length);
        const leftIdx = wrapIndex(centerIdx - 1, slideRecords.length);
        const rightIdx = wrapIndex(centerIdx + 1, slideRecords.length);
        const leftAccent = slideRecords[leftIdx].accentRgb;
        const centerAccent = slideRecords[centerIdx].accentRgb;
        const rightAccent = slideRecords[rightIdx].accentRgb;

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene.fbo);
        gl.viewport(0, 0, fboScene.w, fboScene.h);
        gl.disable(gl.BLEND);

        bindQuad(progBg, fsQuadBuf);
        gl.uniform3fv(uniformLocation(progBg, 'uBg'), bgRgb);
        gl.uniform3fv(uniformLocation(progBg, 'uLeftAccent'), leftAccent);
        gl.uniform3fv(uniformLocation(progBg, 'uCenterAccent'), centerAccent);
        gl.uniform3fv(uniformLocation(progBg, 'uRightAccent'), rightAccent);
        gl.uniform1f(uniformLocation(progBg, 'uAspect'), aspect);
        gl.uniform1f(uniformLocation(progBg, 'uIsLight'), isLight);
        gl.uniform1f(uniformLocation(progBg, 'uAmbientGlow'), cfg.ambientGlow);
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        gl.enable(gl.BLEND);
        bindQuad(progCard, cardQuadBuf);

        for (const item of visible) {
          const { slide, pose } = item;

          gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
          const shadowPad = 1.56001;
          const shadowQuadW = pose.w * shadowPad;
          const shadowQuadH = pose.h * shadowPad;
          const shadowModel = mat4Model(
            pose.x * 1.01001,
            pose.y - idealCardH * 0.0350001,
            pose.z - CAMERA_Z - 0.0399999,
            pose.rotY * 0.92,
            pose.rotX,
            0,
            shadowQuadW,
            shadowQuadH
          );
          const shadowMvp = mat4Mul(proj, shadowModel);
          gl.uniformMatrix4fv(uniformLocation(progCard, 'uMVP'), false, shadowMvp);
          gl.uniform2f(uniformLocation(progCard, 'uQuadSize'), shadowQuadW, shadowQuadH);
          gl.uniform2f(uniformLocation(progCard, 'uCardSize'), pose.w, pose.h);
          gl.uniform1f(uniformLocation(progCard, 'uRadius'), cornerRadius);
          gl.uniform1f(uniformLocation(progCard, 'uOpacity'), pose.opacity * (isLight > 0.499999 ? 0.17 : 0.480001));
          gl.uniform1f(uniformLocation(progCard, 'uIsShadow'), 0.99999);
          gl.uniform1f(uniformLocation(progCard, 'uIsRim'), 0.0);
          gl.uniform1f(uniformLocation(progCard, 'uShadowSoftness'), idealCardH * 0.0949999);
          gl.drawArrays(gl.TRIANGLES, 0, 6);

          gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          const model = mat4Model(pose.x, pose.y, pose.z - CAMERA_Z, pose.rotY, pose.rotX, 0, pose.w, pose.h);
          const mvp = mat4Mul(proj, model);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, slide.tex);
          gl.uniform1i(uniformLocation(progCard, 'uTex'), 0);
          gl.uniformMatrix4fv(uniformLocation(progCard, 'uMVP'), false, mvp);
          gl.uniform2f(uniformLocation(progCard, 'uQuadSize'), pose.w, pose.h);
          gl.uniform2f(uniformLocation(progCard, 'uCardSize'), pose.w, pose.h);
          gl.uniform1f(uniformLocation(progCard, 'uRadius'), cornerRadius);
          gl.uniform1f(uniformLocation(progCard, 'uOpacity'), pose.opacity);
          gl.uniform1f(uniformLocation(progCard, 'uCardAspect'), cardAspect);
          gl.uniform1f(uniformLocation(progCard, 'uTexAspect'), slide.texAspect);
          gl.uniform1f(uniformLocation(progCard, 'uFit'), slide.fit);
          gl.uniform3fv(uniformLocation(progCard, 'uGround'), slide.groundRgb);
          gl.uniform3fv(uniformLocation(progCard, 'uAccent'), slide.accentRgb);
          gl.uniform1f(uniformLocation(progCard, 'uTurnGlow'), pose.turnGlow);
          gl.uniform1f(uniformLocation(progCard, 'uDim'), pose.dim);
          gl.uniform1f(uniformLocation(progCard, 'uIsShadow'), 0.0);
          gl.uniform1f(uniformLocation(progCard, 'uIsRim'), 0.0);
          gl.drawArrays(gl.TRIANGLES, 0, 6);

          if (Math.abs(pose.rotY) > 0.05 && pose.rimW > 0.000500001) {
            const edgeSign = pose.rotY < 0 ? 1 : -1;
            const cosY = Math.cos(pose.rotY);
            const sinY = Math.sin(pose.rotY);
            const rimW = pose.rimW;
            const rimH = Math.max(rimW, pose.h - cornerRadius * 0.55);
            const edgeOffset = pose.w * 0.496001;
            const rimX = pose.x + edgeSign * edgeOffset * cosY;
            const rimZ = pose.z - edgeSign * edgeOffset * sinY;
            const rimRotY = pose.rotY + edgeSign * (Math.PI * 0.499999);
            const rimModel = mat4Model(rimX, pose.y, rimZ - CAMERA_Z, rimRotY, pose.rotX, 0, rimW, rimH);
            const rimMvp = mat4Mul(proj, rimModel);
            gl.uniformMatrix4fv(uniformLocation(progCard, 'uMVP'), false, rimMvp);
            gl.uniform2f(uniformLocation(progCard, 'uQuadSize'), rimW, rimH);
            gl.uniform2f(uniformLocation(progCard, 'uCardSize'), rimW, rimH);
            gl.uniform1f(uniformLocation(progCard, 'uIsRim'), 0.99999);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
          }
        }

        gl.disable(gl.BLEND);

        runBlurPass(fboScene.tex, fboBlurA, 1.39999 / fboBlurA.w, 0.0, true);
        runBlurPass(fboBlurA.tex, fboBlurMid, 0.0, 1.0 / fboBlurMid.h, false);
        runBlurPass(fboBlurMid.tex, fboBlurWideTmp, 3.1 / fboBlurWideTmp.w, 0.0, true);
        runBlurPass(fboBlurWideTmp.tex, fboBlurWide, 2.00001 / fboBlurWide.w, 0.68 / fboBlurWide.h, false);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, width, height);
        bindQuad(progComp, fsQuadBuf);

        const heroProjectedHalfW = (idealCardW * 0.499999) / halfViewW;
        const outerWingSpan = cfg.wingSpread + 0.499999 * (cfg.wingSpread / 0.76) + 0.459999;
        const stackProjectedOuterW = Math.min(0.959999, (idealCardW * outerWingSpan) / halfViewW);
        const motionNorm = Math.min(1.00001, Math.abs(velocity) * 0.350001);
        const modeIdx = OPTICS_MODE_INDEX[cfg.opticsMode] ?? 0;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboScene.tex);
        gl.uniform1i(uniformLocation(progComp, 'uSharp'), 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, fboBlurMid.tex);
        gl.uniform1i(uniformLocation(progComp, 'uBlurMid'), 1);

        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, fboBlurWide.tex);
        gl.uniform1i(uniformLocation(progComp, 'uBlurWide'), 2);

        gl.uniform3fv(uniformLocation(progComp, 'uBg'), bgRgb);
        gl.uniform3fv(uniformLocation(progComp, 'uLeftAccent'), leftAccent);
        gl.uniform3fv(uniformLocation(progComp, 'uCenterAccent'), centerAccent);
        gl.uniform3fv(uniformLocation(progComp, 'uRightAccent'), rightAccent);
        gl.uniform1f(uniformLocation(progComp, 'uAspect'), aspect);
        gl.uniform1f(uniformLocation(progComp, 'uHeroHalfW'), heroProjectedHalfW);
        gl.uniform1f(uniformLocation(progComp, 'uStackOuterW'), stackProjectedOuterW);
        gl.uniform1f(uniformLocation(progComp, 'uIntensity'), cfg.lateralIntensity * (aspect < 1.55 ? 0.55 : 1));
        gl.uniform1f(uniformLocation(progComp, 'uWingReach'), cfg.wingReach);
        gl.uniform1f(uniformLocation(progComp, 'uAmbientGlow'), cfg.ambientGlow);
        gl.uniform1f(uniformLocation(progComp, 'uMode'), modeIdx);
        gl.uniform1f(uniformLocation(progComp, 'uTime'), reducedMotion && !cfg.preview ? 0 : simTime);
        gl.uniform1f(uniformLocation(progComp, 'uMotion'), motionNorm);
        gl.uniform2f(uniformLocation(progComp, 'uPointer'), smoothPointer[0], smoothPointer[1]);
        gl.uniform2f(uniformLocation(progComp, 'uResolution'), width, height);
        gl.uniform1f(uniformLocation(progComp, 'uIsLight'), isLight);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      let rafId = 0;
      let stageVisible = true;
      if (typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver((entries) => { stageVisible = entries[0]?.isIntersecting ?? true; }, { threshold: 0.02 }).observe(stageEl);
      }
      let lastNow = typeof performance !== 'undefined' ? performance.now() : 0;

      function tick(now) {
        if (destroyed) return;
        const dt = Math.min(0.0499999, Math.max(0.0, (now - lastNow) * 0.001000001));
        lastNow = now;
        simTime += dt;

        if (cfg.preview) {
          const step = previewTimeline(simTime);
          currentPos = step.position;
          targetPos = Math.round(step.position);
          velocity = step.velocity;
          travelDir = step.dir;
        } else {
          if (isAutoplayActive() && !isDragging && !isHovered && !isKeyboardFocus && !tween.active && dt > 0) {
            stepTimer += dt;
            if (stepTimer >= cfg.interval) {
              stepTimer = 0;
              travelDir = 1;
              startStepTween(Math.round(targetPos) + 1);
              syncHud(false);
            }
          }

          if (!isDragging) {
            if (reducedMotion) {
              currentPos = targetPos;
              velocity = 0;
              tween.active = false;
            } else if (tween.active && dt > 0) {
              tween.elapsed += dt;
              if (tween.elapsed >= tween.duration) {
                currentPos = tween.to;
                targetPos = tween.to;
                velocity = 0;
                tween.active = false;
                syncHud(true);
              } else {
                const u = tween.elapsed / tween.duration;
                const span = tween.to - tween.from;
                if (Math.abs(tween.v0) < 0.0249999) {
                  currentPos = tween.from + span * quinticInOut(u);
                  velocity = (span * quinticDeriv(u)) / tween.duration;
                } else {
                  const u2 = u * u;
                  const u3 = u2 * u;
                  const h00 = 2 * u3 - 3 * u2 + 1;
                  const h10 = u3 - 2 * u2 + u;
                  const h01 = -2 * u3 + 3 * u2;
                  const dh00 = 6 * u2 - 6 * u;
                  const dh10 = 3 * u2 - 4 * u + 1;
                  const dh01 = -6 * u2 + 6 * u;
                  const m0 = tween.v0 * tween.duration;
                  currentPos = h00 * tween.from + h10 * m0 + h01 * tween.to;
                  velocity = (dh00 * tween.from + dh10 * m0 + dh01 * tween.to) / tween.duration;
                }
              }
            }
          }

          smoothPointer[0] += (pointerNorm[0] - smoothPointer[0]) * Math.min(1, dt * 8);
          smoothPointer[1] += (pointerNorm[1] - smoothPointer[1]) * Math.min(1, dt * 8);
        }

        if (!stageVisible || document.hidden) { rafId = requestAnimationFrame(tick); return; }
        drawNow();
        rafId = requestAnimationFrame(tick);
      }

      function onPointerDown(e) {
        if (cfg.preview) return;
        if (e.button !== undefined && e.button !== 0) return;
        isDragging = true;
        isKeyboardFocus = false;
        tween.active = false;
        dragMoved = false;
        dragStartX = e.clientX;
        dragStartPos = currentPos;
        dragDirAnchor = currentPos;
        velocity = 0;
        stepTimer = 0;
        userInitiatedMove = true;
        root.classList.add('is-dragging');
        canvas.setPointerCapture?.(e.pointerId);
      }

      function onPointerMove(e) {
        if (cfg.preview || (!isDragging && !isHovered)) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerNorm[0] = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNorm[1] = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        }
        if (!isDragging) return;
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 6) dragMoved = true;
        const dragUnit = Math.max(120, rect.width * 0.219999);
        const prevPos = currentPos;
        currentPos = dragStartPos - dx / dragUnit;
        const delta = currentPos - prevPos;
        const dirDelta = currentPos - dragDirAnchor;
        if (Math.abs(dirDelta) > 0.0349999) {
          travelDir = dirDelta >= 0 ? 1 : -1;
          dragDirAnchor = currentPos;
        }
        velocity = delta * 36;
        targetPos = Math.round(currentPos);
        syncHud(false);
      }

      function onPointerUp(e) {
        if (!isDragging) return;
        isDragging = false;
        root.classList.remove('is-dragging');
        canvas.releasePointerCapture?.(e.pointerId);

        if (!dragMoved) {
          const rect = canvas.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
          if (nx < -0.219999) {
            stepBy(nx < -0.580001 ? -2 : -1, true);
          } else if (nx > 0.220001) {
            stepBy(nx > 0.579999 ? 2 : 1, true);
          }
          return;
        }

        const baseSlot = Math.round(dragStartPos);
        const totalDisp = currentPos - dragStartPos + velocity * 0.0699999;
        let nextSlot = Math.round(currentPos + velocity * 0.09);
        if (nextSlot === baseSlot && Math.abs(totalDisp) > 0.15) {
          nextSlot = baseSlot + (totalDisp > 0 ? 1 : -1);
        }
        if (Math.abs(nextSlot - currentPos) > 0.002) {
          travelDir = nextSlot >= currentPos ? 1 : -1;
        }
        stepTimer = 0;
        startStepTween(nextSlot);
        syncHud(false);
      }

      function onWheel(e) {
        if (cfg.preview || !cfg.wheel) return;
        const absX = Math.abs(e.deltaX);
        const absY = Math.abs(e.deltaY);
        if (absX < 8 && absY < 16) return;
        e.preventDefault();
        const now = performance.now();
        if (now < wheelLockUntil) return;
        wheelLockUntil = now + 240;
        const delta = (absX >= absY ? e.deltaX : e.deltaY) > 0 ? 1 : -1;
        stepBy(delta, true);
      }

      function onKeyDown(e) {
        if (cfg.preview) return;
        if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepBy(1, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepBy(-1, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          goToIndex(0, true);
        } else if (e.key === 'End') {
          e.preventDefault();
          goToIndex((cfg.slides?.length || 1) - 1, true);
        } else if (e.key === ' ' && e.target === root) {
          e.preventDefault();
          manualPlayOverride = !isAutoplayActive();
          stepTimer = 0;
          syncHud(false);
        }
      }

      const onReducedMotionChange = (ev) => {
        reducedMotion = ev.matches;
        syncHud(true);
        drawNow();
      };

      const onEnter = () => {
        isHovered = true;
      };
      const onLeave = () => {
        isHovered = false;
        pointerNorm = [0, 0];
      };
      const onFocusIn = (e) => {
        try {
          isKeyboardFocus = Boolean(e.target?.matches?.(':focus-visible'));
        } catch {
          isKeyboardFocus = false;
        }
      };
      const onFocusOut = (e) => {
        if (!root.contains(e.relatedTarget)) isKeyboardFocus = false;
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      stageEl.addEventListener('wheel', onWheel, { passive: false });
      root.addEventListener('keydown', onKeyDown);
      root.addEventListener('pointerenter', onEnter);
      root.addEventListener('pointerleave', onLeave);
      root.addEventListener('focusin', onFocusIn);
      root.addEventListener('focusout', onFocusOut);
      reducedMotionQuery.addEventListener?.('change', onReducedMotionChange);

      const resizeObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => {
              viewportDirty = true;
              syncViewport();
              viewportDirty = false;
              drawNow();
            })
          : null;
      resizeObserver?.observe(stageEl);

      syncSlides();
      syncHud(true);
      drawNow();
      lastNow = typeof performance !== 'undefined' ? performance.now() : 0;
      let loopStarted = false;
      const startLoop = () => { if (loopStarted || destroyed) return; loopStarted = true; rafId = requestAnimationFrame(tick); };
      stageEl.addEventListener('pointerdown', startLoop, { once: true });
      window.addEventListener('pointermove', startLoop, { once: true });
      window.addEventListener('pointerdown', startLoop, { once: true });
      window.addEventListener('wheel', startLoop, { once: true, passive: true });
      window.addEventListener('touchstart', startLoop, { once: true, passive: true });
      window.addEventListener('touchmove', startLoop, { once: true, passive: true });
      window.addEventListener('keydown', startLoop, { once: true });

      return {
        setConfig(next) {
          const prevAutoplay = cfg.autoplay;
          cfg = { ...next };
          if (cfg.autoplay !== prevAutoplay) {
            manualPlayOverride = null;
            stepTimer = 0;
            if (!cfg.autoplay && tween.active) {
              currentPos = Math.round(currentPos);
              targetPos = currentPos;
              velocity = 0;
              tween.active = false;
            }
          }
          syncSlides();
          syncHud(false);
          drawNow();
        },
        setTime(seconds) {
          simTime = seconds;
          lastNow = typeof performance !== 'undefined' ? performance.now() : 0;
          if (cfg.preview) {
            const step = previewTimeline(seconds);
            currentPos = step.position;
            targetPos = Math.round(step.position);
            velocity = step.velocity;
            travelDir = step.dir;
          }
          drawNow();
        },
        destroy() {
          destroyed = true;
          cancelAnimationFrame(rafId);
          resizeObserver?.disconnect();
          canvas.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          stageEl.removeEventListener('wheel', onWheel);
          root.removeEventListener('keydown', onKeyDown);
          root.removeEventListener('pointerenter', onEnter);
          root.removeEventListener('pointerleave', onLeave);
          root.removeEventListener('focusin', onFocusIn);
          root.removeEventListener('focusout', onFocusOut);
          reducedMotionQuery.removeEventListener?.('change', onReducedMotionChange);

          for (const entry of textureCache.values()) {
            gl.deleteTexture(entry.tex);
          }
          textureCache.clear();
          for (const fbo of [fboScene, fboBlurA, fboBlurMid, fboBlurWideTmp, fboBlurWide]) {
            if (fbo) {
              gl.deleteFramebuffer(fbo.fbo);
              gl.deleteTexture(fbo.tex);
            }
          }
          gl.deleteBuffer(fsQuadBuf);
          gl.deleteBuffer(cardQuadBuf);
          gl.deleteProgram(progBg);
          gl.deleteProgram(progCard);
          gl.deleteProgram(progBlur);
          gl.deleteProgram(progComp);
        }
      };
    }

    const root = __q('.pw-root');
    const carousel = buildPrismWingCarousel(root, {
      "slides": Array.isArray(slidesProp) && slidesProp.length ? slidesProp : [
        {
          "src": "/images/tools/prism-edge-slider/visor-cobalto-v20261029.webp",
          "title": "Cobalt Visor",
          "tag": "01 · Optical Portrait",
          "kind": "Generated Study",
          "ground": "#0162f5",
          "accent": "#007af8",
          "isEditorial": false
        },
        {
          "src": "/images/tools/tunnel-fold-slider/campo-marfil-v20261007.webp",
          "title": "Ivory Field 03",
          "tag": "02 · Editorial Series",
          "kind": "Editorial Graphic",
          "ground": "#e5e5e1",
          "accent": "#244bff",
          "isEditorial": true
        },
        {
          "src": "/images/tools/tunnel-fold-slider/retrato-rizos-v20261007.webp",
          "title": "Silver Portrait",
          "tag": "03 · Monochrome Study",
          "kind": "Generated Study",
          "ground": "#a29f9a",
          "accent": "#d4d1cb",
          "isEditorial": false
        },
        {
          "src": "/images/tools/tunnel-fold-slider/cobalto-aa-v20261007.webp",
          "title": "Cobalt Specimen Aa",
          "tag": "04 · Solid Typography",
          "kind": "Editorial Graphic",
          "ground": "#244bff",
          "accent": "#244bff",
          "isEditorial": true
        },
        {
          "src": "/images/tools/prism-edge-slider/mascara-plata-v20261029.webp",
          "title": "Chrome Mask",
          "tag": "05 · Specular Object",
          "kind": "Generated Study",
          "ground": "#a0a6ae",
          "accent": "#d3d6db",
          "isEditorial": false
        },
        {
          "src": "/images/tools/tunnel-fold-slider/orbita-puntos-v20261007.webp",
          "title": "Nine-Point Orbit",
          "tag": "06 · Editorial Geometry",
          "kind": "Editorial Graphic",
          "ground": "#e5e5e1",
          "accent": "#8a94a6",
          "isEditorial": true
        },
        {
          "src": "/images/tools/tunnel-fold-slider/silueta-azul-v20261007.webp",
          "title": "Azure Silhouette",
          "tag": "07 · Studio Contour",
          "kind": "Generated Study",
          "ground": "#1d3b8b",
          "accent": "#4f7cff",
          "isEditorial": false
        },
        {
          "src": "/images/tools/tunnel-fold-slider/noir-specimen-v20261007.webp",
          "title": "Noir Specimen 02",
          "tag": "08 · Grotesque Study",
          "kind": "Editorial Graphic",
          "ground": "#e5e5e1",
          "accent": "#9aa0b4",
          "isEditorial": true
        },
        {
          "src": "/images/tools/prism-edge-slider/perfil-naranja-v20261029.webp",
          "title": "Amber Profile",
          "tag": "09 · Warm Key Light",
          "kind": "Generated Study",
          "ground": "#24110b",
          "accent": "#ff6a1a",
          "isEditorial": false
        },
        {
          "src": "/images/tools/tunnel-fold-slider/modulo-monocromo-v20261007.webp",
          "title": "Monochrome Module",
          "tag": "10 · Geometric Rhythm",
          "kind": "Editorial Graphic",
          "ground": "#f2f0e6",
          "accent": "#c8c4b8",
          "isEditorial": true
        }
      ],
      "opticsMode": "prismatic",
      "lateralIntensity": 1.24,
      "wingReach": 1.8,
      "ambientGlow": 2,
      "cardScale": 1.25,
      "cardAspect": 0.8,
      "wingTilt": 1,
      "wingSpread": 0.76,
      "cardRadius": 0.056,
      "showChrome": true,
      "autoplay": true,
      "interval": 1.6,
      "wheel": false,
      "background": "#ffffff",
      "viewportWidth": 1920,
      "viewportHeight": 1080,
      "preview": false
    });
    return () => carousel.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the carousel engine is built once on mount from the initial slides
  }, []);

  return (
    <div ref={__root} className="pw-export-host">
      <div className="pw-frame" style={{ '--pw-width': '1920px', '--pw-height': '1080px', '--pw-corner': '0px', '--pw-bg': '#ffffff', '--pw-ink': '#141624', '--pw-muted': '#52576b' }}>
        <section className="pw-root" tabIndex="0" aria-roledescription="carousel" aria-label="Prism Wing Carousel">
          <div className="pw-stage">
            <div className="pw-gl" aria-hidden="true"></div>
            <div className="pw-fallback" aria-hidden="true"></div>
          </div>
          <p className="pw-live" role="status" aria-live="polite"></p>
        </section>
      </div>
    </div>
  );
}
