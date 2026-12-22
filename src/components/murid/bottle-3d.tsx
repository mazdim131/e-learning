"use client";

import * as React from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";

type Props = {
  title?: string;
  brand?: string;
  volume?: string;
  composition: string[];
};

function makeLabelTexture(opts: { brand: string; volume: string; composition: string[] }) {
  const W = 1024;
  const H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(1, "#F2F9FF");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // subtle top accent
  ctx.fillStyle = "#EAF4FF";
  ctx.fillRect(0, 0, W, 120);

  const padX = 80;
  let y = 86;

  // brand
  ctx.fillStyle = "#0B5ED7";
  ctx.font = "900 96px Arial, Helvetica, sans-serif";
  ctx.fillText(opts.brand, padX, y);

  // right volume
  ctx.textAlign = "right";
  ctx.fillStyle = "#64748B";
  ctx.font = "500 28px Arial, Helvetica, sans-serif";
  ctx.fillText("Isi Bersih", W - padX, y - 34);
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 44px Arial, Helvetica, sans-serif";
  ctx.fillText(opts.volume, W - padX, y + 6);
  ctx.textAlign = "left";

  y += 44;
  ctx.fillStyle = "#2563EB";
  ctx.font = "700 28px Arial, Helvetica, sans-serif";
  ctx.fillText("AIR MINERAL", padX, y);

  y += 44;
  ctx.fillStyle = "#475569";
  ctx.font = "500 26px Arial, Helvetica, sans-serif";
  ctx.fillText("Rasa Blueberry • 0% Gula", padX, y);

  // divider
  y += 34;
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(W - padX, y);
  ctx.stroke();

  // composition title
  y += 52;
  ctx.fillStyle = "#0F172A";
  ctx.font = "800 34px Arial, Helvetica, sans-serif";
  ctx.fillText("KOMPOSISI", padX, y);

  // composition items
  y += 18;
  ctx.fillStyle = "#334155";
  ctx.font = "400 30px Arial, Helvetica, sans-serif";
  const lineH = 52;
  for (const item of opts.composition) {
    y += lineH;
    ctx.fillStyle = "#0F766E";
    ctx.fillText("•", padX, y);
    ctx.fillStyle = "#334155";
    // wrap long text
    const maxW = W - padX * 2 - 34;
    const words = item.split(" ");
    let line = "";
    let first = true;
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, padX + 30, y);
        y += 40;
        line = w;
        first = false;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, padX + 30, y);
    if (!first) y -= 8;
  }

  // footer
  const footerY = H - 88;
  ctx.strokeStyle = "#D7DEE8";
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 28);
  ctx.lineTo(W - padX, footerY - 28);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#64748B";
  ctx.font = "400 24px Arial, Helvetica, sans-serif";
  ctx.fillText("BPOM RI MD • Produksi Indonesia", padX, footerY + 10);

  // fake barcode
  ctx.fillStyle = "rgba(51,65,85,0.35)";
  let bx = W - padX - 180;
  for (let i = 0; i < 40; i++) {
    const bw = i % 3 === 0 ? 5 : i % 2 === 0 ? 2 : 3;
    ctx.fillRect(bx, footerY - 10, bw, 54);
    bx += bw + (i % 4 === 0 ? 3 : 2);
    if (bx > W - padX) break;
  }

  // border
  ctx.strokeStyle = "#D7E5F0";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function Bottle3D({
  title = "Minuman Biru Raka",
  brand = "AQUA",
  volume = "600 ml",
  composition,
}: Props) {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = React.useRef<THREE.Scene | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const groupRef = React.useRef<THREE.Group | null>(null);
  const frameRef = React.useRef<number>(0);
  const dragRef = React.useRef<{ down: boolean; x: number; y: number } | null>(null);
  const targetRot = React.useRef({ x: -0.12, y: -0.35 });
  const targetZoom = React.useRef(5.2);

  const [zoomPct, setZoomPct] = React.useState(100);

  function applyZoom(next: number) {
    targetZoom.current = Math.max(4.2, Math.min(8.5, next));
    setZoomPct(Math.round((6.4 / targetZoom.current) * 100));
  }
  function reset() {
    targetRot.current = { x: -0.12, y: -0.35 };
    targetZoom.current = 6.4;
    setZoomPct(100);
  }

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = mount.clientWidth;
    const h = 480;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F5FAFA");
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
    camera.position.set(0, 0.2, targetZoom.current);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(3, 4, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdbeafe, 0.6);
    fill.position.set(-4, 2, 3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.7);
    rim.position.set(-3, 3, -4);
    scene.add(rim);

    const group = new THREE.Group();
    group.rotation.x = targetRot.current.x;
    group.rotation.y = targetRot.current.y;
    scene.add(group);
    groupRef.current = group;

    // Bottle profile (lathe) - slim Aqua-like smooth curve
    const pts: THREE.Vector2[] = [];
    const profile: Array<[number, number]> = [
      [0.0, -2.05],   // bottom center
      [0.55, -2.03],
      [0.78, -1.95],
      [0.86, -1.75],
      [0.88, -1.2],
      [0.90, -0.6],
      [0.92, 0.0],
      [0.90, 0.7],
      [0.86, 1.25],
      [0.78, 1.55],
      [0.62, 1.78],
      [0.45, 1.95],
      [0.34, 2.10],   // neck start
      [0.30, 2.35],
      [0.30, 2.65],
      [0.33, 2.75],   // neck lip
      [0.28, 2.78],
      [0.28, 2.85],
    ];
    for (const [x, y] of profile) pts.push(new THREE.Vector2(x, y));

    const bodyGeo = new THREE.LatheGeometry(pts, 96);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff3ff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.0,
      transmission: 0.15,
      thickness: 0.6,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);

    // Water inside
    const waterProfile: Array<[number, number]> = [
      [0.0, -1.95],
      [0.72, -1.92],
      [0.80, -1.7],
      [0.84, -0.8],
      [0.85, 0.0],
      [0.83, 0.8],
      [0.78, 1.2],
      [0.68, 1.45],
      [0.0, 1.45],
    ];
    const wPts = waterProfile.map(([x, y]) => new THREE.Vector2(x, y));
    const waterGeo = new THREE.LatheGeometry(wPts, 72);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0xbfe9ff,
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0,
      transmission: 0.2,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    group.add(water);

    // Cap
    const capGeo = new THREE.CylinderGeometry(0.36, 0.38, 0.42, 64);
    const capMat = new THREE.MeshPhysicalMaterial({ color: 0x2f7fea, roughness: 0.35, metalness: 0.15, clearcoat: 0.4 });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 2.98;
    group.add(cap);
    // cap top
    const capTopGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.04, 64);
    const capTop = new THREE.Mesh(capTopGeo, new THREE.MeshPhysicalMaterial({ color: 0x5ea8ff, roughness: 0.25, metalness: 0.1 }));
    capTop.position.y = 3.2;
    group.add(capTop);
    // cap ring
    const ringGeo = new THREE.TorusGeometry(0.37, 0.03, 16, 80);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x2a6fd3, roughness: 0.4 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.78;
    group.add(ring);

    // Label (curved plane around body)
    const labelTexture = makeLabelTexture({ brand, volume, composition });
    const labelH = 2.1;
    const labelRadius = 0.935;
    const thetaLength = Math.PI * 1.05; // front wrap
    const labelGeo = new THREE.CylinderGeometry(labelRadius, labelRadius, labelH, 80, 1, true, -thetaLength / 2, thetaLength);
    const labelMat = new THREE.MeshStandardMaterial({ map: labelTexture, roughness: 0.45, metalness: 0.0, transparent: false, side: THREE.FrontSide });
    const label = new THREE.Mesh(labelGeo, labelMat);
    label.position.y = -0.05;
    group.add(label);

    // Back mini label
    const backCanvas = document.createElement("canvas");
    backCanvas.width = 512; backCanvas.height = 512;
    const bctx = backCanvas.getContext("2d")!;
    bctx.fillStyle = "#F8FAFC"; bctx.fillRect(0,0,512,512);
    bctx.fillStyle = "#0F172A"; bctx.font = "800 34px Arial"; bctx.fillText("INFORMASI NILAI GIZI", 40, 70);
    bctx.strokeStyle = "#CBD5E1"; bctx.lineWidth = 2; bctx.beginPath(); bctx.moveTo(40,90); bctx.lineTo(472,90); bctx.stroke();
    bctx.font = "400 30px Arial"; bctx.fillStyle = "#475569";
    const rows = [["Energi","0 kkal"],["Gula","0 g"],["Lemak","0 g"],["Protein","0 g"],["Natrium","25 mg"]];
    let ry = 150;
    for (const [k,v] of rows) { bctx.fillText(k,40,ry); bctx.textAlign="right"; bctx.fillText(v,472,ry); bctx.textAlign="left"; ry+=62; }
    bctx.fillStyle="#64748B"; bctx.font="400 22px Arial"; bctx.fillText("BPOM RI MD • Produksi Indonesia", 40, 470);
    const backTex = new THREE.CanvasTexture(backCanvas); backTex.colorSpace = THREE.SRGBColorSpace;
    const backGeo = new THREE.CylinderGeometry(0.932, 0.932, 1.0, 48, 1, true, Math.PI - 0.65, 1.3);
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.5 });
    const back = new THREE.Mesh(backGeo, backMat);
    back.position.y = -0.1;
    group.add(back);

    // subtle ground shadow
    const shadowGeo = new THREE.CircleGeometry(1.1, 48);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.08 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.15;
    scene.add(shadow);

    // interactions
    const el = renderer.domElement;
    el.style.touchAction = "none";
    el.style.cursor = "grab";

    const onDown = (e: PointerEvent) => { dragRef.current = { down: true, x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; };
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current; if (!d?.down) return;
      const dx = e.clientX - d.x; const dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      targetRot.current.y += dx * 0.008;
      targetRot.current.x = Math.max(-0.7, Math.min(0.45, targetRot.current.x + dy * 0.005));
    };
    const onUp = () => { if (dragRef.current) dragRef.current.down = false; el.style.cursor = "grab"; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); targetZoom.current = Math.max(4.2, Math.min(8.5, targetZoom.current + (e.deltaY > 0 ? 0.25 : -0.25))); setZoomPct(Math.round((5.2 / targetZoom.current) * 100)); };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointerleave", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });

    const onResize = () => {
      if (!mount) return;
      const nw = mount.clientWidth;
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
    };
    window.addEventListener("resize", onResize);

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      // smooth
      group.rotation.y += (targetRot.current.y - group.rotation.y) * 0.18;
      group.rotation.x += (targetRot.current.x - group.rotation.x) * 0.18;
      camera.position.z += (targetZoom.current - camera.position.z) * 0.12;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onUp);
      el.removeEventListener("wheel", onWheel);
      renderer.dispose();
      bodyGeo.dispose(); bodyMat.dispose();
      waterGeo.dispose(); waterMat.dispose();
      capGeo.dispose(); capMat.dispose(); capTopGeo.dispose(); (capTop.material as THREE.Material).dispose();
      ringGeo.dispose(); ringMat.dispose();
      labelGeo.dispose(); labelMat.dispose(); labelTexture.dispose();
      backGeo.dispose(); backMat.dispose(); backTex.dispose();
      shadowGeo.dispose(); shadowMat.dispose();
      mount.innerHTML = "";
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, volume, JSON.stringify(composition)]);

  return (
    <div className="rounded-2xl border border-[#DCEAE6] bg-gradient-to-b from-[#F4FBFA] to-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#1F2937]">Ilustrasi 3D Botol Air Mineral</p>
          <p className="mt-1 text-xs text-[#6B7280]">Geser/drag untuk memutar 360°. Scroll/tombol untuk zoom.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => applyZoom(targetZoom.current + 0.4)} className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-2 text-[#0F766E] hover:bg-[#F0FAF8]" aria-label="Zoom out"><ZoomOut className="size-4" /></button>
          <span className="min-w-[48px] text-center text-xs text-[#475569]">{zoomPct}%</span>
          <button type="button" onClick={() => applyZoom(targetZoom.current - 0.4)} className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-2 text-[#0F766E] hover:bg-[#F0FAF8]" aria-label="Zoom in"><ZoomIn className="size-4" /></button>
          <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7E7E2] bg-white px-3 py-2 text-xs font-medium text-[#0F766E] hover:bg-[#F0FAF8]"><RotateCcw className="size-3.5" /> Reset</button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_260px] items-center">
        <div className="relative overflow-hidden rounded-2xl border border-[#E7EEEC] bg-[#F5FAFA]">
          <div ref={mountRef} style={{ width: "100%", height: 480 }} />
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-[10px] text-[#64748B] border border-[#E2E8F0] shadow-sm">
            Drag untuk putar 360° • Scroll/tombol untuk zoom
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] p-3">
            <p className="text-xs font-semibold text-[#1F2937]">Komposisi pada label</p>
            <ul className="mt-2 space-y-1.5">
              {composition.map((c, i) => (
                <li key={i} className="text-xs text-[#4B5563] flex gap-2"><span className="text-[#0F766E]">•</span><span>{c}</span></li>
              ))}
            </ul>
          </div>
          <p className="text-[11px] text-[#6B7280]">Tip: putar botol untuk melihat label komposisi di depan dan informasi nilai gizi di belakang.</p>
        </div>
      </div>
    </div>
  );
}
