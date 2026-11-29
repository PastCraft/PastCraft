"use client";

import { useState, type RefObject } from "react";
import { MapPin, X } from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { formatNumber } from "@/lib/utils/format";
import { OrbitGlobeCanvas } from "./OrbitGlobeCanvas";
import type { CommunityLocation, GlobeTexturePreset } from "@/types/community";

interface HeroGlobeBackdropProps {
  heroRef: RefObject<HTMLElement | null>;
  locations: CommunityLocation[];
  texturePreset?: GlobeTexturePreset;
  showArcs?: boolean;
  onInspectLocation?: (location: CommunityLocation) => void;
}

/**
 * Layer 3 — Transparent React Globe.gl backdrop connected to Hero scroll progress.
 * - Mobile: Raised toward the upper viewport so the Earth sits cleanly above hero copy
 *   and supports 360-degree touch rotation.
 * - Desktop (PC): Large right-shifted 3D Earth framing the hero with 360-degree drag rotation
 *   (wheel zoom stays disabled so vertical page scrolling glides smoothly).
 */
export function HeroGlobeBackdrop({
  heroRef,
  locations,
  texturePreset = "deep-ocean",
  showArcs = true,
  onInspectLocation,
}: HeroGlobeBackdropProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isFullyHidden, setIsFullyHidden] = useState(false);
  const [isInteractiveZone, setIsInteractiveZone] = useState(true);
  const [hoveredOrClickedHub, setHoveredOrClickedHub] =
    useState<CommunityLocation | null>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  const opacity = useTransform(
    smoothProgress,
    [0, 0.24, 0.72, 0.96],
    [1, 0.94, 0.22, 0]
  );
  const scale = useTransform(
    smoothProgress,
    [0, 0.96],
    prefersReducedMotion ? [1, 1] : [1, 0.84]
  );
  const translateY = useTransform(
    smoothProgress,
    [0, 0.96],
    prefersReducedMotion ? [0, 0] : [0, -96]
  );

  useMotionValueEvent(opacity, "change", (latest) => {
    const shouldHide = latest <= 0.015;
    if (shouldHide !== isFullyHidden) {
      setIsFullyHidden(shouldHide);
    }
    const shouldInteract = latest > 0.35;
    if (shouldInteract !== isInteractiveZone) {
      setIsInteractiveZone(shouldInteract);
    }
  });

  const handleHeroMarkerClick = (loc: CommunityLocation) => {
    setHoveredOrClickedHub(loc);
    onInspectLocation?.(loc);
  };

  return (
    <motion.div
      data-testid="hero-globe-backdrop"
      style={{
        opacity,
        scale,
        y: translateY,
      }}
      className={`fixed inset-0 z-[1] flex items-start justify-center pt-10 sm:pt-12 lg:items-center lg:pt-0 pointer-events-none select-none ${
        isFullyHidden ? "invisible" : "visible"
      }`}
    >
      <div className="relative flex h-[min(96vw,430px)] w-[min(96vw,430px)] -translate-y-3 items-center justify-center sm:h-[min(86vw,540px)] sm:w-[min(86vw,540px)] sm:-translate-y-4 lg:h-[min(96vh,980px)] lg:w-[min(96vh,980px)] lg:translate-x-[20%] lg:translate-y-0 xl:h-[min(102vh,1140px)] xl:w-[min(102vh,1140px)] xl:translate-x-[22%]">
        {/* Soft atmospheric halo behind Earth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[8%] rounded-full blur-3xl opacity-50"
          style={{
            background:
              "radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(37, 99, 235, 0.1) 55%, transparent 75%)",
          }}
        />

        {/* Circular Earth interactive hit region (360 rotatable on both phone & desktop; wheel zoom off so page scroll works) */}
        <div
          aria-label="Interactive 3D PastCraft globe — drag to rotate 360 degrees"
          className={`relative h-[90%] w-[90%] overflow-hidden rounded-full lg:h-[92%] lg:w-[92%] ${
            isInteractiveZone
              ? "pointer-events-auto touch-none cursor-grab active:cursor-grabbing"
              : "pointer-events-none"
          }`}
        >
          <OrbitGlobeCanvas
            locations={locations}
            texturePreset={texturePreset}
            showArcs={showArcs}
            interactive={isInteractiveZone}
            enableZoom={false}
            autoRotate={true}
            autoRotateSpeed={0.34}
            onSelectLocation={handleHeroMarkerClick}
            paused={isFullyHidden}
            reducedMotion={prefersReducedMotion}
            initialAltitude={1.72}
            mobileAltitude={2.05}
          />
        </div>

        {/* Compact hub preview badge when visitor clicks or taps a marker on the Hero globe */}
        {hoveredOrClickedHub && isInteractiveZone && (
          <div className="pointer-events-auto absolute bottom-2 left-1/2 z-20 flex w-max max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-2xl border border-sky-400/35 bg-slate-950/90 px-4 py-2.5 text-xs text-slate-100 shadow-[0_12px_32px_rgba(2,5,14,0.75)] backdrop-blur-xl lg:right-8 lg:bottom-14 lg:left-auto lg:translate-x-0">
            <MapPin className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">
                {hoveredOrClickedHub.city}, {hoveredOrClickedHub.country}
              </p>
              <p className="text-[11px] text-sky-300">
                {formatNumber(hoveredOrClickedHub.member_count)} members ·{" "}
                <a href="#world" className="underline hover:text-white">
                  Inspect in Our World
                </a>
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss hub preview"
              onClick={() => setHoveredOrClickedHub(null)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
