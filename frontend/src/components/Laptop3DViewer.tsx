"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

interface Laptop3DViewerProps {
  activeIssue?: string;
  height?: number;
  modelUrl?: string;
}

export function Laptop3DViewer({
  activeIssue = "Screen",
  height = 250,
  modelUrl,
}: Laptop3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const issueRef = useRef(activeIssue);
  issueRef.current = activeIssue;
  const [usingGltf, setUsingGltf] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, el.clientWidth / height, 0.1, 100);
    camera.position.set(0, 2.1, 4.2);
    camera.lookAt(0, 0.45, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(el.clientWidth, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.appendChild(renderer.domElement);

    // Studio 3-point lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.75));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);
    const rimCyan = new THREE.PointLight(0x06b6d4, 2.2, 12);
    rimCyan.position.set(-3, 2.5, -2);
    scene.add(rimCyan);
    const rimIndigo = new THREE.PointLight(0x6366f1, 1.6, 12);
    rimIndigo.position.set(3, 1.5, 2);
    scene.add(rimIndigo);

    const root = new THREE.Group();
    scene.add(root);

    let mixer: THREE.AnimationMixer | null = null;
    const disposables: Array<{ dispose: () => void }> = [];

    // Procedural MacBook-style fallback (used if /models/laptop.glb is not yet placed)
    const fallbackGroup = new THREE.Group();
    root.add(fallbackGroup);

    const alumMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.85 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 });
    const keyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.25, emissive: 0x000000 });
    const trackpadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.6, emissive: 0x000000 });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3, metalness: 0.7, emissive: 0x06b6d4, emissiveIntensity: 0.2 });
    disposables.push(alumMat, darkMat, keyMat, trackpadMat, coreMat);

    // Sleek unibody base
    const baseGeo = new THREE.BoxGeometry(2.7, 0.09, 1.85);
    const base = new THREE.Mesh(baseGeo, alumMat);
    fallbackGroup.add(base);
    disposables.push(baseGeo);

    // Keyboard recessed well + individual keycap rows
    const wellGeo = new THREE.BoxGeometry(2.3, 0.02, 0.88);
    const well = new THREE.Mesh(wellGeo, darkMat);
    well.position.set(0, 0.045, -0.22);
    fallbackGroup.add(well);
    disposables.push(wellGeo);

    const capGeo = new THREE.BoxGeometry(0.14, 0.02, 0.13);
    disposables.push(capGeo);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 12; c++) {
        const cap = new THREE.Mesh(capGeo, keyMat);
        cap.position.set(-0.99 + c * 0.18, 0.058, -0.56 + r * 0.17);
        fallbackGroup.add(cap);
      }
    }

    // Glass trackpad
    const tpGeo = new THREE.BoxGeometry(0.95, 0.015, 0.55);
    const tp = new THREE.Mesh(tpGeo, trackpadMat);
    tp.position.set(0, 0.048, 0.56);
    fallbackGroup.add(tp);
    disposables.push(tpGeo);

    // Internal thermal/motherboard bar indicator
    const coreGeo = new THREE.BoxGeometry(1.5, 0.02, 0.12);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(0, 0.048, -0.78);
    fallbackGroup.add(core);
    disposables.push(coreGeo);

    // Screen canvas texture showing Dude Station UI
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 512, 320);
      grad.addColorStop(0, "#070b12");
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = "#06b6d4";
      ctx.font = "bold 24px Inter, sans-serif";
      ctx.fillText("⚡ Dude Station · AI Diagnostic", 36, 62);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "16px Inter, sans-serif";
      ctx.fillText("3D Hardware Scan Active · Ready for Dispatch", 36, 98);
      ctx.strokeStyle = "#06b6d4";
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 128, 440, 140);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 20px monospace";
      ctx.fillText("STATUS: 94% SLA HEALTH · L1-L3 READY", 58, 205);
    }
    const scrTex = new THREE.CanvasTexture(canvas);
    const scrMat = new THREE.MeshStandardMaterial({ map: scrTex, emissiveMap: scrTex, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.15 });
    disposables.push(scrTex, scrMat);

    // Lid + Bezel + Display
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.045, -0.9);
    lidGroup.rotation.x = -0.3;
    fallbackGroup.add(lidGroup);

    const lidGeo = new THREE.BoxGeometry(2.7, 1.72, 0.055);
    const lid = new THREE.Mesh(lidGeo, alumMat);
    lid.position.set(0, 0.86, 0);
    lidGroup.add(lid);

    const bezelGeo = new THREE.BoxGeometry(2.58, 1.6, 0.02);
    const bezel = new THREE.Mesh(bezelGeo, darkMat);
    bezel.position.set(0, 0.86, 0.025);
    lidGroup.add(bezel);

    const scrGeo = new THREE.PlaneGeometry(2.44, 1.46);
    const scr = new THREE.Mesh(scrGeo, scrMat);
    scr.position.set(0, 0.86, 0.037);
    lidGroup.add(scr);
    disposables.push(lidGeo, bezelGeo, scrGeo);

    // Try loading custom .glb model only when modelUrl is explicitly provided
    let cancelled = false;
    if (modelUrl) {
      const loader = new GLTFLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          if (cancelled) return;
          fallbackGroup.visible = false;
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 2.8 / maxDim;
          model.scale.setScalar(scale);
          const center = box.getCenter(new THREE.Vector3());
          model.position.sub(center.multiplyScalar(scale));
          model.position.y += 0.35;
          root.add(model);
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            gltf.animations.forEach((clip) => mixer?.clipAction(clip).play());
          }
          setUsingGltf(true);
        },
        undefined,
        () => {
          // Fallback already visible
        }
      );
    }

    // Pointer orbit
    let dragging = false;
    let prevX = 0;
    let targetRotY = -0.35;
    const onDown = (e: PointerEvent) => { dragging = true; prevX = e.clientX; };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      targetRotY += (e.clientX - prevX) * 0.01;
      prevX = e.clientX;
    };
    const onUp = () => { dragging = false; };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const ro = new ResizeObserver(() => {
      if (!el) return;
      camera.aspect = el.clientWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, height);
    });
    ro.observe(el);

    let raf = 0;
    let prevTime = performance.now();
    let elapsed = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      elapsed += dt;
      if (mixer) mixer.update(dt);
      if (!dragging) targetRotY += 0.004;
      root.rotation.y += (targetRotY - root.rotation.y) * 0.08;

      if (fallbackGroup.visible) {
        const pulse = 0.45 + 0.35 * Math.sin(elapsed * 4);
        const iss = issueRef.current.toLowerCase();
        lidGroup.rotation.x = -0.28 + Math.sin(elapsed * 1.2) * 0.04;
        keyMat.emissive.setHex(iss.includes("key") ? 0x06b6d4 : 0x000000);
        keyMat.emissiveIntensity = iss.includes("key") ? pulse : 0;
        trackpadMat.emissive.setHex(iss.includes("batt") ? 0x6366f1 : 0x000000);
        trackpadMat.emissiveIntensity = iss.includes("batt") ? pulse : 0;
        coreMat.emissive.setHex(iss.includes("power") || iss.includes("heat") || iss.includes("slow") ? 0xef4444 : 0x06b6d4);
        coreMat.emissiveIntensity = iss.includes("power") || iss.includes("heat") ? pulse * 1.3 : 0.25;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (dom.parentNode === el) el.removeChild(dom);
    };
  }, [height, modelUrl]);

  return (
    <div className="laptop-3d-bg relative w-full overflow-hidden rounded-2xl border border-[var(--border)]">
      <div ref={mountRef} style={{ height }} className="w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full bg-slate-900/75 px-3 py-1 text-[10px] font-bold text-cyan-300 backdrop-blur">
        <span className="h-1.5 w-1.5 animate-ping rounded-full bg-cyan-400" />
        {usingGltf ? "Animated GLB Model" : `3D Studio · ${activeIssue}`}
      </div>
      <div className="pointer-events-none absolute right-3 bottom-2.5 rounded-full bg-slate-900/60 px-2.5 py-0.5 text-[10px] text-slate-200 backdrop-blur">
        {usingGltf ? "Drag to inspect" : "Drag to rotate"}
      </div>
    </div>
  );
}
