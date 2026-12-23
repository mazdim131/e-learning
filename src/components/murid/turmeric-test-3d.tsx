"use client";

import * as React from "react";
import { FlaskConical, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";

type SampleKey = "air" | "boraks";

const SAMPLES: Record<
  SampleKey,
  { label: string; liquid: number; liquidEmissive: number; result: "kuning" | "merah-bata"; note: string }
> = {
  air: {
    label: "Air Murni (Kontrol -)",
    liquid: 0xbfe3f2,
    liquidEmissive: 0x9fd3ea,
    result: "kuning",
    note: "Kertas kunyit tetap kuning (tidak berubah).",
  },
  boraks: {
    label: "Larutan Boraks (Kontrol +)",
    liquid: 0xc9dce6,
    liquidEmissive: 0xb8d8e6,
    result: "merah-bata",
    note: "Kertas kunyit berubah menjadi merah bata kecokelatan.",
  },
};

export function TurmericTest3D() {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);
  const frameRef = React.useRef<number>(0);
  const dragRef = React.useRef<{ down: boolean; x: number; y: number } | null>(null);
  const targetRot = React.useRef({ x: -0.28, y: 0.55 });
  const targetZoom = React.useRef(6.2);
  const stripTargetY = React.useRef(1.55);
  const stripColorTarget = React.useRef(new THREE.Color("#E6C84F"));
  const liquidColorTarget = React.useRef(new THREE.Color(SAMPLES.air.liquid));
  const stripRef = React.useRef<THREE.Mesh | null>(null);
  const stripMatRef = React.useRef<THREE.MeshStandardMaterial | null>(null);
  const liquidMatRef = React.useRef<THREE.MeshPhysicalMaterial | null>(null);
  const liquidSurfaceMatRef = React.useRef<THREE.MeshBasicMaterial | null>(null);

  const [zoomPct, setZoomPct] = React.useState(100);
  const [sample, setSample] = React.useState<SampleKey>("air");
  const [dipped, setDipped] = React.useState(false);
  const [hasDipped, setHasDipped] = React.useState(false);

  const sampleRef = React.useRef<SampleKey>("air");
  const dippedRef = React.useRef(false);

  function applyZoom(next: number) {
    targetZoom.current = Math.max(4.4, Math.min(9, next));
    setZoomPct(Math.round((6.2 / targetZoom.current) * 100));
  }

  function resetView() {
    targetRot.current = { x: -0.28, y: 0.55 };
    targetZoom.current = 6.2;
    setZoomPct(100);
  }

  function resetTest(nextSample: SampleKey) {
    setSample(nextSample);
    sampleRef.current = nextSample;
    setDipped(false);
    dippedRef.current = false;
    setHasDipped(false);
    stripTargetY.current = 1.55;
    stripColorTarget.current.set("#E6C84F");
    liquidColorTarget.current.set(SAMPLES[nextSample].liquid);
  }

  function toggleDip() {
    const next = !dippedRef.current;
    dippedRef.current = next;
    setDipped(next);
    if (next) {
      setHasDipped(true);
      stripTargetY.current = -0.15; // dipped into liquid
      // color changes based on sample (turmeric turns red-brown in base/borax)
      if (sampleRef.current === "boraks") {
        stripColorTarget.current.set("#A94A2F");
      } else {
        stripColorTarget.current.set("#E6C84F");
      }
    } else {
      stripTargetY.current = 1.55;
      // keep color if it already reacted (realistic)
      if (sampleRef.current !== "boraks") {
        stripColorTarget.current.set("#E6C84F");
      }
    }
  }

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const h = 460;
    const w = mount.clientWidth;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F4FAFA");

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0.8, targetZoom.current);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(4, 6, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdff4ff, 0.65);
    fill.position.set(-5, 3, 4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.6);
    rim.position.set(-3, 4, -4);
    scene.add(rim);

    const group = new THREE.Group();
    group.rotation.x = targetRot.current.x;
    group.rotation.y = targetRot.current.y;
    scene.add(group);

    // Lab table/platform
    const tableGeo = new THREE.CylinderGeometry(2.2, 2.35, 0.22, 80);
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f4, roughness: 0.55, metalness: 0.05 });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.position.y = -2.05;
    group.add(table);
    const tableTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.05, 0.04, 80),
      new THREE.MeshStandardMaterial({ color: 0xe8f1ee, roughness: 0.35, metalness: 0.05 })
    );
    tableTop.position.y = -1.93;
    group.add(tableTop);

    // Beaker glass (open cylinder)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe9f7fb,
      transparent: true,
      opacity: 0.28,
      roughness: 0.06,
      metalness: 0,
      transmission: 0.18,
      thickness: 0.5,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    });
    const beakerOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.05, 2.7, 96, 1, true), glassMat);
    beakerOuter.position.y = -0.45;
    group.add(beakerOuter);

    // Beaker bottom
    const bottom = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 96),
      new THREE.MeshPhysicalMaterial({
        color: 0xe9f7fb,
        transparent: true,
        opacity: 0.35,
        roughness: 0.08,
        metalness: 0,
        transmission: 0.12,
        side: THREE.DoubleSide,
      })
    );
    bottom.rotation.x = -Math.PI / 2;
    bottom.position.y = -1.8;
    group.add(bottom);

    // Beaker rim
    const rimGeo = new THREE.TorusGeometry(1.12, 0.05, 20, 100);
    const rimMesh = new THREE.Mesh(rimGeo, new THREE.MeshPhysicalMaterial({ color: 0xd7edf3, transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 0.8 }));
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.9;
    group.add(rimMesh);

    // Inner rim hint
    const rimInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.04, 0.025, 16, 100),
      new THREE.MeshStandardMaterial({ color: 0xcfe5eb, transparent: true, opacity: 0.35 })
    );
    rimInner.rotation.x = Math.PI / 2;
    rimInner.position.y = 0.88;
    group.add(rimInner);

    // Measurement scale (curved, with numbers) - placed on right side
    const scaleCanvas = document.createElement("canvas");
    scaleCanvas.width = 512;
    scaleCanvas.height = 1024;
    const sctx = scaleCanvas.getContext("2d")!;
    sctx.clearRect(0, 0, 512, 1024);
    // subtle panel to improve readability
    sctx.fillStyle = "rgba(255,255,255,0.18)";
    roundRect(sctx, 70, 60, 340, 900, 24);
    sctx.fill();
    const marks = [
      { y: 900, text: "50 ml", major: false },
      { y: 760, text: "100 ml", major: true },
      { y: 620, text: "150 ml", major: false },
      { y: 480, text: "200 ml", major: true },
      { y: 340, text: "250 ml", major: false },
      { y: 200, text: "300 ml", major: true },
    ];
    for (const m of marks) {
      const x0 = 120;
      const x1 = m.major ? 300 : 260;
      sctx.strokeStyle = m.major ? "rgba(51,90,110,0.85)" : "rgba(71,110,130,0.6)";
      sctx.lineWidth = m.major ? 7 : 5;
      sctx.beginPath();
      sctx.moveTo(x0, m.y);
      sctx.lineTo(x1, m.y);
      sctx.stroke();
      sctx.fillStyle = m.major ? "rgba(30,64,82,0.92)" : "rgba(51,85,102,0.82)";
      sctx.font = m.major ? "bold 42px Arial" : "34px Arial";
      sctx.textAlign = "left";
      sctx.textBaseline = "middle";
      sctx.fillText(m.text, 315, m.y + 1);
    }
    // small minor ticks
    for (let i = 0; i <= 30; i++) {
      const y = 900 - i * ((900 - 200) / 30);
      if (i % 5 === 0) continue;
      sctx.strokeStyle = "rgba(71,110,130,0.35)";
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.moveTo(120, y);
      sctx.lineTo(200, y);
      sctx.stroke();
    }
    const scaleTex = new THREE.CanvasTexture(scaleCanvas);
    scaleTex.colorSpace = THREE.SRGBColorSpace;
    // right side of beaker, separated from front label
    const scaleGeo = new THREE.CylinderGeometry(1.125, 1.055, 2.2, 64, 1, true, Math.PI * 0.42, Math.PI * 0.34);
    const scaleMat = new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
    const scaleMesh = new THREE.Mesh(scaleGeo, scaleMat);
    scaleMesh.position.y = -0.42;
    group.add(scaleMesh);

    // Liquid
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: SAMPLES.air.liquid,
      transparent: true,
      opacity: 0.78,
      roughness: 0.18,
      metalness: 0.0,
      transmission: 0.0,
      clearcoat: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    liquidMatRef.current = liquidMat;
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.95, 1.55, 96), liquidMat);
    liquid.position.y = -0.95;
    liquid.renderOrder = 2;
    group.add(liquid);

    // Liquid top surface
    const liquidSurfaceMat = new THREE.MeshBasicMaterial({ color: 0xa9d9ea, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    liquidSurfaceMatRef.current = liquidSurfaceMat;
    const liquidSurface = new THREE.Mesh(new THREE.CircleGeometry(1.0, 96), liquidSurfaceMat);
    liquidSurface.rotation.x = -Math.PI / 2;
    liquidSurface.position.y = -0.175;
    liquidSurface.renderOrder = 3;
    group.add(liquidSurface);

    // Water level line on glass wall (visible from side view)
    const waterLevelY = -0.175;
    const waterRadiusAtLevel = 1.1; // slightly outside beaker wall at this height
    const waterline = new THREE.Mesh(
      new THREE.TorusGeometry(waterRadiusAtLevel, 0.024, 16, 140),
      new THREE.MeshBasicMaterial({ color: 0x3f9fc8 })
    );
    waterline.rotation.x = Math.PI / 2;
    waterline.position.y = waterLevelY;
    waterline.renderOrder = 5;
    group.add(waterline);

    // subtle inner meniscus line
    const meniscus = new THREE.Mesh(
      new THREE.TorusGeometry(0.985, 0.012, 16, 120),
      new THREE.MeshBasicMaterial({ color: 0x7ec8e3, transparent: true, opacity: 0.9 })
    );
    meniscus.rotation.x = Math.PI / 2;
    meniscus.position.y = waterLevelY;
    meniscus.renderOrder = 5;
    group.add(meniscus);

    // Bakso (meatballs) inside the beaker
    const baksoMat = new THREE.MeshPhysicalMaterial({ color: 0x8a5a43, roughness: 0.78, metalness: 0.03, clearcoat: 0.12 });
    const baksoData: Array<[number, number, number, number]> = [
      [0.05, -1.25, 0.15, 0.3],
      [-0.38, -1.35, -0.2, 0.25],
      [0.42, -1.38, -0.1, 0.23],
      [-0.05, -0.82, -0.35, 0.21],
    ];
    for (const [bx, by, bz, br] of baksoData) {
      const bakso = new THREE.Mesh(new THREE.SphereGeometry(br, 48, 48), baksoMat);
      bakso.position.set(bx, by, bz);
      bakso.renderOrder = 2;
      group.add(bakso);
    }

    // Turmeric paper strip
    const stripMat = new THREE.MeshStandardMaterial({ color: 0xe6c84f, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide });
    stripMatRef.current = stripMat;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.7, 0.035), stripMat);
    strip.position.set(0.15, 1.55, 0.2);
    strip.rotation.z = -0.06;
    group.add(strip);
    stripRef.current = strip;

    // Strip holder (small clip)
    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.12, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.35 })
    );
    clip.position.set(0, 0.9, 0);
    strip.add(clip);



    // Soft shadow
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.6, 64),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.08 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.16;
    scene.add(shadow);

    // Interaction
    const el = renderer.domElement;
    el.style.touchAction = "none";
    el.style.cursor = "grab";

    const onDown = (e: PointerEvent) => {
      dragRef.current = { down: true, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d?.down) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      targetRot.current.y += dx * 0.008;
      targetRot.current.x = Math.max(-1.1, Math.min(0.6, targetRot.current.x + dy * 0.006));
    };
    const onUp = () => {
      if (dragRef.current) dragRef.current.down = false;
      el.style.cursor = "grab";
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoom.current = Math.max(4.4, Math.min(9, targetZoom.current + (e.deltaY > 0 ? 0.28 : -0.28)));
      setZoomPct(Math.round((6.2 / targetZoom.current) * 100));
    };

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
      // Smooth camera/orbit
      group.rotation.y += (targetRot.current.y - group.rotation.y) * 0.12;
      group.rotation.x += (targetRot.current.x - group.rotation.x) * 0.12;
      camera.position.z += (targetZoom.current - camera.position.z) * 0.1;

      // Smooth strip movement
      if (stripRef.current) {
        stripRef.current.position.y += (stripTargetY.current - stripRef.current.position.y) * 0.08;
        // gentle sway when above
        const sway = (stripTargetY.current - stripRef.current.position.y) * 0.01;
        stripRef.current.rotation.z = -0.06 + sway;
      }
      // Smooth color transitions
      if (stripMatRef.current) {
        stripMatRef.current.color.lerp(stripColorTarget.current, 0.06);
      }
      if (liquidMatRef.current) {
        liquidMatRef.current.color.lerp(liquidColorTarget.current, 0.08);
      }
      if (liquidSurfaceMatRef.current) {
        liquidSurfaceMatRef.current.color.lerp(liquidColorTarget.current, 0.08);
      }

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
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      scaleTex.dispose();
      mount.innerHTML = "";
    };
  }, []);

  const statusText = !hasDipped
    ? "Strip belum dicelupkan."
    : dipped
      ? sample === "boraks"
        ? "Strip sedang dicelup: warna berubah menjadi merah bata kecokelatan."
        : "Strip sedang dicelup: warna tetap kuning."
      : sample === "boraks"
        ? "Strip diangkat: warna tetap merah bata kecokelatan (indikasi basa/boraks)."
        : "Strip diangkat: warna tetap kuning (tidak ada indikasi basa).";

  const resultBadge =
    !hasDipped ? null : sample === "boraks" ? (
      <span className="inline-flex items-center rounded-full bg-[#FBE7E2] px-2.5 py-1 text-[11px] font-semibold text-[#A23A2A]">
        Hasil: Merah bata kecokelatan
      </span>
    ) : (
      <span className="inline-flex items-center rounded-full bg-[#FFF6CC] px-2.5 py-1 text-[11px] font-semibold text-[#8A6A00]">
        Hasil: Tetap kuning
      </span>
    );

  return (
    <div className="rounded-2xl border border-[#DCEAE6] bg-gradient-to-b from-[#F4FBFA] to-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#1F2937]">Objek 3D Gelas Uji Kertas Kunyit (Putar 360)</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Geser (drag) untuk memutar objek 360 ke segala arah Gulir untuk zoom.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => applyZoom(targetZoom.current + 0.4)}
            className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-2 text-[#0F766E] hover:bg-[#F0FAF8]"
            aria-label="Zoom out"
          >
            <ZoomOut className="size-4" />
          </button>
          <span className="min-w-[48px] text-center text-xs text-[#475569]">{zoomPct}%</span>
          <button
            type="button"
            onClick={() => applyZoom(targetZoom.current - 0.4)}
            className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-2 text-[#0F766E] hover:bg-[#F0FAF8]"
            aria-label="Zoom in"
          >
            <ZoomIn className="size-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7E7E2] bg-white px-3 py-2 text-xs font-medium text-[#0F766E] hover:bg-[#F0FAF8]"
          >
            <RotateCcw className="size-3.5" /> Reset Sudut
          </button>
        </div>
      </div>

      <div className="mt-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#E7EEEC] bg-[#F5FAFA]">
          <div ref={mountRef} style={{ width: "100%", height: 460 }} />

          {/* Strategic action button overlay */}
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="rounded-full border border-[#E2E8F0] bg-white/92 px-3 py-1 text-[10px] text-[#64748B] shadow-sm">
              Drag 360? ? Scroll zoom
            </div>
            <button
              type="button"
              onClick={toggleDip}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B6463] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#165352]"
            >
              <FlaskConical className="size-4" />
              {dipped ? "Angkat Strip" : "Celupkan Strip"}
            </button>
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
