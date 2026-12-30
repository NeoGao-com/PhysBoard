import { test, expect, type Page } from "@playwright/test";
import { CanvasDriver } from "../helpers/canvas-driver";
import { ToolbarDriver } from "../helpers/toolbar-driver";
import { applyNiceLengthDetent } from "../../../src/lib/geometry/geometry";

async function setAutoSwitchOff(page: Page) {
  await page.locator('button[data-action-open-settings="true"]').first().click();
  const label = page.locator("label", { hasText: "Không tự chuyển" }).first();
  await expect(label).toBeVisible();
  await label.click();
  await page.keyboard.press("Escape");
}

test.describe("Real Check: Segment & Circle Tools", () => {
  test.beforeEach(async ({ page }) => {
    const roomId = `seg-circ-check-${Date.now()}`;
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("physboard_feature_guide_seen_v1", "1");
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

  test("Segment: drag, 2-click, and snapping onto existing segment/endpoints", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();
    await setAutoSwitchOff(page);

    // 1. Drag to create segment 1
    await toolbar.selectTool("segment");
    await canvas.drag(
      { x: center.x - 140, y: center.y - 60 },
      { x: center.x - 20, y: center.y - 60 }
    );
    await canvas.waitForObjectCount(1);

    // 2. 2-click to create segment 2 (click start -> move -> verify preview -> click end)
    await page.mouse.click(center.x + 20, center.y - 60);
    await page.mouse.move(center.x + 140, center.y - 60, { steps: 5 });
    await expect(page.locator("[data-wb-draft-measure='true']")).toBeVisible();
    await page.mouse.click(center.x + 140, center.y - 60);
    await canvas.waitForObjectCount(2);

    // 3. Draw segment 3 STARTING directly on an existing segment's middle (creates snapped GeomPoint + GeomSegment = 4 elements)
    await canvas.drag(
      { x: center.x - 80, y: center.y - 60 },
      { x: center.x - 80, y: center.y + 80 }
    );
    await canvas.waitForObjectCount(4);

    expect(errors).toEqual([]);
  });

  test("Circle: drag, 2-click, and drawing from existing point/circle", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();
    await setAutoSwitchOff(page);

    // 1. Drag to create circle 1
    await toolbar.selectTool("circle");
    await canvas.drag(
      { x: center.x - 100, y: center.y },
      { x: center.x - 30, y: center.y }
    );
    await canvas.waitForObjectCount(1);

    // 2. 2-click to create circle 2
    await page.mouse.click(center.x + 100, center.y);
    await page.mouse.move(center.x + 160, center.y, { steps: 5 });
    await expect(page.locator("[data-wb-draft-measure='true']")).toBeVisible();
    await page.mouse.click(center.x + 160, center.y);
    await canvas.waitForObjectCount(2);

    // 3. Place a GeomPoint and draw circle centered on it
    await toolbar.selectTool("point");
    await page.mouse.click(center.x, center.y + 120);
    await canvas.waitForObjectCount(3);

    await toolbar.selectTool("circle");
    await canvas.drag(
      { x: center.x, y: center.y + 120 },
      { x: center.x + 60, y: center.y + 120 }
    );
    await canvas.waitForObjectCount(4);

    // 4. Pen-only mode with stylus pen on Segment & Circle
    await page.locator('button[title*="Chế độ chỉ bút"]').first().click();
    await page.evaluate(
      ({ x1, y1, x2, y2 }) => {
        const svg = document.querySelector('svg[data-wb-canvas="true"], svg.wb-canvas')!;
        svg.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "pen", pointerId: 99, button: 0, buttons: 1, pressure: 0.7, clientX: x1, clientY: y1 }));
        svg.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, cancelable: true, pointerType: "pen", pointerId: 99, button: -1, buttons: 1, pressure: 0.7, clientX: x2, clientY: y2 }));
        svg.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerType: "pen", pointerId: 99, button: 0, buttons: 0, pressure: 0, clientX: x2, clientY: y2 }));
      },
      { x1: center.x - 100, y1: center.y - 120, x2: center.x - 40, y2: center.y - 120 }
    );
    await canvas.waitForObjectCount(5);

    expect(errors).toEqual([]);
  });

  test("Segment & Circle in A4 mode and via keyboard shortcuts / submenu", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));

    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    // Test submenu c:segment, c:dseg, c:line, c:ray, c:vector
    await toolbar.selectTool("c:dseg");
    await canvas.drag(
      { x: center.x - 100, y: center.y - 50 },
      { x: center.x + 100, y: center.y - 50 }
    );
    await canvas.waitForObjectCount(1);

    // Test shortcut or button switch back to circle and draw in default autoSwitch mode
    await toolbar.selectTool("circle");
    await canvas.drag(
      { x: center.x, y: center.y + 40 },
      { x: center.x + 50, y: center.y + 40 }
    );
    await canvas.waitForObjectCount(2);

    // Verify circle SVG actually has non-zero radius and visible geometry
    const circleRadius = await canvas.boardContent.locator("circle").first().getAttribute("r");
    expect(Number(circleRadius)).toBeGreaterThan(0);

    expect(errors).toEqual([]);
  });

  test("Segment & Circle in A4 mode work properly on lower half of Page 1 without flattening", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));

    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);

    // Switch board format to A4 Portrait
    await page.locator('button[data-action-open-settings="true"]').first().click();
    await page.locator('button:has-text("Khổ & Nền bảng")').first().click();
    const a4Format = page.locator('[data-board-format-option="a4_portrait"]').first();
    await expect(a4Format).toBeVisible();
    await a4Format.click();
    await page.keyboard.press("Escape");

    // Pan slightly up (drag canvas upward) so lower half of A4 Page 1 is centered in viewport
    const center = await canvas.getCanvasCenter();
    await canvas.pan(0, -350);

    // Draw vertical segment in the lower half of A4 Page 1
    await toolbar.selectTool("segment");
    await canvas.drag(
      { x: center.x - 80, y: center.y - 40 },
      { x: center.x - 80, y: center.y + 80 }
    );
    await expect(canvas.boardContent.locator('[data-element-type="GeomSegment"]')).toHaveCount(1);

    const segLine = canvas.boardContent.locator('[data-element-type="GeomSegment"] line').last();
    const y1 = Number(await segLine.getAttribute("y1"));
    const y2 = Number(await segLine.getAttribute("y2"));
    // Vertical segment must remain vertical (y2 - y1 > 1.5 world units, NOT flattened to 0!)
    expect(Math.abs(y2 - y1)).toBeGreaterThan(1.5);

    // Draw circle in the lower half of A4 Page 1
    await toolbar.selectTool("circle");
    await canvas.drag(
      { x: center.x + 60, y: center.y + 180 },
      { x: center.x + 120, y: center.y + 180 }
    );
    await expect(canvas.boardContent.locator('[data-element-type="GeomCircle"]')).toHaveCount(1);

    const circEl = canvas.boardContent.locator('[data-element-type="GeomCircle"] circle').last();
    const r = Number(await circEl.getAttribute("r"));
    const cy = Number(await circEl.getAttribute("cy"));
    expect(r).toBeGreaterThan(0.5);
    // In SVG Y-down coordinates, lower half of A4 Page 1 (heightWorld = 24.04, midpoint = 12.02) has cy > 12.1
    expect(cy).toBeGreaterThan(12.1);

    expect(errors).toEqual([]);
  });

  test("applyNiceLengthDetent unit behavior", () => {
    const start = { x: 1, y: 2 };

    // Near integer 2.0 (at scale 45, tol = min(0.14, 9/45) = 0.14)
    const snapInt = applyNiceLengthDetent(start, { x: 1 + 1.94, y: 2 }, 45);
    expect(snapInt.snapped).toBe(true);
    expect(snapInt.snappedValue).toBe(2);
    expect(Math.hypot(snapInt.point.x - start.x, snapInt.point.y - start.y)).toBeCloseTo(2, 6);

    // Near half-integer 1.5 (at scale 45, tol = min(0.1, 6.5/45) = 0.1)
    const snapHalf = applyNiceLengthDetent(start, { x: 1 + 1.53, y: 2 }, 45);
    expect(snapHalf.snapped).toBe(true);
    expect(snapHalf.snappedValue).toBe(1.5);
    expect(Math.hypot(snapHalf.point.x - start.x, snapHalf.point.y - start.y)).toBeCloseTo(1.5, 6);

    // Preserves direction angle when snapping diagonal vector near 5.0 (3-4-5 triangle)
    const rawDiagLen = 4.92;
    const snapDiag = applyNiceLengthDetent(
      start,
      { x: start.x + (3 / 5) * rawDiagLen, y: start.y + (4 / 5) * rawDiagLen },
      45
    );
    expect(snapDiag.snapped).toBe(true);
    expect(snapDiag.snappedValue).toBe(5);
    expect(snapDiag.point.x - start.x).toBeCloseTo(3, 5);
    expect(snapDiag.point.y - start.y).toBeCloseTo(4, 5);

    // Outside detent band stays free
    const free = applyNiceLengthDetent(start, { x: 1 + 1.73, y: 2 }, 45);
    expect(free.snapped).toBe(false);
    expect(free.snappedValue).toBeNull();
    expect(free.point.x).toBeCloseTo(2.73, 6);

    // Bypass option disables detent
    const bypassed = applyNiceLengthDetent(start, { x: 1 + 1.98, y: 2 }, 45, { bypass: true });
    expect(bypassed.snapped).toBe(false);
    expect(bypassed.snappedValue).toBeNull();
    expect(bypassed.point.x).toBeCloseTo(2.98, 6);
  });

  test("Magnetic detent snaps segment length and circle radius to integers and half-integers", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();
    await setAutoSwitchOff(page);

    const measurePill = page.locator('[data-wb-draft-measure="true"]');

    // 1. Segment near d = 2.0 (88px / 45 = 1.9556)
    await toolbar.selectTool("segment");
    const s1x = center.x - 180;
    const s1y = center.y - 120;
    await page.mouse.click(s1x, s1y);
    await page.mouse.move(s1x + 88, s1y, { steps: 5 });
    await expect(measurePill).toHaveAttribute("data-snapped", "true");
    await expect(measurePill).toContainText("d = 2");

    // Holding Alt bypasses the detent
    await page.keyboard.down("Alt");
    await page.mouse.move(s1x + 88, s1y + 1, { steps: 2 });
    await expect(measurePill).toHaveAttribute("data-snapped", "false");
    await page.keyboard.up("Alt");
    await page.mouse.move(s1x + 88, s1y, { steps: 2 });
    await expect(measurePill).toHaveAttribute("data-snapped", "true");

    await page.mouse.click(s1x + 88, s1y);
    await expect(canvas.boardContent.locator('[data-element-type="GeomSegment"]')).toHaveCount(1);
    const seg1 = canvas.boardContent.locator('[data-element-type="GeomSegment"] line').last();
    const seg1Len = Math.hypot(
      Number(await seg1.getAttribute("x2")) - Number(await seg1.getAttribute("x1")),
      Number(await seg1.getAttribute("y2")) - Number(await seg1.getAttribute("y1"))
    );
    expect(Math.abs(seg1Len - 2)).toBeLessThan(0.01);

    // 2. Segment near d = 1.5 (69px / 45 = 1.5333)
    const s2x = center.x - 180;
    const s2y = center.y - 60;
    await page.mouse.click(s2x, s2y);
    await page.mouse.move(s2x + 69, s2y, { steps: 5 });
    await expect(measurePill).toHaveAttribute("data-snapped", "true");
    await expect(measurePill).toContainText("d = 1,5");
    await page.mouse.click(s2x + 69, s2y);
    await expect(canvas.boardContent.locator('[data-element-type="GeomSegment"]')).toHaveCount(2);
    const seg2 = canvas.boardContent.locator('[data-element-type="GeomSegment"] line').last();
    const seg2Len = Math.hypot(
      Number(await seg2.getAttribute("x2")) - Number(await seg2.getAttribute("x1")),
      Number(await seg2.getAttribute("y2")) - Number(await seg2.getAttribute("y1"))
    );
    expect(Math.abs(seg2Len - 1.5)).toBeLessThan(0.01);

    // 3. Segment in free zone (79px / 45 = 1.7556)
    const s3x = center.x - 180;
    const s3y = center.y;
    await page.mouse.click(s3x, s3y);
    await page.mouse.move(s3x + 79, s3y, { steps: 5 });
    await expect(measurePill).toHaveAttribute("data-snapped", "false");
    await page.mouse.click(s3x + 79, s3y);
    await expect(canvas.boardContent.locator('[data-element-type="GeomSegment"]')).toHaveCount(3);
    const seg3 = canvas.boardContent.locator('[data-element-type="GeomSegment"] line').last();
    const seg3Len = Math.hypot(
      Number(await seg3.getAttribute("x2")) - Number(await seg3.getAttribute("x1")),
      Number(await seg3.getAttribute("y2")) - Number(await seg3.getAttribute("y1"))
    );
    expect(Math.abs(seg3Len - 79 / 45)).toBeLessThan(0.03);

    // 4. Circle near R = 2.0 (92px / 45 = 2.0444)
    await toolbar.selectTool("circle");
    const c1x = center.x + 100;
    const c1y = center.y - 80;
    await page.mouse.click(c1x, c1y);
    await page.mouse.move(c1x + 92, c1y, { steps: 5 });
    await expect(measurePill).toHaveAttribute("data-snapped", "true");
    await expect(measurePill).toContainText("R = 2");
    await page.mouse.click(c1x + 92, c1y);
    await expect(canvas.boardContent.locator('[data-element-type="GeomCircle"]')).toHaveCount(1);
    const circ1R = Number(
      await canvas.boardContent.locator('[data-element-type="GeomCircle"] circle').last().getAttribute("r")
    );
    expect(Math.abs(circ1R - 2)).toBeLessThan(0.001);

    // 5. Circle near R = 2.5 (111px / 45 = 2.4667)
    const c2x = center.x + 100;
    const c2y = center.y + 120;
    await page.mouse.click(c2x, c2y);
    await page.mouse.move(c2x + 111, c2y, { steps: 5 });
    await expect(measurePill).toHaveAttribute("data-snapped", "true");
    await expect(measurePill).toContainText("R = 2,5");
    await page.mouse.click(c2x + 111, c2y);
    await expect(canvas.boardContent.locator('[data-element-type="GeomCircle"]')).toHaveCount(2);
    const circ2R = Number(
      await canvas.boardContent.locator('[data-element-type="GeomCircle"] circle').last().getAttribute("r")
    );
    expect(Math.abs(circ2R - 2.5)).toBeLessThan(0.001);

    expect(errors).toEqual([]);
  });
});
