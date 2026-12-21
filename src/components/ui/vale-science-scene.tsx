"use client"

/* eslint-disable @next/next/no-img-element -- Decorative external painted layers from a fixed CDN; <img> keeps the parallax/CSS behavior faithful to the reference. */

import * as React from "react"
import { Atom, Leaf, Microscope } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * ValeScienceScene
 *
 * An interactive painted valley parallax scene adapted for the login left panel.
 * Keeps the original Vale painted layers + pointer parallax engine, but reframed
 * as a full-panel science-themed hero for the IPA learning platform.
 */

export const SITE = "https://kedhar-components.pages.dev/vale-waitlist-footer/"

// Painted layers, all 1536 x 1024 except the hiker and tufts (cut-outs).
// x and y are where the bottom-centre of a cut-out stands, as shares of the
// valley plate; h is its height as a share of the plate's height.
export const ART = {
  sky: "sky.webp",
  land: "land.webp",
  // y must stay 0.86: the canvas anchor uses the hiker's feet position.
  hiker: { src: "hiker.webp", w: 277, h: 720, x: 0.5, y: 0.86, hh: 0.22 },
  tufts: [
    { src: "tuft-0.webp", w: 425, h: 371, x: 0.1, y: 0.99, hh: 0.28, d: 0 },
    { src: "tuft-5.webp", w: 433, h: 325, x: 0.9, y: 0.99, hh: 0.26, d: 1.3 },
    { src: "tuft-1.webp", w: 415, h: 331, x: 0.3, y: 0.93, hh: 0.13, d: 2.1 },
    { src: "tuft-2.webp", w: 426, h: 370, x: 0.6, y: 0.885, hh: 0.09, d: 0.6 },
  ],
}

const INK = "#1B6463"
const CARD_TEXT = "#202938"
const CARD_MUTED = "#737A80"

const CSS = `
.vwf-root{position:relative;width:100%;height:100%;min-height:100%;overflow:hidden;isolation:isolate;container-type:size;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:var(--vwf-text);-webkit-font-smoothing:antialiased;background:#dce8d8}
.vwf-root *{box-sizing:border-box}
.vwf-root img{max-width:none;display:block;user-select:none;-webkit-user-drag:none;pointer-events:none}
.vwf-scene{position:absolute;inset:0;overflow:hidden}
.vwf-build{position:absolute;inset:0;opacity:0;transform:translateY(18px) scale(1.03);filter:blur(6px);transition:opacity 1.2s cubic-bezier(.22,.7,.2,1),transform 1.6s cubic-bezier(.22,.7,.2,1),filter 1.2s cubic-bezier(.22,.7,.2,1)}
.vwf-root[data-in] .vwf-build{opacity:1;transform:none;filter:none}
/* Canvas covers the full panel. Anchored to bottom so the valley floor/hiker stay visible. */
.vwf-canvas{position:absolute;left:50%;bottom:-1%;width:max(100cqw,165cqh);aspect-ratio:3/2;transform:translateX(-50%)}
@container (max-aspect-ratio: 4/5){
  .vwf-canvas{width:max(140cqw,190cqh);bottom:-2%;transform:translateX(-50%)}
}
.vwf-par{position:absolute;inset:0;will-change:transform}
.vwf-sky{transform:translate3d(calc(var(--vx,0)*-5px),calc(var(--vy,0)*-3px),0)}
.vwf-land{transform:translate3d(calc(var(--vx,0)*-11px),calc(var(--vy,0)*-6px),0)}
.vwf-hikerpar{transform:translate3d(calc(var(--vx,0)*-19px),calc(var(--vy,0)*-9px),0)}
.vwf-grass{transform:translate3d(calc(var(--vx,0)*-30px),calc(var(--vy,0)*-12px),0)}
.vwf-skyimg{position:absolute;left:-10%;top:-4%;width:120%;height:76%;object-fit:cover;object-position:50% 65%;animation:vwf-drift 46s ease-in-out infinite alternate}
.vwf-landimg{position:absolute;left:-2%;top:-2%;width:104%;height:104%;object-fit:cover}
.vwf-mist{position:absolute;left:8%;top:30%;width:70%;height:16%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.55),rgba(255,255,255,0));filter:blur(8px);animation:vwf-mist 28s ease-in-out infinite alternate}
.vwf-mist.vwf-m2{left:40%;top:38%;width:56%;height:10%;opacity:.7;animation-duration:36s;animation-direction:alternate-reverse}
.vwf-cut{position:absolute;transform:translate(-50%,-100%)}
.vwf-cut img{width:100%;height:100%}
.vwf-hiker{opacity:0;transition:opacity 1s ease .55s}
.vwf-root[data-in] .vwf-hiker{opacity:1}
.vwf-hikerin{position:absolute;inset:0;transform:translateY(10%);transition:transform 1.4s cubic-bezier(.22,.7,.2,1) .55s}
.vwf-root[data-in] .vwf-hikerin{transform:none}
.vwf-shadow{position:absolute;left:8%;right:-20%;bottom:-3%;height:9%;border-radius:50%;background:radial-gradient(closest-side,rgba(28,44,18,.55),rgba(28,44,18,0));transform:translateX(6%)}
.vwf-tuft img{transform-origin:50% 100%;animation:vwf-sway 5.5s ease-in-out infinite alternate}
@keyframes vwf-drift{from{transform:translateX(-3%)}to{transform:translateX(3%)}}
@keyframes vwf-mist{from{transform:translateX(-6%)}to{transform:translateX(8%)}}
@keyframes vwf-sway{from{transform:rotate(-1.6deg) skewX(-1deg)}to{transform:rotate(1.8deg) skewX(1.2deg)}}
/* Soft top/bottom readability veils */
.vwf-veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to bottom,rgba(15,20,16,.18) 0%,rgba(15,20,16,.02) 28%,rgba(15,20,16,.0) 45%,rgba(15,20,16,.18) 100%)}
/* Glass card */
.vwf-cardwrap{position:absolute;left:28px;top:28px;right:28px;z-index:2;display:flex;justify-content:flex-start}
.vwf-card{max-width:420px;border-radius:24px;padding:22px 22px 18px;background:linear-gradient(180deg,rgba(255,255,255,.82),rgba(255,255,255,.62));-webkit-backdrop-filter:blur(16px) saturate(1.25);backdrop-filter:blur(16px) saturate(1.25);border:1px solid rgba(255,255,255,.75);box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 20px 44px -24px rgba(16,30,12,.45);opacity:0;transform:translateY(16px);transition:opacity .8s cubic-bezier(.22,.7,.2,1) .35s,transform 1s cubic-bezier(.22,.7,.2,1) .35s}
.vwf-root[data-in] .vwf-card{opacity:1;transform:none}
.vwf-badge{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;background:rgba(15,20,16,.07);border:1px solid rgba(15,20,16,.08);color:var(--vwf-ink);font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.vwf-badge svg{width:14px;height:14px;flex:none}
.vwf-h{margin:14px 0 0;font-size:30px;line-height:1.12;font-weight:600;letter-spacing:-.025em;color:var(--vwf-text);text-wrap:balance}
.vwf-h em{font-family:ui-serif,Georgia,'Times New Roman',serif;font-style:italic;font-weight:500;letter-spacing:0}
.vwf-p{margin:10px 0 0;font-size:14px;line-height:1.65;color:var(--vwf-muted);max-width:340px}
.vwf-tags{margin-top:16px;display:flex;flex-wrap:wrap;gap:8px}
.vwf-tag{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.72);border:1px solid rgba(229,220,211,.9);color:#202938;font-size:12px;font-weight:500;box-shadow:0 1px 2px rgba(32,41,56,.06)}
.vwf-tag svg{width:13px;height:13px;flex:none}
.vwf-tag--bio{background:rgba(31,153,77,.08);border-color:rgba(31,153,77,.22);color:#1a7a42}
.vwf-tag--bio svg{color:#1F994D}
.vwf-tag--phys{background:rgba(212,130,12,.08);border-color:rgba(212,130,12,.24);color:#a86409}
.vwf-tag--phys svg{color:#D4820C}
.vwf-tag--chem{background:rgba(49,109,225,.08);border-color:rgba(49,109,225,.22);color:#2a5ec4}
.vwf-tag--chem svg{color:#316DE1}
.vwf-foot{position:absolute;left:28px;right:28px;bottom:24px;z-index:2;display:flex;align-items:flex-end;justify-content:space-between;gap:16px;opacity:0;transform:translateY(10px);transition:opacity .8s ease .7s,transform .9s cubic-bezier(.22,.7,.2,1) .7s}
.vwf-root[data-in] .vwf-foot{opacity:1;transform:none}
.vwf-footnote{font-size:12px;line-height:1.5;color:rgba(255,255,255,.9);text-shadow:0 1px 10px rgba(10,20,10,.35);max-width:260px}
.vwf-footmark{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:999px;background:rgba(32,41,56,.28);border:1px solid rgba(255,255,255,.18);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#f4f7f4;font-size:12px;font-weight:500}
.vwf-footmark span{width:6px;height:6px;border-radius:50%;background:#98CCD0;box-shadow:0 0 0 4px rgba(152,204,208,.22)}
@container (max-width: 520px){
  .vwf-cardwrap{left:18px;right:18px;top:18px}
  .vwf-card{max-width:none;padding:18px 18px 16px}
  .vwf-h{font-size:24px}
  .vwf-p{font-size:13px;max-width:none}
  .vwf-foot{left:18px;right:18px;bottom:18px}
  .vwf-footnote{display:none}
}
@container (max-height: 520px){
  .vwf-cardwrap{top:16px;left:16px;right:16px}
  .vwf-card{padding:16px}
  .vwf-h{font-size:24px;margin-top:10px}
  .vwf-p{margin-top:8px}
  .vwf-tags{margin-top:12px}
  .vwf-foot{display:none}
}
@container (max-height: 260px){
  .vwf-cardwrap{top:14px;left:14px;right:14px}
  .vwf-card{padding:14px 16px;max-width:340px}
  .vwf-h{font-size:20px;margin-top:8px}
  .vwf-p{display:none}
  .vwf-tags{margin-top:10px}
  .vwf-foot{display:none}
}
@media (prefers-reduced-motion:reduce){
  .vwf-skyimg,.vwf-mist,.vwf-tuft img{animation:none}
  .vwf-build,.vwf-card,.vwf-hikerin,.vwf-hiker,.vwf-foot{transform:none;filter:none;transition:opacity .4s ease}
  .vwf-par{transform:none !important}
}
`

export type ValeScienceSceneProps = {
  className?: string
}

function cutStyle(c: { w: number; h: number; x: number; y: number; hh: number }) {
  return {
    left: c.x * 100 + "%",
    top: c.y * 100 + "%",
    height: c.hh * 100 + "%",
    aspectRatio: c.w + " / " + c.h,
  } as React.CSSProperties
}

export default function ValeScienceScene({ className }: ValeScienceSceneProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = React.useState(false)

  // Trigger entrance animation immediately on mount (slight delay for paint).
  React.useEffect(() => {
    const t = window.setTimeout(() => setInView(true), 60)
    return () => window.clearTimeout(t)
  }, [])

  // Pointer parallax: lerped toward the pointer, written as two CSS variables.
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    let raf = 0
    let tx = 0
    let ty = 0
    let x = 0
    let y = 0
    let left = 0
    let top = 0
    let w = 1
    let h = 1

    const tick = () => {
      x += (tx - x) * 0.06
      y += (ty - y) * 0.06
      el.style.setProperty("--vx", x.toFixed(4))
      el.style.setProperty("--vy", y.toFixed(4))
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.0005 ? requestAnimationFrame(tick) : 0
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const readRect = () => {
      const r = el.getBoundingClientRect()
      left = r.left
      top = r.top
      w = r.width || 1
      h = r.height || 1
    }

    const ro = new ResizeObserver(() => readRect())
    ro.observe(el)
    readRect()

    const move = (e: PointerEvent) => {
      if (mq.matches || e.pointerType === "touch") return
      tx = Math.max(-1, Math.min(1, ((e.clientX - left) / w) * 2 - 1))
      ty = Math.max(-1, Math.min(1, ((e.clientY - top) / h) * 2 - 1))
      kick()
    }

    const leave = () => {
      tx = 0
      ty = 0
      kick()
    }

    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])

  const url = (p: string) => (/^(https?:|data:|\/)/.test(p) ? p : SITE + p)

  return (
    <div
      ref={rootRef}
      className={cn("vwf-root", className)}
      data-in={inView ? "" : undefined}
      aria-label="Ilustrasi lembah alami untuk platform belajar IPA"
      style={
        {
          "--vwf-ink": INK,
          "--vwf-text": CARD_TEXT,
          "--vwf-muted": CARD_MUTED,
        } as React.CSSProperties
      }
    >
      <style>{CSS}</style>

      <div className="vwf-scene" aria-hidden="true">
        <div className="vwf-build">
          <div className="vwf-canvas">
            <div className="vwf-par vwf-sky">
              <img className="vwf-skyimg" src={url(ART.sky)} alt="" width={1536} height={1024} decoding="async" />
            </div>
            <div className="vwf-par vwf-land">
              <img className="vwf-landimg" src={url(ART.land)} alt="" width={1536} height={1024} decoding="async" />
              <span className="vwf-mist" />
              <span className="vwf-mist vwf-m2" />
            </div>
            <div className="vwf-par vwf-hikerpar">
              <div className="vwf-cut vwf-hiker" style={cutStyle(ART.hiker)}>
                <div className="vwf-hikerin">
                  <span className="vwf-shadow" />
                  <img
                    src={url(ART.hiker.src)}
                    alt=""
                    width={ART.hiker.w}
                    height={ART.hiker.h}
                    decoding="async"
                    style={{ position: "relative" }}
                  />
                </div>
              </div>
            </div>
            <div className="vwf-par vwf-grass">
              {ART.tufts.map((t, i) => (
                <div key={i} className="vwf-cut vwf-tuft" style={cutStyle(t)}>
                  <img
                    src={url(t.src)}
                    alt=""
                    width={t.w}
                    height={t.h}
                    decoding="async"
                    style={{ animationDelay: -t.d + "s" }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="vwf-veil" />
      </div>

      <div className="vwf-cardwrap">
        <div className="vwf-card">
          <div className="vwf-badge">
            <Microscope aria-hidden="true" />
            <span>Platform Belajar IPA Interaktif</span>
          </div>
          <h2 className="vwf-h">
            Jelajahi Alam, <em>Pahami Sains.</em>
          </h2>
          <p className="vwf-p">
            Pelajari Biologi, Fisika, dan Kimia lewat eksperimen visual dan materi terstruktur.
          </p>
          <div className="vwf-tags" aria-label="Mata pelajaran">
            <span className="vwf-tag vwf-tag--bio">
              <Leaf aria-hidden="true" />
              Biologi
            </span>
            <span className="vwf-tag vwf-tag--phys">
              <Atom aria-hidden="true" />
              Fisika
            </span>
            <span className="vwf-tag vwf-tag--chem">
              <Microscope aria-hidden="true" />
              Kimia
            </span>
          </div>
        </div>
      </div>

      
    </div>
  )
}
