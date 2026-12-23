"use client";

import * as React from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";

type Vec3 = { x: number; y: number; z: number };
type PanAnchors = { top: Vec3; bottoms: Vec3[] };

function computeScaleAnchors(panTopY: number, panRadius: number, topY: number): PanAnchors {
  return {
    top: { x: 0, y: topY, z: 0 },
    bottoms: [
      { x: -panRadius, y: panTopY, z: 0 },
      { x: panRadius, y: panTopY, z: 0 },
      { x: 0, y: panTopY, z: -panRadius * 0.78 },
    ],
  };
}

function updateCylinderBetween(mesh: THREE.Mesh, start: Vec3, end: Vec3) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dz = end.z - start.z;
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
  mesh.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
}

export function DecisionBalance3D() {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const frameRef = React.useRef<number>(0);
  const dragRef = React.useRef<{ down: boolean; x: number; y: number } | null>(null);
  const targetRot = React.useRef({ x: -0.18, y: 0.6 });
  const targetZoom = React.useRef(7.6);
  const [zoomPct, setZoomPct] = React.useState(100);
  const [debugAnchors, setDebugAnchors] = React.useState(false);
  const debugRef = React.useRef(false);
  const tiltRef = React.useRef(0.28);
  const targetTilt = React.useRef(0.28);

  function applyZoom(next: number) {
    targetZoom.current = Math.max(5.4, Math.min(10, next));
    setZoomPct(Math.round((7.6 / targetZoom.current) * 100));
  }
  function resetView() {
    targetRot.current = { x: -0.18, y: 0.6 };
    targetZoom.current = 7.6;
    setZoomPct(100);
  }
  React.useEffect(() => { debugRef.current = debugAnchors; }, [debugAnchors]);

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const h = 460; const w = mount.clientWidth;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F4FAFA");
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0.2, targetZoom.current);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.innerHTML = ""; mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(4, 6, 5); scene.add(key);
    const fill = new THREE.DirectionalLight(0xdff4ff, 0.65); fill.position.set(-5, 2, 4); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.55); rim.position.set(-3, 3, -5); scene.add(rim);

    const group = new THREE.Group();
    group.position.y = 0.1;
    group.rotation.x = targetRot.current.x; group.rotation.y = targetRot.current.y; scene.add(group);

    const baseMat = new THREE.MeshPhysicalMaterial({ color: 0xd7bf8a, roughness: 0.35, metalness: 0.25, clearcoat: 0.4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.24, 80), baseMat); base.position.y = -1.95; group.add(base);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 0.32, 48), new THREE.MeshPhysicalMaterial({ color: 0xc8aa6a, roughness: 0.35, metalness: 0.3 })); base2.position.y = -1.7; group.add(base2);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.8, 48), new THREE.MeshPhysicalMaterial({ color: 0x9aa7b5, roughness: 0.25, metalness: 0.7, clearcoat: 0.5 }));
    pillar.position.y = -0.2; group.add(pillar);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 32, 32), new THREE.MeshPhysicalMaterial({ color: 0xb7c3cf, roughness: 0.2, metalness: 0.75, clearcoat: 0.6 }));
    cap.position.y = 1.22; group.add(cap);

    const beamGroup = new THREE.Group(); beamGroup.position.y = 1.15; group.add(beamGroup);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.18), new THREE.MeshPhysicalMaterial({ color: 0xb8c5d2, roughness: 0.22, metalness: 0.75, clearcoat: 0.5 }));
    beamGroup.add(beam);
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.28, 32), new THREE.MeshPhysicalMaterial({ color: 0xd4a853, roughness: 0.25, metalness: 0.7 }));
    pivot.rotation.x = Math.PI / 2; beamGroup.add(pivot);

    type PanAssembly = { panGroup: THREE.Group; anchors: PanAnchors; ropes: THREE.Mesh[]; debugDots: THREE.Mesh[] };
    const panAssemblies: PanAssembly[] = [];

    function makePan(side: 1 | -1, label: string, color: number): PanAssembly {
      const panGroup = new THREE.Group();
      panGroup.position.set(side * 1.45, 0, 0);
      beamGroup.add(panGroup);

      const panTopY = -1.02;
      const panRadius = 0.4;
      const anchors = computeScaleAnchors(panTopY, panRadius, -0.07);

      const stringMat = new THREE.MeshStandardMaterial({ color: 0x9aa7b5, roughness: 0.35, metalness: 0.45 });
      const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 12), stringMat);
      panGroup.add(hook);
      const joint = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), stringMat);
      panGroup.add(joint);

      const ropes = anchors.bottoms.map(() => {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 12), stringMat);
        panGroup.add(rope);
        return rope;
      });

      const dotMat = new THREE.MeshBasicMaterial({ color: 0xff2d55 });
      const debugDots = [anchors.top, ...anchors.bottoms].map(() => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), dotMat.clone());
        dot.visible = false;
        panGroup.add(dot);
        return dot;
      });

      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.45, 0.16, 64, 1, false), new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.35, clearcoat: 0.3 }));
      pan.position.y = -1.1; panGroup.add(pan);
      const panInner = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.42, 0.05, 64), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 }));
      panInner.position.y = -1.05; panGroup.add(panInner);

      const lc = document.createElement("canvas"); lc.width = 512; lc.height = 256;
      const ctx = lc.getContext("2d")!;
      ctx.clearRect(0,0,512,256);
      ctx.fillStyle = "rgba(255,255,255,0.88)"; roundRect(ctx, 60, 70, 392, 120, 24); ctx.fill();
      ctx.strokeStyle = side === -1 ? "#E7B0A8" : "#A9D8BE"; ctx.lineWidth = 6; roundRect(ctx, 60, 70, 392, 120, 24); ctx.stroke();
      ctx.fillStyle = side === -1 ? "#B14B3C" : "#1F7A55"; ctx.font = "bold 54px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, 256, 130);
      const tex = new THREE.CanvasTexture(lc); tex.colorSpace = THREE.SRGBColorSpace;
      const labelMesh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      labelMesh.rotation.x = -Math.PI / 2; labelMesh.position.y = -1.02; panGroup.add(labelMesh);

      updateCylinderBetween(hook, anchors.top, { x: 0, y: anchors.top.y - 0.1, z: 0 });
      joint.position.set(0, anchors.top.y - 0.1, 0);
      anchors.bottoms.forEach((b, i) => updateCylinderBetween(ropes[i], { x: 0, y: anchors.top.y - 0.1, z: 0 }, b));
      debugDots[0].position.set(anchors.top.x, anchors.top.y, anchors.top.z);
      anchors.bottoms.forEach((b, i) => debugDots[i + 1].position.set(b.x, b.y, b.z));

      const assembly: PanAssembly = { panGroup, anchors, ropes, debugDots };
      panAssemblies.push(assembly);
      return assembly;
    }

    const left = makePan(-1, "RISIKO", 0xf3d6d2);
    const right = makePan(1, "MANFAAT", 0xd8efe3);

    const weightMatRisk = new THREE.MeshPhysicalMaterial({ color: 0xd9776a, roughness: 0.45, metalness: 0.2, clearcoat: 0.2 });
    const weightMatBenefit = new THREE.MeshPhysicalMaterial({ color: 0x4f9f76, roughness: 0.45, metalness: 0.2, clearcoat: 0.2 });
    const metalMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.7, clearcoat: 0.4 });

    const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.14, 32), weightMatRisk);
    r1.position.set(0, -0.95, 0.02); left.panGroup.add(r1);
    const r1top = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), metalMat);
    r1top.position.set(0, -0.86, 0.02); left.panGroup.add(r1top);

    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.18, 32), weightMatBenefit);
    b1.position.set(-0.13, -0.93, 0.08); right.panGroup.add(b1);
    const b1top = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), metalMat);
    b1top.position.set(-0.13, -0.82, 0.08); right.panGroup.add(b1top);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 32), weightMatBenefit);
    b2.position.set(0.13, -0.94, -0.06); right.panGroup.add(b2);
    const b2top = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), metalMat);
    b2top.position.set(0.13, -0.84, -0.06); right.panGroup.add(b2top);
    const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 32), weightMatBenefit);
    b3.position.set(0.0, -0.79, 0.0); right.panGroup.add(b3);
    const b3top = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 16), metalMat);
    b3top.position.set(0.0, -0.7, 0.0); right.panGroup.add(b3top);

    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.3, metalness: 0.6 }));
    marker.position.set(0, 0.85, 0.12); group.add(marker);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.8, 64), new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.08 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.1; scene.add(shadow);

    const el = renderer.domElement;
    el.style.touchAction = "none"; el.style.cursor = "grab";
    const onDown = (e: PointerEvent) => { dragRef.current = { down: true, x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; };
    const onMove = (e: PointerEvent) => { const d = dragRef.current; if (!d?.down) return; const dx = e.clientX - d.x; const dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; targetRot.current.y += dx * 0.008; targetRot.current.x = Math.max(-1.0, Math.min(0.7, targetRot.current.x + dy * 0.006)); };
    const onUp = () => { if (dragRef.current) dragRef.current.down = false; el.style.cursor = "grab"; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); targetZoom.current = Math.max(5.4, Math.min(10, targetZoom.current + (e.deltaY > 0 ? 0.28 : -0.28))); setZoomPct(Math.round((7.6 / targetZoom.current) * 100)); };
    el.addEventListener("pointerdown", onDown); el.addEventListener("pointermove", onMove); el.addEventListener("pointerup", onUp); el.addEventListener("pointerleave", onUp); el.addEventListener("wheel", onWheel, { passive: false });
    const onResize = () => { if (!mount) return; const nw = mount.clientWidth; camera.aspect = nw / h; camera.updateProjectionMatrix(); renderer.setSize(nw, h); };
    window.addEventListener("resize", onResize);

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      group.rotation.y += (targetRot.current.y - group.rotation.y) * 0.12;
      group.rotation.x += (targetRot.current.x - group.rotation.x) * 0.12;
      camera.position.z += (targetZoom.current - camera.position.z) * 0.1;
      tiltRef.current += (targetTilt.current - tiltRef.current) * 0.08;
      beamGroup.rotation.z = tiltRef.current;
      left.panGroup.rotation.z = -tiltRef.current;
      right.panGroup.rotation.z = -tiltRef.current;

      for (const p of panAssemblies) {
        const jointY = p.anchors.top.y - 0.1;
        const topJoint: Vec3 = { x: 0, y: jointY, z: 0 };
        p.ropes.forEach((rope, i) => updateCylinderBetween(rope, topJoint, p.anchors.bottoms[i]));
        const show = debugRef.current;
        p.debugDots.forEach((d) => { d.visible = show; });
      }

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

  const status = "Manfaat lebih besar: keputusan didukung alasan yang sehat dan bertanggung jawab.";

  return (
    <div className="rounded-2xl border border-[#DCEAE6] bg-gradient-to-b from-[#F4FBFA] to-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#1F2937]">Objek 3D ? Neraca Keputusan Ilmiah (Putar 360?)</p>
          <p className="mt-1 text-xs text-[#6B7280]">Geser (drag) untuk memutar objek 360? ke segala arah ? Gulir untuk zoom.</p>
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
            <div className="rounded-full border border-[#E2E8F0] bg-white/92 px-3 py-1 text-[10px] text-[#64748B] shadow-sm">Drag 360 & Scroll zoom</div>
            <div className="flex items-center gap-2">
              {/* <button type="button" onClick={() => setDebugAnchors((v) => !v)} className="rounded-lg border border-[#D7E7E2] bg-white/90 px-2.5 py-2 text-[10px] font-medium text-[#64748B]">{debugAnchors ? "Debug Anchor: ON" : "Debug Anchor"}</button> */}
              <div className="rounded-xl bg-[#2E8B57] px-3 py-2 text-xs font-semibold text-white shadow-sm">Manfaat Besar</div>
            </div>
          </div>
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
