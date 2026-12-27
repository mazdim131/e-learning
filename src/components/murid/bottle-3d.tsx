"use client";

import * as React from "react";
import { RotateCcw, ZoomIn, ZoomOut, Layers } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type Props = {
  title?: string;
  brand?: string;
  volume?: string;
  composition: string[];
};

const DEFAULT_CAM_POS = new THREE.Vector3(0.4, 0.95, 4.95);
const DEFAULT_DIST = DEFAULT_CAM_POS.length();

const LABEL_IMAGE_URL = "/images/lkpd/lkpd1-komposisi.jpg";

function makeWrapLabelTexture(opts: { brand: string; composition: string[]; onImageReady?: () => void }) {
  const W = 2048;
  const H = 640;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const drawFrontPanel = () => {
    // Seamless green background matching the real Sprite Waterlymon label
    ctx.fillStyle = "#008B47";
    ctx.fillRect(0, 0, W, H);

    // Subtle white wave along top edge to flow into the real label image
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 74);
    ctx.bezierCurveTo(W * 0.78, 12, W * 0.62, 118, W * 0.5, 86);
    ctx.bezierCurveTo(W * 0.32, 12, W * 0.16, 118, 0, 72);
    ctx.closePath();
    ctx.fill();

    // Front half (0 - 1024): clean front branding matching the back image
    const fx = 512;
    ctx.textAlign = "center";

    // Yellow-green lemon lime accent circle behind brand
    const glow = ctx.createRadialGradient(fx, 300, 20, fx, 300, 220);
    glow.addColorStop(0, "rgba(182, 235, 76, 0.35)");
    glow.addColorStop(1, "rgba(0, 139, 71, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, 300, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#D9F99D";
    ctx.font = "italic 900 44px Arial, Helvetica, sans-serif";
    ctx.fillText("Sprite", fx, 240);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "italic 900 72px Arial, Helvetica, sans-serif";
    ctx.fillText("WATERLYMON", fx, 314);

    ctx.fillStyle = "#FEF08A";
    ctx.font = "700 22px Arial, Helvetica, sans-serif";
    ctx.fillText("DENGAN LEMON LIME", fx, 354);

    // Volume pill
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(fx - 96, 392, 192, 46, 23);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 22px Arial, Helvetica, sans-serif";
    ctx.fillText("ISI BERSIH 425 ml", fx, 423);

    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 18px Arial, Helvetica, sans-serif";
    ctx.fillText("↻ Putar 180° untuk Komposisi Asli", fx, 515);
  };

  drawFrontPanel();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  // Load real composition image onto the back panel (right half: 1024 - 2048) without stretching
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    drawFrontPanel();
    const backX = 1024;
    const backW = 1024;
    const scale = Math.min(backW / img.width, H / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const offsetX = backX + (backW - drawW) / 2;
    const offsetY = (H - drawH) / 2;

    // Fill back side seam with matching green before drawing centered 1:1 image
    ctx.fillStyle = "#008B47";
    ctx.fillRect(backX, 0, backW, H);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(backX, 0, backW, Math.max(offsetY + 2, 18));

    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    texture.needsUpdate = true;
    opts.onImageReady?.();
  };
  img.src = LABEL_IMAGE_URL;

  return texture;
}

function detectWebGLSupport() {
  try {
    if (typeof window === "undefined" || !window.WebGLRenderingContext) return false;
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

export function Bottle3D({
  title = "Minuman Biru Raka",
  brand = "BLUE FIZZ",
  composition,
}: Props) {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const controlsRef = React.useRef<OrbitControls | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const frameRef = React.useRef<number>(0);

  const [zoomPct, setZoomPct] = React.useState(100);
  const [show2D, setShow2D] = React.useState(false);
  const [fallbackReason, setFallbackReason] = React.useState<string | null>(null);

  const compositionKey = JSON.stringify(composition);

  function updateZoomPct(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    const dist = camera.position.distanceTo(controls.target);
    setZoomPct(Math.round((DEFAULT_DIST / Math.max(dist, 0.1)) * 100));
  }

  function applyZoomFactor(factor: number) {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const dir = camera.position.clone().sub(controls.target);
    const nextLen = Math.max(2.6, Math.min(7.2, dir.length() * factor));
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

  React.useEffect(() => {
    if (show2D) return;
    const mount = mountRef.current;
    if (!mount) return;

    if (!detectWebGLSupport()) {
      setFallbackReason("Browser tidak mendukung WebGL — menampilkan sisi depan & belakang botol");
      return;
    }

    const w = mount.clientWidth || 360;
    const h = 380;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallbackReason("Inisialisasi WebGL gagal — menampilkan tampilan cadangan 2D");
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.copy(DEFAULT_CAM_POS);
    cameraRef.current = camera;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackReason("Konteks WebGL terhenti — menampilkan tampilan 2D");
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    // Node ini milik React: jangan pakai innerHTML. Hanya append canvas milik Three.js.
    if (renderer.domElement.parentNode !== mount) {
      mount.appendChild(renderer.domElement);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.25;
    controls.minDistance = 2.6;
    controls.maxDistance = 7.2;
    controls.target.set(0, 0.05, 0);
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
    floor.position.y = -1.18;
    floor.receiveShadow = true;
    scene.add(floor);

    const group = new THREE.Group();
    scene.add(group);

    // Bottle outer glass/PET shell
    const bottlePts = [
      new THREE.Vector2(0.0, -1.12),
      new THREE.Vector2(0.52, -1.12),
      new THREE.Vector2(0.60, -1.04),
      new THREE.Vector2(0.62, -0.75),
      new THREE.Vector2(0.56, -0.45),
      new THREE.Vector2(0.56, 0.25),
      new THREE.Vector2(0.61, 0.42),
      new THREE.Vector2(0.57, 0.68),
      new THREE.Vector2(0.28, 1.02),
      new THREE.Vector2(0.24, 1.18),
      new THREE.Vector2(0.27, 1.20),
      new THREE.Vector2(0.23, 1.23),
    ];
    const bottleMesh = new THREE.Mesh(
      new THREE.LatheGeometry(bottlePts, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.95,
        side: THREE.DoubleSide,
      })
    );
    bottleMesh.renderOrder = 2;
    bottleMesh.castShadow = true;
    group.add(bottleMesh);

    // Sparkling lemon-lime liquid
    const liqPts = [
      new THREE.Vector2(0.0, -1.08),
      new THREE.Vector2(0.49, -1.08),
      new THREE.Vector2(0.56, -1.0),
      new THREE.Vector2(0.58, -0.74),
      new THREE.Vector2(0.525, -0.45),
      new THREE.Vector2(0.525, 0.25),
      new THREE.Vector2(0.57, 0.42),
      new THREE.Vector2(0.52, 0.64),
      new THREE.Vector2(0.0, 0.64),
    ];
    const liqMesh = new THREE.Mesh(
      new THREE.LatheGeometry(liqPts, 56),
      new THREE.MeshPhysicalMaterial({
        color: 0xd9f99d,
        emissive: 0x65a30d,
        emissiveIntensity: 0.14,
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
        clearcoat: 0.9,
      })
    );
    liqMesh.renderOrder = 1;
    group.add(liqMesh);

    // Meniscus ring
    const meniscus = new THREE.Mesh(
      new THREE.RingGeometry(0.02, 0.52, 48),
      new THREE.MeshBasicMaterial({ color: 0xecfccb, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    meniscus.rotation.x = -Math.PI / 2;
    meniscus.position.y = 0.645;
    group.add(meniscus);

    // Matching Sprite green cap & neck ring
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0x008b47,
      roughness: 0.25,
      clearcoat: 0.7,
      clearcoatRoughness: 0.15,
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.265, 0.22, 48), capMat);
    cap.position.y = 1.31;
    cap.castShadow = true;
    group.add(cap);

    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.024, 16, 48), capMat);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 1.19;
    group.add(capRing);

    // Wrap-around front & real-image back label
    const labelTex = makeWrapLabelTexture({ brand, composition });
    const labelMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.572, 0.572, 0.94, 64, 1, true),
      new THREE.MeshPhysicalMaterial({
        map: labelTex,
        roughness: 0.25,
        clearcoat: 0.55,
      })
    );
    labelMesh.position.y = -0.1;
    group.add(labelMesh);

    // Animated rising bubbles inside the liquid
    const bubbles: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.032 + (i % 3) * 0.012, 16, 16),
        new THREE.MeshPhysicalMaterial({
          color: i % 3 === 0 ? 0xfef08a : 0xffffff,
          transparent: true,
          opacity: 0.85,
          roughness: 0.05,
          clearcoat: 1.0,
        })
      );
      const angle = (i / 16) * Math.PI * 2;
      const rad = 0.22 + (i % 3) * 0.09;
      p.position.set(Math.cos(angle) * rad, -0.9 + (i % 6) * 0.24, Math.sin(angle) * rad);
      p.userData = { baseY: p.position.y, phase: i * 0.6 };
      group.add(p);
      bubbles.push(p);
    }

    const onResize = () => {
      if (!mount) return;
      const nw = mount.clientWidth || 360;
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
    };
    window.addEventListener("resize", onResize);

    let t = 0;
    let disposed = false;
    const animate = () => {
      if (disposed) return;
      frameRef.current = requestAnimationFrame(animate);
      t += 0.035;
      for (const b of bubbles) {
        b.position.y = b.userData.baseY + Math.sin(t + b.userData.phase) * 0.09;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", onResize);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onUp);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controls.removeEventListener("change", onChange);
      controls.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      labelTex.dispose();
      renderer.forceContextLoss();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      if (controlsRef.current === controls) controlsRef.current = null;
      if (cameraRef.current === camera) cameraRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, compositionKey, show2D]);

  const is2DActive = show2D || !!fallbackReason;

  return (
    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-[#0F766E]">
          Objek 3D • Botol {title} (Putar 360°)
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {!is2DActive && (
            <>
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
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setFallbackReason(null);
              setShow2D((v) => !v);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D7E7E2] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F2937] hover:bg-[#F0FAF8]"
          >
            <Layers className="size-3.5 text-[#0F766E]" />
            {is2DActive ? "Tampilan 3D" : "Tampilan 2D"}
          </button>
          {!is2DActive && (
            <button
              type="button"
              onClick={resetView}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D7E7E2] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F2937] hover:bg-[#F0FAF8]"
            >
              <RotateCcw className="size-3.5 text-[#0F766E]" /> Reset Sudut
            </button>
          )}
        </div>
      </div>

      <div className="mt-3">
        {is2DActive ? (
          <div className="space-y-2.5 rounded-xl border border-[#DCEAE6] bg-[#F8FAFC] p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-semibold text-[#B45309]">
                Tampilan Label 2D
              </span>
              <span className="text-[#64748B]">
                {fallbackReason || "Mode baca label kemasan aktif"}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#DCEAE6] bg-white p-2 sm:col-span-2">
                <span className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#008B47]">
                  Label Komposisi Asli (Sisi Belakang Botol)
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={LABEL_IMAGE_URL}
                  alt="Label komposisi asli pada botol"
                  className="max-h-[380px] w-auto rounded-lg object-contain"
                />
              </div>
            </div>
          </div>
        ) : (
          <div
            className="relative overflow-hidden rounded-xl border border-[#DCEAE6]"
            style={{
              background: "radial-gradient(circle at 50% 30%, #FFFFFF 0%, #EFF6F5 60%, #DCE7E5 100%)",
            }}
          >
            <div ref={mountRef} style={{ width: "100%", height: 380 }} />
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-[#DCEAE6] bg-white/90 px-3 py-1 text-[10px] text-[#64748B] shadow-sm">
              Drag 360° • Scroll zoom • Putar ke belakang untuk komposisi
            </div>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-center text-[11px] text-[#64748B]">
        Geser (drag) untuk memutar objek <strong>360°</strong> ke segala arah • Gulir untuk zoom. Putar ke sisi belakang botol untuk membaca komposisi INS.
      </p>
    </div>
  );
}
