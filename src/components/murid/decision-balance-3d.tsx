"use client";

import * as React from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const DEFAULT_CAM_POS = new THREE.Vector3(0.4, 0.95, 4.95);
const DEFAULT_DIST = DEFAULT_CAM_POS.length();

export function DecisionBalance3D() {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const controlsRef = React.useRef<OrbitControls | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const frameRef = React.useRef<number>(0);

  const [zoomPct, setZoomPct] = React.useState(100);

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
    floor.position.y = -1.06;
    floor.receiveShadow = true;
    scene.add(floor);

    const group = new THREE.Group();
    scene.add(group);

    // Teal sculpted pedestal
    const pedPts = [
      new THREE.Vector2(0.0, -1.04),
      new THREE.Vector2(0.66, -1.04),
      new THREE.Vector2(0.6, -0.92),
      new THREE.Vector2(0.24, -0.8),
      new THREE.Vector2(0.11, -0.55),
      new THREE.Vector2(0.085, 0.65),
      new THREE.Vector2(0.17, 0.74),
      new THREE.Vector2(0.0, 0.9),
    ];
    const ped = new THREE.Mesh(
      new THREE.LatheGeometry(pedPts, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0x0f766e,
        metalness: 0.45,
        roughness: 0.22,
        clearcoat: 0.8,
      })
    );
    ped.castShadow = true;
    group.add(ped);

    // Gold base ring
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.61, 0.025, 16, 48),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.2 })
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -0.92;
    group.add(baseRing);

    // Pivot Group (tilted left: Bukti Ilmiah, Kesehatan, & Adab is heavier)
    const tilt = 0.14;
    const scalePivot = new THREE.Group();
    scalePivot.position.y = 0.72;
    scalePivot.rotation.z = tilt;
    group.add(scalePivot);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.82,
      roughness: 0.18,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.15, 24), brassMat);
    beam.rotation.z = Math.PI / 2;
    beam.castShadow = true;
    scalePivot.add(beam);

    // Center hub & pointer needle
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 24), brassMat);
    scalePivot.add(hub);
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34, 16), brassMat);
    needle.position.y = -0.22;
    needle.rotation.z = Math.PI;
    scalePivot.add(needle);

    // Two hanging pans + 3 gold cords + weights
    [-1.02, 1.02].forEach((xPos, idx) => {
      const tipKnob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 20), brassMat);
      tipKnob.position.set(xPos, 0, 0);
      scalePivot.add(tipKnob);

      const hanger = new THREE.Group();
      hanger.position.set(xPos, 0, 0);
      hanger.rotation.z = -tilt; // keep pan horizontal against gravity
      scalePivot.add(hanger);

      const panDrop = -0.78;
      const pan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.28, 0.09, 36),
        new THREE.MeshPhysicalMaterial({
          color: idx === 0 ? 0x0f766e : 0xdc2626,
          metalness: 0.35,
          roughness: 0.25,
          clearcoat: 0.7,
        })
      );
      pan.position.y = panDrop;
      pan.castShadow = true;
      hanger.add(pan);

      // 3 gold hanging cords
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
        const rx = Math.cos(ang) * 0.36;
        const rz = Math.sin(ang) * 0.36;
        const start = new THREE.Vector3(0, 0, 0);
        const end = new THREE.Vector3(rx, panDrop + 0.03, rz);
        const dist = start.distanceTo(end);
        const cord = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, dist, 8),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 })
        );
        cord.position.copy(start).add(end).multiplyScalar(0.5);
        cord.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
        hanger.add(cord);
      });

      if (idx === 0) {
        // Left (heavier): 3 stacked blocks — Bukti Ilmiah, Kesehatan, & Adab
        [0x14b8a6, 0x0d9488, 0x0f766e].forEach((bCol, bIdx) => {
          const blk = new THREE.Mesh(
            new THREE.BoxGeometry(0.28 - bIdx * 0.04, 0.13, 0.28 - bIdx * 0.04),
            new THREE.MeshPhysicalMaterial({ color: bCol, roughness: 0.25, clearcoat: 0.6 })
          );
          blk.position.y = panDrop + 0.11 + bIdx * 0.13;
          blk.rotation.y = bIdx * 0.25;
          blk.castShadow = true;
          hanger.add(blk);
        });
      } else {
        // Right (lighter): 1 small block — Tekanan Teman
        const lightBlk = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.12, 0.18),
          new THREE.MeshPhysicalMaterial({ color: 0xf87171, roughness: 0.35 })
        );
        lightBlk.position.y = panDrop + 0.1;
        lightBlk.castShadow = true;
        hanger.add(lightBlk);
      }
    });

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
          Objek 3D • Neraca Keputusan Ilmiah (Putar 360°)
        </div>
        <div className="flex items-center gap-1.5">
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
            <span className="inline-block size-2 rounded-full bg-[#0F766E]" />
            <span>Bukti Ilmiah & Adab</span>
            <span className="ml-1 inline-block size-2 rounded-full bg-[#DC2626]" />
            <span>Tekanan Teman</span>
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-center text-[11px] text-[#64748B]">
        Sisi kiri memuat Bukti Ilmiah, Kesehatan, &amp; Adab (lebih berat), sedangkan sisi kanan memuat tekanan teman jangka pendek.
      </p>
    </div>
  );
}
