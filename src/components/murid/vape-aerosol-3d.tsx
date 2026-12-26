"use client";

import * as React from "react";
import { RotateCcw, ZoomIn, ZoomOut, Wind } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const DEFAULT_CAM_POS = new THREE.Vector3(0.4, 0.95, 4.95);
const DEFAULT_DIST = DEFAULT_CAM_POS.length();

export function VapeAerosol3D() {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const controlsRef = React.useRef<OrbitControls | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const frameRef = React.useRef<number>(0);

  const [zoomPct, setZoomPct] = React.useState(100);
  const [showAerosol, setShowAerosol] = React.useState(true);
  const showRef = React.useRef(true);

  React.useEffect(() => {
    showRef.current = showAerosol;
  }, [showAerosol]);

  function updateZoomPct(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    const dist = camera.position.distanceTo(controls.target);
    setZoomPct(Math.round((DEFAULT_DIST / Math.max(dist, 0.1)) * 100));
  }

  function applyZoomFactor(factor: number) {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const dir = camera.position.clone().sub(controls.target);
    const nextLen = Math.max(2.6, Math.min(7.5, dir.length() * factor));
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
    controls.minDistance = 2.6;
    controls.maxDistance = 7.5;
    controls.target.set(0, 0.35, 0);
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
    floor.position.y = -1.12;
    floor.receiveShadow = true;
    scene.add(floor);

    const group = new THREE.Group();
    scene.add(group);

    // Sleek beveled metallic pod body
    const shape = new THREE.Shape();
    const pw = 0.28;
    const ph = 0.78;
    const r = 0.08;
    shape.moveTo(-pw + r, -ph);
    shape.lineTo(pw - r, -ph);
    shape.quadraticCurveTo(pw, -ph, pw, -ph + r);
    shape.lineTo(pw, ph - r);
    shape.quadraticCurveTo(pw, ph, pw - r, ph);
    shape.lineTo(-pw + r, ph);
    shape.quadraticCurveTo(-pw, ph, -pw, ph - r);
    shape.lineTo(-pw, -ph + r);
    shape.quadraticCurveTo(-pw, -ph, -pw + r, -ph);

    const podGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 6,
    });
    podGeo.center();
    const podMesh = new THREE.Mesh(
      podGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        metalness: 0.75,
        roughness: 0.22,
        clearcoat: 0.8,
      })
    );
    podMesh.position.y = -0.25;
    podMesh.castShadow = true;
    group.add(podMesh);

    // Translucent violet cartridge
    const cartMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.48, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x7c3aed,
        transparent: true,
        opacity: 0.75,
        roughness: 0.1,
        clearcoat: 1.0,
      })
    );
    cartMesh.position.y = 0.78;
    cartMesh.castShadow = true;
    group.add(cartMesh);

    // Dark mouthpiece
    const mouth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.16, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
    );
    mouth.position.y = 1.12;
    group.add(mouth);

    // Subtle LED indicator on front face
    const led = new THREE.Mesh(
      new THREE.CircleGeometry(0.04, 24),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa })
    );
    led.position.set(0, -0.58, 0.145);
    group.add(led);

    // Aerosol vapor puffs
    const vaporItems: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.07 + (i % 4) * 0.03, 20, 20),
        new THREE.MeshPhysicalMaterial({
          color: i % 3 === 0 ? 0xfca5a5 : 0xe2e8f0,
          transparent: true,
          opacity: 0.65,
          roughness: 0.4,
        })
      );
      sp.position.set(Math.sin(i * 1.1) * 0.24, 1.32 + i * 0.11, Math.cos(i * 1.1) * 0.18);
      sp.userData = { baseY: sp.position.y, phase: i * 0.55 };
      group.add(sp);
      vaporItems.push(sp);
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
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      t += 0.035;
      const active = showRef.current;
      for (const item of vaporItems) {
        item.visible = active;
        if (active) {
          item.position.y = item.userData.baseY + Math.sin(t + item.userData.phase) * 0.06;
          const s = 1 + Math.sin(t + item.userData.phase) * 0.12;
          item.scale.set(s, s, s);
        }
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
      mount.innerHTML = "";
    };
  }, []);

  return (
    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wide text-[#0F766E]">
          Objek 3D • Vape & Partikel Aerosol (Putar 360°)
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAerosol((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0D625C]"
          >
            <Wind className="size-3.5" />
            {showAerosol ? "Sembunyikan Asap" : "Tampilkan Asap"}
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

      <div
        className="relative mt-3 overflow-hidden rounded-xl border border-[#DCEAE6]"
        style={{
          background: "radial-gradient(circle at 50% 30%, #FFFFFF 0%, #EFF6F5 60%, #DCE7E5 100%)",
        }}
      >
        <div ref={mountRef} style={{ width: "100%", height: 380 }} />
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-[#DCEAE6] bg-white/90 px-3 py-1 text-[10px] text-[#64748B] shadow-sm">
            Drag 360° • Scroll zoom
          </span>
          <div className="flex items-center gap-1.5 rounded-full border border-[#DCEAE6] bg-white/90 px-2.5 py-1 text-[10px] text-[#475569] shadow-sm">
            <span className="inline-block size-2 rounded-full bg-[#FCA5A5]" />
            <span>Nikotin / zat kimia</span>
            <span className="ml-1 inline-block size-2 rounded-full bg-[#CBD5E1]" />
            <span>Uap aerosol</span>
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-center text-[11px] text-[#64748B]">
        Cairan e-liquid dipanaskan koil menjadi aerosol halus yang membawa nikotin, pelarut, dan perisa kimia ke paru-paru.
      </p>
    </div>
  );
}
