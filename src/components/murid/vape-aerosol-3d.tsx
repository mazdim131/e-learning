"use client";

import * as React from "react";
import { RotateCcw, ZoomIn, ZoomOut, Wind } from "lucide-react";
import * as THREE from "three";

export function VapeAerosol3D() {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const frameRef = React.useRef<number>(0);
  const dragRef = React.useRef<{ down: boolean; x: number; y: number } | null>(null);
  const targetRot = React.useRef({ x: -0.2, y: 0.7 });
  const targetZoom = React.useRef(6.4);
  const [zoomPct, setZoomPct] = React.useState(100);
  const [showAerosol, setShowAerosol] = React.useState(true);
  const showRef = React.useRef(true);

  function applyZoom(next: number) {
    targetZoom.current = Math.max(4.8, Math.min(9, next));
    setZoomPct(Math.round((6.4 / targetZoom.current) * 100));
  }
  function resetView() {
    targetRot.current = { x: -0.2, y: 0.7 };
    targetZoom.current = 6.4;
    setZoomPct(100);
  }
  React.useEffect(() => { showRef.current = showAerosol; }, [showAerosol]);

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const h = 460;
    const w = mount.clientWidth;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F4FAFA");
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0.4, targetZoom.current);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(4, 6, 5); scene.add(key);
    const fill = new THREE.DirectionalLight(0xdff4ff, 0.6); fill.position.set(-5, 2, 4); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.55); rim.position.set(-3, 3, -5); scene.add(rim);

    const group = new THREE.Group();
    group.rotation.x = targetRot.current.x;
    group.rotation.y = targetRot.current.y;
    scene.add(group);

    // platform
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.15, 0.2, 80), new THREE.MeshStandardMaterial({ color: 0xf1f5f4, roughness: 0.55, metalness: 0.05 }));
    base.position.y = -2.0; group.add(base);
    const baseTop = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.04, 80), new THREE.MeshStandardMaterial({ color: 0xe8f1ee, roughness: 0.35 }));
    baseTop.position.y = -1.89; group.add(baseTop);

    // vape body
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x475569, roughness: 0.25, metalness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.2, 0.55), bodyMat);
    body.position.y = -0.45; group.add(body);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.86, 48), new THREE.MeshPhysicalMaterial({ color: 0x5b6b7f, roughness: 0.28, metalness: 0.4, clearcoat: 0.6 }));
    capTop.rotation.z = Math.PI / 2; capTop.position.set(0, 0.65, 0); group.add(capTop);

    // mouthpiece
    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.7, 48), new THREE.MeshPhysicalMaterial({ color: 0x1f2937, roughness: 0.3, metalness: 0.25, clearcoat: 0.5 }));
    mouth.position.y = 1.0; group.add(mouth);

    // tank
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 0.46), new THREE.MeshPhysicalMaterial({ color: 0xbfe7f5, transparent: true, opacity: 0.35, roughness: 0.08, metalness: 0.05, transmission: 0.1, clearcoat: 0.8 }));
    tank.position.y = 0.05; group.add(tank);
    const liquid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.38), new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72, roughness: 0.2 }));
    liquid.position.y = -0.08; group.add(liquid);

    // led + button
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.07, 32), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
    led.position.set(0, -1.1, 0.281); group.add(led);
    const ledRing = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.1, 32), new THREE.MeshBasicMaterial({ color: 0x94a3b8 }));
    ledRing.position.set(0, -1.1, 0.28); group.add(ledRing);
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.04), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.4 }));
    btn.position.set(0, -0.45, 0.295); group.add(btn);


    // aerosol particles
    const particleGroup = new THREE.Group(); particleGroup.position.set(0, 1.35, 0); group.add(particleGroup);
    const particleGeo = new THREE.SphereGeometry(0.045, 12, 12);
    type P = { mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number; max: number; scale: number };
    const particles: P[] = [];
    const pMats = [
      new THREE.MeshBasicMaterial({ color: 0xdbe7ee, transparent: true, opacity: 0.75 }),
      new THREE.MeshBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.55 }),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.65 }),
    ];
    function spawnParticle() {
      const mat = pMats[Math.floor(Math.random() * pMats.length)].clone();
      const m = new THREE.Mesh(particleGeo, mat);
      m.position.set((Math.random() - 0.5) * 0.08, 0, (Math.random() - 0.5) * 0.08);
      const s = 0.5 + Math.random() * 1.2; m.scale.setScalar(s);
      particleGroup.add(m);
      particles.push({ mesh: m, vx: (Math.random() - 0.5) * 0.012, vy: 0.01 + Math.random() * 0.018, vz: (Math.random() - 0.5) * 0.012, life: 0, max: 90 + Math.random() * 70, scale: s });
    }
    for (let i = 0; i < 40; i++) { spawnParticle(); particles[i].life = Math.random() * particles[i].max; particles[i].mesh.position.y = particles[i].life * 0.012; }

    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 24), new THREE.MeshBasicMaterial({ color: 0xe8f1f5, transparent: true, opacity: 0.12 }));
    puff.position.set(0, 1.9, 0); puff.scale.set(1, 1.3, 1); group.add(puff);

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.5, 64), new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.08 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.11; scene.add(shadow);

    const el = renderer.domElement;
    el.style.touchAction = "none"; el.style.cursor = "grab";
    const onDown = (e: PointerEvent) => { dragRef.current = { down: true, x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; };
    const onMove = (e: PointerEvent) => { const d = dragRef.current; if (!d?.down) return; const dx = e.clientX - d.x; const dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; targetRot.current.y += dx * 0.008; targetRot.current.x = Math.max(-1.1, Math.min(0.8, targetRot.current.x + dy * 0.006)); };
    const onUp = () => { if (dragRef.current) dragRef.current.down = false; el.style.cursor = "grab"; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); targetZoom.current = Math.max(4.8, Math.min(9, targetZoom.current + (e.deltaY > 0 ? 0.28 : -0.28))); setZoomPct(Math.round((6.4 / targetZoom.current) * 100)); };
    el.addEventListener("pointerdown", onDown); el.addEventListener("pointermove", onMove); el.addEventListener("pointerup", onUp); el.addEventListener("pointerleave", onUp); el.addEventListener("wheel", onWheel, { passive: false });
    const onResize = () => { if (!mount) return; const nw = mount.clientWidth; camera.aspect = nw / h; camera.updateProjectionMatrix(); renderer.setSize(nw, h); };
    window.addEventListener("resize", onResize);

    let tick = 0;
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      tick++;
      group.rotation.y += (targetRot.current.y - group.rotation.y) * 0.12;
      group.rotation.x += (targetRot.current.x - group.rotation.x) * 0.12;
      camera.position.z += (targetZoom.current - camera.position.z) * 0.1;

      const active = showRef.current;
      puff.visible = active;
      if (active && tick % 2 === 0 && particles.length < 90) spawnParticle();
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        if (active) {
          p.life += 1;
          p.mesh.position.x += p.vx + Math.sin((tick + i) * 0.03) * 0.0015;
          p.mesh.position.y += p.vy;
          p.mesh.position.z += p.vz + Math.cos((tick + i) * 0.02) * 0.0015;
          const t = p.life / p.max;
          mat.opacity = (1 - t) * (mat.color.g > 0.8 && mat.color.r > 0.9 ? 0.55 : 0.72);
          p.mesh.scale.setScalar(p.scale * (1 + t * 0.8));
          if (p.life >= p.max) { particleGroup.remove(p.mesh); mat.dispose(); particles.splice(i, 1); }
        } else {
          mat.opacity *= 0.92; p.mesh.position.y += 0.006;
          if (mat.opacity < 0.02) { particleGroup.remove(p.mesh); mat.dispose(); particles.splice(i, 1); }
        }
      }
      puff.scale.y = 1.3 + Math.sin(tick * 0.03) * 0.08;
      (puff.material as THREE.MeshBasicMaterial).opacity = active ? 0.1 + Math.sin(tick * 0.04) * 0.03 : 0;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerup", onUp); el.removeEventListener("pointerleave", onUp); el.removeEventListener("wheel", onWheel);
      renderer.dispose();
      scene.traverse((obj) => { const mesh = obj as THREE.Mesh; if (mesh.geometry) mesh.geometry.dispose(); const mat = mesh.material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(mat)) mat.forEach((m) => m.dispose()); else mat?.dispose(); });
      mount.innerHTML = "";
    };
  }, []);

  return (
    <div className="rounded-2xl border border-[#DCEAE6] bg-gradient-to-b from-[#F4FBFA] to-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#1F2937]">Objek 3D • Vape & Partikel Aerosol (Putar 360°)</p>
          <p className="mt-1 text-xs text-[#6B7280]">Geser (drag) untuk memutar objek 360° ke segala arah • Gulir untuk zoom.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => applyZoom(targetZoom.current + 0.4)} className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-2 text-[#0F766E] hover:bg-[#F0FAF8]" aria-label="Zoom out"><ZoomOut className="size-4" /></button>
          <span className="min-w-[48px] text-center text-xs text-[#475569]">{zoomPct}%</span>
          <button type="button" onClick={() => applyZoom(targetZoom.current - 0.4)} className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-2 text-[#0F766E] hover:bg-[#F0FAF8]" aria-label="Zoom in"><ZoomIn className="size-4" /></button>
          <button type="button" onClick={resetView} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7E7E2] bg-white px-3 py-2 text-xs font-medium text-[#0F766E] hover:bg-[#F0FAF8]"><RotateCcw className="size-3.5" /> Reset Sudut</button>
        </div>
      </div>
      <div className="mt-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#E7EEEC] bg-[#F5FAFA]">
          <div ref={mountRef} style={{ width: "100%", height: 460 }} />
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="rounded-full border border-[#E2E8F0] bg-white/92 px-3 py-1 text-[10px] text-[#64748B] shadow-sm">Drag 360° • Scroll zoom</div>
            <button type="button" onClick={() => setShowAerosol((v) => !v)} className="inline-flex items-center gap-2 rounded-xl bg-[#1B6463] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#165352]">
              <Wind className="size-4" /> {showAerosol ? "Sembunyikan Asap" : "Tampilkan Asap"}
            </button>
          </div>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
        </div>
      </div>
    </div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
