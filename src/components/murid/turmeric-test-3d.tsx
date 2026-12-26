"use client";

import * as React from "react";
import { FlaskConical, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type SampleKey = "boraks" | "air";

const SAMPLES: Record<
  SampleKey,
  { label: string; shortLabel: string; dippedColor: string; liquidColor: string; meniscusColor: string; note: string }
> = {
  boraks: {
    label: "Larutan Boraks (Kontrol +)",
    shortLabel: "Boraks (+)",
    dippedColor: "#B91C1C",
    liquidColor: "#FEF3C7",
    meniscusColor: "#FDE68A",
    note: "Kertas kunyit berubah menjadi merah bata (indikasi basa kuat / boraks).",
  },
  air: {
    label: "Air Murni (Kontrol −)",
    shortLabel: "Air Murni (−)",
    dippedColor: "#FACC15",
    liquidColor: "#E0F2FE",
    meniscusColor: "#BAE6FD",
    note: "Kertas kunyit tetap kuning (tidak berubah).",
  },
};

const DEFAULT_CAM_POS = new THREE.Vector3(0.4, 0.95, 4.95);
const DEFAULT_DIST = DEFAULT_CAM_POS.length();

export function TurmericTest3D() {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const controlsRef = React.useRef<OrbitControls | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const frameRef = React.useRef<number>(0);

  const stripGroupRef = React.useRef<THREE.Group | null>(null);
  const botStripMatRef = React.useRef<THREE.MeshStandardMaterial | null>(null);
  const liqMatRef = React.useRef<THREE.MeshPhysicalMaterial | null>(null);
  const liqTopMatRef = React.useRef<THREE.MeshBasicMaterial | null>(null);

  const stripTargetY = React.useRef(0.42);
  const botColorTarget = React.useRef(new THREE.Color("#FACC15"));
  const liqColorTarget = React.useRef(new THREE.Color(SAMPLES.boraks.liquidColor));
  const liqTopColorTarget = React.useRef(new THREE.Color(SAMPLES.boraks.meniscusColor));

  const [zoomPct, setZoomPct] = React.useState(100);
  const [sample, setSample] = React.useState<SampleKey>("boraks");
  const [dipped, setDipped] = React.useState(false);

  const sampleRef = React.useRef<SampleKey>("boraks");

  function updateZoomPct(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    const dist = camera.position.distanceTo(controls.target);
    setZoomPct(Math.round((DEFAULT_DIST / Math.max(dist, 0.1)) * 100));
  }

  function applyZoomFactor(factor: number) {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const dir = camera.position.clone().sub(controls.target);
    const nextLen = Math.max(2.3, Math.min(7.2, dir.length() * factor));
    dir.normalize().multiplyScalar(nextLen);
    camera.position.copy(controls.target).add(dir);
    controls.update();
    updateZoomPct(camera, controls);
  }

  function resetView() {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    controls.reset();
    camera.position.copy(DEFAULT_CAM_POS);
    controls.autoRotate = true;
    controls.update();
    setZoomPct(100);
  }

  function selectSample(next: SampleKey) {
    setSample(next);
    sampleRef.current = next;
    setDipped(false);
    stripTargetY.current = 0.42;
    botColorTarget.current.set("#FACC15");
    liqColorTarget.current.set(SAMPLES[next].liquidColor);
    liqTopColorTarget.current.set(SAMPLES[next].meniscusColor);
  }

  function toggleDip() {
    setDipped((prev) => {
      const next = !prev;
      if (next) {
        stripTargetY.current = -0.04;
        botColorTarget.current.set(SAMPLES[sampleRef.current].dippedColor);
      } else {
        stripTargetY.current = 0.42;
        botColorTarget.current.set("#FACC15");
      }
      return next;
    });
  }

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = mount.clientWidth || 360;
    const h = 380;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.copy(DEFAULT_CAM_POS);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.25;
    controls.minDistance = 2.3;
    controls.maxDistance = 7.2;
    controls.target.set(0, -0.05, 0);
    controls.update();
    controlsRef.current = controls;

    const el = renderer.domElement;
    el.style.cursor = "grab";
    const onDown = () => {
      controls.autoRotate = false;
      el.style.cursor = "grabbing";
    };
    const onUp = () => {
      el.style.cursor = "grab";
    };
    const onChange = () => updateZoomPct(camera, controls);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointerleave", onUp);
    controls.addEventListener("change", onChange);

    // Studio lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.9));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(3.5, 6, 4.5);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.65);
    fillLight.position.set(-4, 2.5, 3);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0x99f6e4, 0.75);
    rimLight.position.set(0, 3, -5);
    scene.add(rimLight);

    // Soft shadow floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.ShadowMaterial({ opacity: 0.12 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.88;
    floor.receiveShadow = true;
    scene.add(floor);

    const group = new THREE.Group();
    scene.add(group);

    // 1. Organic Bakso sample
    const baksoGeo = new THREE.SphereGeometry(0.3, 32, 32);
    const pos = baksoGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 1 + 0.06 * Math.sin(vx * 14) * Math.cos(vy * 14);
      pos.setXYZ(i, vx * n, vy * n, vz * n);
    }
    baksoGeo.computeVertexNormals();
    const bakso = new THREE.Mesh(
      baksoGeo,
      new THREE.MeshStandardMaterial({ color: 0x7c583c, roughness: 0.72, metalness: 0.05 })
    );
    bakso.position.set(-0.24, -0.53, 0.06);
    bakso.castShadow = true;
    group.add(bakso);

    // 2. Two-part Turmeric Paper Strip + Metallic Clip
    const stripGroup = new THREE.Group();
    const topStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.56, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 })
    );
    topStrip.position.y = 0.28;
    stripGroup.add(topStrip);

    const botStripMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    botStripMatRef.current = botStripMat;
    const botStrip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.025), botStripMat);
    botStrip.position.y = -0.28;
    stripGroup.add(botStrip);

    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.14, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.2 })
    );
    clip.position.y = 0.58;
    stripGroup.add(clip);

    stripGroup.position.set(0.24, 0.42, 0);
    stripGroup.rotation.z = -0.14;
    group.add(stripGroup);
    stripGroupRef.current = stripGroup;

    // 3. Warm Broth Extract Liquid
    const liqMat = new THREE.MeshPhysicalMaterial({
      color: SAMPLES.boraks.liquidColor,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      roughness: 0.1,
      clearcoat: 0.8,
    });
    liqMatRef.current = liqMat;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.76, 0.9, 56), liqMat);
    liq.position.y = -0.35;
    liq.renderOrder = 2;
    group.add(liq);

    const liqTopMat = new THREE.MeshBasicMaterial({
      color: SAMPLES.boraks.meniscusColor,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    liqTopMatRef.current = liqTopMat;
    const liqTop = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.79, 48), liqTopMat);
    liqTop.rotation.x = -Math.PI / 2;
    liqTop.position.y = 0.1;
    liqTop.renderOrder = 2;
    group.add(liqTop);

    // 4. Borosilicate Beaker + Flared Rim
    const beakerPts = [
      new THREE.Vector2(0.0, -0.85),
      new THREE.Vector2(0.76, -0.85),
      new THREE.Vector2(0.84, -0.78),
      new THREE.Vector2(0.86, 0.68),
      new THREE.Vector2(0.95, 0.78),
    ];
    const beaker = new THREE.Mesh(
      new THREE.LatheGeometry(beakerPts, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        roughness: 0.05,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
      })
    );
    beaker.renderOrder = 3;
    beaker.castShadow = true;
    group.add(beaker);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.94, 0.022, 16, 64),
      new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55, roughness: 0.1 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.78;
    group.add(rim);

    // Measurement scale (50 / 100 / 150 mL)
    const scaleCanvas = document.createElement("canvas");
    scaleCanvas.width = 512;
    scaleCanvas.height = 256;
    const sctx = scaleCanvas.getContext("2d")!;
    sctx.clearRect(0, 0, 512, 256);
    sctx.strokeStyle = "#0F766E";
    sctx.fillStyle = "#0F766E";
    sctx.lineWidth = 4;
    sctx.font = "bold 24px Consolas, monospace";
    [
      { y: 55, label: "150 mL" },
      { y: 125, label: "100 mL" },
      { y: 195, label: "50 mL" },
    ].forEach((tk) => {
      sctx.beginPath();
      sctx.moveTo(210, tk.y);
      sctx.lineTo(250, tk.y);
      sctx.stroke();
      sctx.fillText(tk.label, 258, tk.y + 8);
    });
    const scaleTex = new THREE.CanvasTexture(scaleCanvas);
    const scaleMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.862, 0.845, 1.15, 48, 1, true),
      new THREE.MeshBasicMaterial({ map: scaleTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    scaleMesh.position.y = -0.1;
    scaleMesh.renderOrder = 4;
    group.add(scaleMesh);

    const onResize = () => {
      if (!mount) return;
      const nw = mount.clientWidth || 360;
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
    };
    window.addEventListener("resize", onResize);

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      if (stripGroupRef.current) {
        stripGroupRef.current.position.y += (stripTargetY.current - stripGroupRef.current.position.y) * 0.09;
      }
      if (botStripMatRef.current) {
        botStripMatRef.current.color.lerp(botColorTarget.current, 0.08);
      }
      if (liqMatRef.current) {
        liqMatRef.current.color.lerp(liqColorTarget.current, 0.08);
      }
      if (liqTopMatRef.current) {
        liqTopMatRef.current.color.lerp(liqTopColorTarget.current, 0.08);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onUp);
      controls.removeEventListener("change", onChange);
      controls.dispose();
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

  const currentSample = SAMPLES[sample];

  return (
    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-[#0F766E]">
          Objek 3D • Gelas Uji Kertas Kunyit (Putar 360°)
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleDip}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0D625C]"
          >
            <FlaskConical className="size-3.5" />
            {dipped ? "Reset Strip" : "Celupkan Strip"}
          </button>
          <button
            type="button"
            onClick={() => applyZoomFactor(1.18)}
            className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-1.5 text-[#0F766E] hover:bg-[#F0FAF8]"
            aria-label="Zoom out"
          >
            <ZoomOut className="size-3.5" />
          </button>
          <span className="min-w-[40px] text-center text-[11px] font-medium text-[#475569]">{zoomPct}%</span>
          <button
            type="button"
            onClick={() => applyZoomFactor(0.84)}
            className="inline-flex items-center justify-center rounded-lg border border-[#D7E7E2] bg-white p-1.5 text-[#0F766E] hover:bg-[#F0FAF8]"
            aria-label="Zoom in"
          >
            <ZoomIn className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D7E7E2] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F2937] hover:bg-[#F0FAF8]"
          >
            <RotateCcw className="size-3.5 text-[#0F766E]" /> Reset Sudut
          </button>
        </div>
      </div>

      {/* Compact sample switcher */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {(["boraks", "air"] as SampleKey[]).map((key) => {
          const active = sample === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => selectSample(key)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? "border-[#0F766E] bg-[#ECFDF5] text-[#0F766E]"
                  : "border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC]"
              }`}
            >
              {SAMPLES[key].shortLabel}
            </button>
          );
        })}
        {dipped && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              sample === "boraks"
                ? "bg-[#FEE2E2] text-[#B91C1C]"
                : "bg-[#FEF3C7] text-[#A16207]"
            }`}
          >
            {sample === "boraks" ? "Berubah Merah Bata" : "Tetap Kuning"}
          </span>
        )}
      </div>

      <div
        className="relative mt-3 overflow-hidden rounded-xl border border-[#DCEAE6]"
        style={{
          background: "radial-gradient(circle at 50% 30%, #FFFFFF 0%, #EFF6F5 60%, #DCE7E5 100%)",
        }}
      >
        <div ref={mountRef} style={{ width: "100%", height: 380 }} />
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-[#DCEAE6] bg-white/90 px-3 py-1 text-[10px] text-[#64748B] shadow-sm">
            Drag 360° • Scroll zoom
          </span>
          <span className="rounded-full border border-[#DCEAE6] bg-white/90 px-3 py-1 text-[10px] font-medium text-[#1F2937] shadow-sm">
            {currentSample.label}
          </span>
        </div>
      </div>

      <p className="mt-2.5 text-center text-[11px] text-[#64748B]">
        {dipped ? currentSample.note : "Klik 'Celupkan Strip' untuk mengamati reaksi warna kertas kunyit pada sampel."}
      </p>
    </div>
  );
}
