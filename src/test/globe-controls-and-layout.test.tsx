import { useEffect, useRef } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroGlobeBackdrop } from "@/components/three/HeroGlobeBackdrop";
import { OrbitGlobeCanvas } from "@/components/three/OrbitGlobeCanvas";
import { SEED_LOCATIONS } from "@/lib/data/seed";
import * as webglUtils from "@/lib/utils/webgl";

const { trackballs } = vi.hoisted(() => ({
  trackballs: [] as Array<Record<string, unknown>>,
}));

vi.mock("three/examples/jsm/controls/TrackballControls.js", () => ({
  TrackballControls: class {
    constructor() {
      trackballs.push(this as unknown as Record<string, unknown>);
    }
    handleResize() {}
    update() {}
    dispose() {}
    addEventListener() {}
    removeEventListener() {}
  },
}));

const mockControls = { enabled: true };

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
          camera: () => ({ up: { set() {}, clone: () => ({ normalize() {} }) }, position: { applyAxisAngle() {} } }),
          renderer: () => ({ domElement: document.createElement("canvas") }),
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
    trackballs.length = 0;
    mockControls.enabled = true;
  });

  it("configures trackball controls for unrestricted 360-degree rotation on desktop and mobile", async () => {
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
      expect(trackballs.at(-1)?.noRotate).toBe(false);
    });
    expect(mockControls.enabled).toBe(false);
    expect(trackballs.at(-1)).toMatchObject({ noZoom: true, noPan: true });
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
