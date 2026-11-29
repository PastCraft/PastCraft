"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "motion/react";
import {
  isMobileViewport,
  useWebGLSupport,
} from "@/lib/utils/webgl";
import type { StarDensityPreset } from "@/types/community";

interface StarfieldBackgroundProps {
  density?: StarDensityPreset;
  size?: number;
  opacity?: number;
  speed?: number;
}

const DENSITY_COUNTS: Record<StarDensityPreset, number> = {
  minimal: 700,
  balanced: 1500,
  dense: 2500,
};

// Deterministic pseudo-random value so the scenery looks the same on every visit.
function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const top = hash(x0, y0) * (1 - tx) + hash(x0 + 1, y0) * tx;
  const bottom = hash(x0, y0 + 1) * (1 - tx) + hash(x0 + 1, y0 + 1) * tx;
  return top * (1 - ty) + bottom * ty;
}

const NEBULA_COLUMNS = 96;
const NEBULA_ROWS = 54;

/** Paints one pixel per block; CSS scales it up with hard edges. */
function paintBlockNebula(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const layers = [
    { rgb: "109, 40, 217", offset: 3 }, // purple
    { rgb: "14, 116, 144", offset: 41 }, // teal
  ];
  for (const { rgb, offset } of layers) {
    for (let y = 0; y < NEBULA_ROWS; y++) {
      for (let x = 0; x < NEBULA_COLUMNS; x++) {
        const value =
          smoothNoise(x / 14 + offset, y / 14 + offset) * 0.7 +
          smoothNoise(x / 5 + offset, y / 5 + offset) * 0.3;
        // Three hard steps instead of a smooth gradient.
        const step = Math.min(3, Math.floor((value - 0.52) / 0.08) + 1);
        if (step <= 0) continue;
        ctx.fillStyle = `rgba(${rgb}, ${step * 0.07})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

// Screen positions (-1..1) and cube size in pixels for the floating voxel rocks.
const ASTEROIDS = [
  { x: -0.82, y: 0.62, size: 14 },
  { x: 0.86, y: -0.46, size: 18 },
  { x: -0.68, y: -0.72, size: 10 },
  { x: 0.58, y: 0.78, size: 8 },
];

/**
 * Builds a lumpy cluster of cubes that shares one geometry and material.
 */
function createVoxelAsteroid(
  geometry: THREE.BoxGeometry,
  material: THREE.Material,
  seed: number
): THREE.Group {
  const group = new THREE.Group();
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const distance = Math.abs(x) + Math.abs(y) + Math.abs(z);
        if (distance > 1 && hash(x * 5 + z + seed, y * 3 - z) < 0.62) continue;
        const block = new THREE.Mesh(geometry, material);
        block.position.set(x, y, z);
        group.add(block);
      }
    }
  }
  return group;
}

/**
 * Layer 1 (Base deep-space backdrop) + Layer 2 (Persistent Three.js Starfield).
 * Remains visible across the entire scroll journey—including after the Earth fades out
 * and behind the footer. Supports configurable density, size, opacity, and speed,
 * mobile GPU throttling, tab-visibility pause, reduced-motion, and CSS fallback.
 */
export function StarfieldBackground({
  density = "balanced",
  size = 3,
  opacity = 0.88,
  speed = 1,
}: StarfieldBackgroundProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nebulaRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const webglSupported = useWebGLSupport();
  const [rendererFailed, setRendererFailed] = useState(false);

  const showWebGL = webglSupported && !rendererFailed;

  useEffect(() => {
    if (showWebGL && nebulaRef.current) {
      paintBlockNebula(nebulaRef.current);
    }
  }, [showWebGL]);

  useEffect(() => {
    if (!showWebGL || !containerRef.current) {
      return;
    }

    const container = containerRef.current;
    let renderer: THREE.WebGLRenderer | null = null;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
    } catch {
      const raf = window.requestAnimationFrame(() => setRendererFailed(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const mobile = isMobileViewport();
    renderer.setPixelRatio(
      mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / Math.max(window.innerHeight, 1),
      1,
      1600
    );
    camera.position.z = 500;

    const baseCount = DENSITY_COUNTS[density] ?? DENSITY_COUNTS.balanced;
    const starCount = mobile ? Math.round(baseCount * 0.55) : baseCount;

    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const palette = [
      new THREE.Color("#f8fafc"),
      new THREE.Color("#e0f2fe"),
      new THREE.Color("#bae6fd"),
      new THREE.Color("#7dd3fc"),
      new THREE.Color("#cbd5e1"),
    ];

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 1800;
      positions[i3 + 1] = (Math.random() - 0.5) * 1400;
      positions[i3 + 2] = (Math.random() - 0.5) * 1200;

      const color = palette[i % palette.length];
      const brightness = 0.55 + Math.random() * 0.45;
      colors[i3] = color.r * brightness;
      colors[i3 + 1] = color.g * brightness;
      colors[i3 + 2] = color.b * brightness;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    // Untextured points render as hard-edged squares: blocky stars.
    const material = new THREE.PointsMaterial({
      size: mobile ? Math.max(2, size - 1) : size,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      sizeAttenuation: false,
    });

    const starPoints = new THREE.Points(geometry, material);
    scene.add(starPoints);

    // Secondary distant faint dust layer for subtle depth & gentle twinkling
    const distantCount = Math.round(starCount * 0.4);
    const distantPositions = new Float32Array(distantCount * 3);
    for (let i = 0; i < distantCount; i++) {
      const i3 = i * 3;
      distantPositions[i3] = (Math.random() - 0.5) * 2200;
      distantPositions[i3 + 1] = (Math.random() - 0.5) * 1800;
      distantPositions[i3 + 2] = -300 - Math.random() * 700;
    }
    const distantGeometry = new THREE.BufferGeometry();
    distantGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(distantPositions, 3)
    );
    const baseDistantOpacity = Math.max(0.15, opacity * 0.5);
    const distantMaterial = new THREE.PointsMaterial({
      size: Math.max(1, Math.round(size * 0.5)),
      sizeAttenuation: false,
      color: new THREE.Color("#94a3b8"),
      transparent: true,
      opacity: baseDistantOpacity,
      depthWrite: false,
    });
    const distantStars = new THREE.Points(distantGeometry, distantMaterial);
    scene.add(distantStars);

    // Floating voxel asteroids near the screen edges
    scene.add(new THREE.AmbientLight("#8b9bd4", 1.1));
    const sunLight = new THREE.DirectionalLight("#ffffff", 2);
    sunLight.position.set(-1, 1, 1);
    scene.add(sunLight);
    const blockGeometry = new THREE.BoxGeometry(1, 1, 1);
    const rockMaterial = new THREE.MeshLambertMaterial({ color: "#6b6478" });
    const asteroids = ASTEROIDS.slice(0, mobile ? 2 : ASTEROIDS.length).map(
      (_, index) => {
        const rock = createVoxelAsteroid(blockGeometry, rockMaterial, index * 11);
        rock.rotation.set(0.5 + index, 0.7 * index, 0);
        scene.add(rock);
        return rock;
      }
    );

    let elapsed = 0;

    const placeAsteroids = () => {
      // Half of the visible height at z = 0 for this camera.
      const halfHeight =
        Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const unitsPerPixel = (halfHeight * 2) / Math.max(window.innerHeight, 1);
      asteroids.forEach((rock, index) => {
        const { x, y, size: blockSize } = ASTEROIDS[index];
        // Slow looping drift around the home spot, different for each rock.
        const phase = index * 1.7;
        const driftX =
          Math.sin(elapsed * 0.35 + phase) * 45 +
          Math.sin(elapsed * 0.13 + phase * 2) * 30;
        const driftY =
          Math.cos(elapsed * 0.45 + phase) * 35 +
          Math.sin(elapsed * 0.17 + phase) * 20;
        rock.position.set(
          x * halfHeight * camera.aspect + driftX * unitsPerPixel,
          y * halfHeight + driftY * unitsPerPixel,
          0
        );
        rock.scale.setScalar(blockSize * unitsPerPixel);
      });
    };
    placeAsteroids();

    let frameId: number | null = null;
    let isPageHidden = document.visibilityState === "hidden";

    const renderSingleFrame = () => {
      if (renderer) {
        renderer.render(scene, camera);
      }
    };

    const animate = () => {
      if (isPageHidden || prefersReducedMotion) {
        frameId = null;
        return;
      }
      elapsed += 0.016 * speed;
      starPoints.rotation.y += 0.00014 * speed;
      starPoints.rotation.x += 0.00004 * speed;
      distantStars.rotation.y += 0.00006 * speed;
      placeAsteroids();
      asteroids.forEach((rock, index) => {
        rock.rotation.x += 0.0012 * speed;
        rock.rotation.y += (0.0016 + index * 0.0003) * speed;
      });
      // Restrained gentle twinkle on distant star dust
      distantMaterial.opacity =
        baseDistantOpacity * (0.85 + 0.15 * Math.sin(elapsed * 1.4));

      if (renderer) {
        renderer.render(scene, camera);
      }
      frameId = window.requestAnimationFrame(animate);
    };

    renderSingleFrame();
    if (!prefersReducedMotion && !isPageHidden) {
      frameId = window.requestAnimationFrame(animate);
    }

    const handleVisibilityChange = () => {
      isPageHidden = document.visibilityState === "hidden";
      if (!isPageHidden && !prefersReducedMotion && frameId === null) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    const handleResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      placeAsteroids();
      renderSingleFrame();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("resize", handleResize);

      geometry.dispose();
      material.dispose();
      distantGeometry.dispose();
      distantMaterial.dispose();
      blockGeometry.dispose();
      rockMaterial.dispose();
      renderer?.dispose();

      if (renderer?.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [showWebGL, density, size, opacity, speed, prefersReducedMotion]);

  return (
    <div
      aria-hidden="true"
      data-testid="persistent-starfield"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      style={{
        background:
          "radial-gradient(ellipse 85% 60% at 50% 20%, rgba(12, 27, 58, 0.52) 0%, rgba(5, 11, 26, 0.88) 52%, #02050e 100%)",
      }}
    >
      <div
        className="absolute inset-0 opacity-50"
        style={{
          background:
            "radial-gradient(circle at 75% 15%, rgba(56, 189, 248, 0.07), transparent 45%), radial-gradient(circle at 20% 80%, rgba(37, 99, 235, 0.06), transparent 50%)",
        }}
      />

      {showWebGL ? (
        <>
          <canvas
            ref={nebulaRef}
            width={NEBULA_COLUMNS}
            height={NEBULA_ROWS}
            className="absolute inset-0 h-full w-full object-cover [image-rendering:pixelated]"
          />
          <div ref={containerRef} className="absolute inset-0" />
        </>
      ) : (
        <div
          data-testid="starfield-fallback"
          className="absolute inset-0 opacity-75"
          style={{
            backgroundImage:
              "radial-gradient(1.5px 1.5px at 18% 24%, rgba(255,255,255,0.85), transparent), radial-gradient(1px 1px at 42% 68%, rgba(186,230,253,0.8), transparent), radial-gradient(1.5px 1.5px at 76% 32%, rgba(255,255,255,0.9), transparent), radial-gradient(1px 1px at 88% 77%, rgba(125,211,252,0.75), transparent), radial-gradient(1.2px 1.2px at 61% 14%, rgba(241,245,249,0.8), transparent), radial-gradient(1px 1px at 29% 85%, rgba(186,230,253,0.7), transparent), radial-gradient(1.4px 1.4px at 11% 58%, rgba(255,255,255,0.75), transparent)",
            backgroundSize: "340px 340px",
          }}
        />
      )}
    </div>
  );
}
