import { test, expect, type Page } from "@playwright/test";
import { calculatePinchTransform } from "../../../src/lib/canvas/coordinates";
import { CanvasDriver } from "../helpers/canvas-driver";
import { ToolbarDriver } from "../helpers/toolbar-driver";

async function dispatchTouchPointer(
  page: Page,
  type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
  opts: {
    pointerId: number;
    x: number;
    y: number;
    buttons?: number;
    pressure?: number;
    isPrimary?: boolean;
  }
) {
  await page.evaluate(
    ({ eventType, o }) => {
      const svg = document.querySelector('svg[data-wb-canvas="true"], svg.wb-canvas');
      if (!svg) throw new Error("SVG canvas not found");
      const ev = new PointerEvent(eventType, {
        bubbles: true,
        cancelable: true,
        pointerId: o.pointerId,
        pointerType: "touch",
        isPrimary: o.isPrimary ?? o.pointerId === 101,
        clientX: o.x,
        clientY: o.y,
        button: eventType === "pointermove" ? -1 : 0,
        buttons: o.buttons ?? (eventType === "pointerup" || eventType === "pointercancel" ? 0 : 1),
        pressure: o.pressure ?? (eventType === "pointerup" || eventType === "pointercancel" ? 0 : 0.6),
        width: 12,
        height: 12,
      });
      svg.dispatchEvent(ev);
    },
    { eventType: type, o: opts }
  );
}

test.describe("Multi-touch Pinch Transform — Unit Math", () => {
  test("pure 2-finger pan translates tx and ty by exact midpoint delta", () => {
    const mid0 = { x: 300, y: 300 };
    const dist0 = 200;
    const scale0 = 50;
    const tx0 = 400;
    const ty0 = 250;

    // Move both fingers by (+100, +60) with constant distance
    const next = calculatePinchTransform(
      { x: 300, y: 360 },
      { x: 500, y: 360 },
      dist0,
      scale0,
      tx0,
      ty0,
      { left: 26, top: 0 },
      8,
      600,
      mid0
    );

    expect(next.scale).toBeCloseTo(scale0, 6);
    expect(next.tx).toBeCloseTo(tx0 + 100, 6);
    expect(next.ty).toBeCloseTo(ty0 + 60, 6);
  });

  test("simultaneous pinch-zoom and pan keeps world point under mid0 anchored under current midpoint", () => {
    const rect = { left: 26, top: 0 };
    const mid0 = { x: 326, y: 200 };
    const scale0 = 45;
    const tx0 = 400;
    const ty0 = 300;
    const dist0 = 160;

    // World point under mid0 before pinch
    const worldX0 = (mid0.x - rect.left - tx0) / scale0;
    const worldY0 = (mid0.y - rect.top - ty0) / scale0;

    // Fingers double distance (2x zoom) AND shift midpoint to (426, 260)
    const p1 = { x: 266, y: 260 };
    const p2 = { x: 586, y: 260 };
    const next = calculatePinchTransform(p1, p2, dist0, scale0, tx0, ty0, rect, 8, 600, mid0);

    expect(next.scale).toBeCloseTo(90, 6);
    const screenXAfter = next.tx + worldX0 * next.scale;
    const screenYAfter = next.ty + worldY0 * next.scale;
    expect(screenXAfter).toBeCloseTo((p1.x + p2.x) / 2 - rect.left, 6);
    expect(screenYAfter).toBeCloseTo((p1.y + p2.y) / 2 - rect.top, 6);
  });
});

test.describe("Tier 1: 22 Tablet Multi-touch Pinch-Zoom & Anti-Zigzag", () => {
  test.beforeEach(async ({ page }) => {
    const roomId = `multitouch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("physboard_feature_guide_seen_v1", "1");
        window.localStorage.setItem("physboard_pen_only_mode", "false");
      } catch {
        // ignore
      }
    });
    await page.goto(`/?room=${roomId}`);
    await page.waitForSelector('svg[data-wb-canvas="true"], svg.wb-canvas', {
      state: "attached",
      timeout: 15_000,
    });
  });

  test("TC-22-01: Finger writing enabled allows 1-finger drawing, 2-finger pinch zoom & pan without zig-zag strokes, then resumes 1-finger drawing", async ({
    page,
  }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    // Ensure finger writing is enabled (penOnlyMode === false)
    const penOnlyBtn = page.locator('[data-action="toggle-pen-only"]');
    await expect(penOnlyBtn).toHaveAttribute("data-active", "false");

    await toolbar.selectTool("ink");
    await expect.poll(() => canvas.getObjectCount()).toBe(0);

    // 1. Single-finger touch draws 1 stroke cleanly
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 101,
      x: center.x - 80,
      y: center.y - 60,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 101,
      x: center.x - 20,
      y: center.y - 60,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 101,
      x: center.x + 60,
      y: center.y - 60,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 101,
      x: center.x + 60,
      y: center.y - 60,
      isPrimary: true,
    });
    await canvas.waitForObjectCount(1);

    // 2. Two-finger pinch-out zooms in significantly and creates ZERO extra/zig-zag strokes
    const beforePinch = await canvas.getTransform();
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 201,
      x: center.x - 60,
      y: center.y,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 202,
      x: center.x + 60,
      y: center.y,
      isPrimary: false,
    });
    // Interleaved moves from both fingers expanding distance from 120px to 320px
    for (let step = 1; step <= 4; step++) {
      const half = 60 + step * 25;
      await dispatchTouchPointer(page, "pointermove", {
        pointerId: 201,
        x: center.x - half,
        y: center.y,
        isPrimary: true,
      });
      await dispatchTouchPointer(page, "pointermove", {
        pointerId: 202,
        x: center.x + half,
        y: center.y,
        isPrimary: false,
      });
    }
    // Lift finger 2 BEFORE finger 1, move remaining finger slightly, then lift finger 1
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 202,
      x: center.x + 160,
      y: center.y,
      isPrimary: false,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 201,
      x: center.x - 165,
      y: center.y + 4,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 201,
      x: center.x - 165,
      y: center.y + 4,
      isPrimary: true,
    });

    await expect.poll(async () => (await canvas.getTransform()).scale).toBeGreaterThan(
      beforePinch.scale * 1.3
    );
    expect(await canvas.getObjectCount()).toBe(1);

    // 3. Two-finger pan translates viewport cleanly with ZERO extra strokes
    const beforePan = await canvas.getTransform();
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 301,
      x: center.x - 70,
      y: center.y,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 302,
      x: center.x + 70,
      y: center.y,
      isPrimary: false,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 301,
      x: center.x - 70 + 100,
      y: center.y + 60,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 302,
      x: center.x + 70 + 100,
      y: center.y + 60,
      isPrimary: false,
    });
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 301,
      x: center.x + 30,
      y: center.y + 60,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 302,
      x: center.x + 170,
      y: center.y + 60,
      isPrimary: false,
    });

    await expect.poll(async () => (await canvas.getTransform()).tx).toBeGreaterThan(beforePan.tx + 50);
    await expect.poll(async () => (await canvas.getTransform()).ty).toBeGreaterThan(beforePan.ty + 30);
    expect(await canvas.getObjectCount()).toBe(1);

    // 4. Subsequent single-finger stroke draws normally again
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 401,
      x: center.x - 80,
      y: center.y + 90,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 401,
      x: center.x + 80,
      y: center.y + 90,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 401,
      x: center.x + 80,
      y: center.y + 90,
      isPrimary: true,
    });
    await canvas.waitForObjectCount(2);
  });

  test("TC-22-02: Three-finger touch gesture creates ZERO connecting zig-zag strokes", async ({ page }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    await toolbar.selectTool("ink");
    expect(await canvas.getObjectCount()).toBe(0);

    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 501,
      x: center.x - 100,
      y: center.y,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 502,
      x: center.x,
      y: center.y - 60,
      isPrimary: false,
    });
    await dispatchTouchPointer(page, "pointerdown", {
      pointerId: 503,
      x: center.x + 100,
      y: center.y + 20,
      isPrimary: false,
    });

    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 501,
      x: center.x - 120,
      y: center.y + 40,
      isPrimary: true,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 502,
      x: center.x + 10,
      y: center.y - 20,
      isPrimary: false,
    });
    await dispatchTouchPointer(page, "pointermove", {
      pointerId: 503,
      x: center.x + 130,
      y: center.y + 60,
      isPrimary: false,
    });

    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 503,
      x: center.x + 130,
      y: center.y + 60,
      isPrimary: false,
    });
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 502,
      x: center.x + 10,
      y: center.y - 20,
      isPrimary: false,
    });
    await dispatchTouchPointer(page, "pointerup", {
      pointerId: 501,
      x: center.x - 120,
      y: center.y + 40,
      isPrimary: true,
    });

    await page.waitForTimeout(150);
    expect(await canvas.getObjectCount()).toBe(0);
  });
});
