import { useEffect, useRef } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroGlobeBackdrop } from "@/components/three/HeroGlobeBackdrop";
import { OrbitGlobeCanvas } from "@/components/three/OrbitGlobeCanvas";
import { SEED_LOCATIONS } from "@/lib/data/seed";
import * as webglUtils from "@/lib/utils/webgl";

const mockControls = {
  enableZoom: false,
  enablePan: true,
  enableRotate: false,
  minDistance: 0,
  maxDistance: 0,
  minAzimuthAngle: 0,
  maxAzimuthAngle: 0,
  minPolarAngle: 0,
  maxPolarAngle: 0,
  enableDamping: false,
  dampingFactor: 0,
  autoRotate: false,
  autoRotateSpeed: 0,
  rotateSpeed: 0.3,
  listeners: new Map<string, Set<() => void>>(),
  addEventListener(event: string, fn: () => void) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn);
  },
  removeEventListener(event: string, fn: () => void) {
    this.listeners.get(event)?.delete(fn);
  },
};

const mockPointOfView = vi.fn(() => ({ lat: 22, lng: 12, altitude: 1.72 }));

vi.mock("@/components/three/GlobeClient", () => ({
  default: function MockGlobeClient({
    globeRef,
    onGlobeReady,
  }: {
    globeRef?: React.RefObject<unknown>;
    onGlobeReady?: () => void;
  }) {
    useEffect(() => {
      if (globeRef && typeof globeRef === "object") {
        (globeRef as { current: unknown }).current = {
          controls: () => mockControls,
          pointOfView: mockPointOfView,
          pauseAnimation: vi.fn(),
          resumeAnimation: vi.fn(),
        };
      }
      onGlobeReady?.();
    }, [globeRef, onGlobeReady]);
    return <div data-testid="mocked-globe-canvas" />;
  },
}));

describe("Globe 360 Rotation & Responsive Layout", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockControls.listeners.clear();
  });

  it("configures OrbitControls for unrestricted 360-degree rotation on desktop and mobile", async () => {
    vi.spyOn(webglUtils, "useWebGLSupport").mockReturnValue(true);
    vi.spyOn(webglUtils, "useIsMobileViewport").mockReturnValue(true);

    await act(async () => {
      render(
        <OrbitGlobeCanvas
          locations={SEED_LOCATIONS}
          interactive={true}
          enableZoom={false}
          initialAltitude={1.72}
          mobileAltitude={2.05}
        />
      );
    });

    expect(screen.getByTestId("orbit-globe-container")).toBeInTheDocument();
    await waitFor(() => {
      expect(mockControls.enableRotate).toBe(true);
    });
    expect(mockControls.enableZoom).toBe(false);
    expect(mockControls.enablePan).toBe(false);
    expect(mockControls.minAzimuthAngle).toBe(-Infinity);
    expect(mockControls.maxAzimuthAngle).toBe(Infinity);
    expect(mockControls.minPolarAngle).toBeCloseTo(0.01);
    expect(mockControls.maxPolarAngle).toBeCloseTo(Math.PI - 0.01);
    expect(mockControls.enableDamping).toBe(true);
    expect(mockControls.rotateSpeed).toBeGreaterThanOrEqual(0.95);
    expect(mockPointOfView).toHaveBeenCalledWith(
      { lat: 22, lng: 12, altitude: 2.05 },
      0
    );
  });

  it("keeps the hero globe raised on phone, larger on PC, and touch-rotatable on mobile", async () => {
    vi.spyOn(webglUtils, "useWebGLSupport").mockReturnValue(true);
    vi.spyOn(webglUtils, "useIsMobileViewport").mockReturnValue(true);

    function Harness() {
      const heroRef = useRef<HTMLElement | null>(null);
      return (
        <div>
          <section ref={heroRef} />
          <HeroGlobeBackdrop heroRef={heroRef} locations={SEED_LOCATIONS} />
        </div>
      );
    }

    await act(async () => {
      render(<Harness />);
    });

    const backdrop = screen.getByTestId("hero-globe-backdrop");
    expect(backdrop.className).toContain("items-start");
    expect(backdrop.className).toContain("lg:items-center");

    const interactiveRegion = screen.getByLabelText(
      /Interactive 3D PastCraft globe/i
    );
    expect(interactiveRegion.className).toContain("pointer-events-auto");
    expect(interactiveRegion.className).toContain("touch-none");

    expect(backdrop.innerHTML).toContain("lg:h-[min(96vh,980px)]");
    expect(backdrop.innerHTML).toContain("xl:h-[min(102vh,1140px)]");
    expect(backdrop.innerHTML).toContain("-translate-y-3");
  });
});
