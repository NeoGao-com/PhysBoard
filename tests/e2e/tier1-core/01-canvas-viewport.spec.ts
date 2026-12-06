import { test, expect } from '@playwright/test';
import { CanvasDriver } from '../helpers/canvas-driver';
import { ToolbarDriver } from '../helpers/toolbar-driver';

/**
 * Tier 1 — Core Functionality: Test Suite 01
 * Canvas Viewport, Dot Grid, Camera Pan/Zoom Dynamics, Cartesian Y-up Coordinates.
 * Features covered:
 * - Feature 1: Canvas Infinite Viewport & Navigation
 * - Feature 2: Dot Grid Background & Theme
 */
test.describe('Tier 1: 01 Canvas Viewport & Navigation', () => {
  let roomId: string;

  test.beforeEach(async ({ page }) => {
    roomId = `test-vp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    await page.goto(`/?room=${roomId}`);
    await page.waitForSelector('svg[data-wb-canvas="true"], svg.wb-canvas', {
      state: 'attached',
      timeout: 10_000,
    });
  });

  test('TC-01-01: Viewport mounts with infinite SVG canvas and board content container', async ({ page }) => {
    const canvas = new CanvasDriver(page);

    await expect(canvas.svgCanvas).toBeVisible();
    const bounds = await canvas.getCanvasBounds();

    // Canvas must fill the viewport
    expect(bounds.width).toBeGreaterThan(600);
    expect(bounds.height).toBeGreaterThan(400);

    // Board content container group must be attached
    await expect(canvas.boardContent).toBeAttached();
  });

  test('TC-01-02: Dot grid background pattern (#wb-dot-grid) is properly defined and rendered', async ({ page }) => {
    const canvas = new CanvasDriver(page);

    // Pattern element must exist in the SVG defs
    const pattern = canvas.dotGridPattern.first();
    await expect(pattern).toBeAttached();

    // Pattern dimensions verify grid spacing
    const patternWidth = await pattern.getAttribute('width');
    const patternHeight = await pattern.getAttribute('height');
    expect(Number(patternWidth)).toBeGreaterThan(0);
    expect(Number(patternHeight)).toBeGreaterThan(0);

    // Background rect must reference the dot grid pattern
    const bgRect = page.locator('svg[data-wb-canvas="true"] rect[fill*="wb-dot-grid"], svg.wb-canvas rect[fill*="wb-dot-grid"]').first();
    await expect(bgRect).toBeAttached();
  });

  test('TC-01-03: Camera pan translation updates tx and ty transform of board content', async ({ page }) => {
    const canvas = new CanvasDriver(page);

    const initialTransform = await canvas.getTransform();
    const deltaX = 150;
    const deltaY = 100;

    // Execute pan gesture (Space + drag)
    await canvas.pan(deltaX, deltaY);

    const updatedTransform = await canvas.getTransform();

    // The translation coordinates should shift by approximately the pan delta
    expect(updatedTransform.tx).toBeCloseTo(initialTransform.tx + deltaX, -1);
    expect(updatedTransform.ty).toBeCloseTo(initialTransform.ty + deltaY, -1);
  });

  test('TC-01-04: Exponential wheel zoom alters scale around focal coordinates', async ({ page }) => {
    const canvas = new CanvasDriver(page);

    const initialTransform = await canvas.getTransform();
    const center = await canvas.getCanvasCenter();

    // Zoom in (negative wheel delta)
    await canvas.wheelZoom(-150, center);
    const zoomedInTransform = await canvas.getTransform();
    expect(zoomedInTransform.scale).toBeGreaterThan(initialTransform.scale);

    // Zoom out (positive wheel delta)
    await canvas.wheelZoom(250, center);
    const zoomedOutTransform = await canvas.getTransform();
    expect(zoomedOutTransform.scale).toBeLessThan(zoomedInTransform.scale);
  });

  test('TC-01-05: Mathematical Cartesian Y-up coordinate conversion behaves correctly', async ({ page }) => {
    const canvas = new CanvasDriver(page);
    const transform = await canvas.getTransform();

    // Screen points: point B is visually higher than point A (lower clientY)
    const screenA = { x: 400, y: 500 };
    const screenB = { x: 400, y: 300 };

    const worldA = canvas.screenToWorld(screenA, transform);
    const worldB = canvas.screenToWorld(screenB, transform);

    // In mathematical Cartesian Y-up coordinates:
    // Moving UP on screen (decreasing screen y) MUST increase world y (+Y up)
    expect(worldB.y).toBeGreaterThan(worldA.y);

    // Moving RIGHT on screen (increasing screen x) MUST increase world x (+X right)
    const screenC = { x: 600, y: 500 };
    const worldC = canvas.screenToWorld(screenC, transform);
    expect(worldC.x).toBeGreaterThan(worldA.x);

    // Roundtrip verification: worldToScreen(screenToWorld(pt)) == pt
    const roundtripA = canvas.worldToScreen(worldA, transform);
    expect(roundtripA.x).toBeCloseTo(screenA.x, 2);
    expect(roundtripA.y).toBeCloseTo(screenA.y, 2);
  });

  test('TC-01-06: Vertical quick-scroll bar drags up and down smoothly on multi-page A4 board', async ({ page }) => {
    const canvas = new CanvasDriver(page);

    // Switch to A4 Portrait & add 3 more pages (total 4 pages)
    await page.locator('button[data-action-open-settings="true"]').first().click();
    await page.locator('button:has-text("Khổ & Nền bảng")').first().click();
    await page.locator('[data-board-format-option="a4_portrait"]').first().click();
    await page.keyboard.press('Escape');

    const addPageBtn = page.locator('button:has-text("Thêm trang")').first();
    await addPageBtn.click();
    await addPageBtn.click();
    await addPageBtn.click();

    const scrollbar = page.locator('[data-wb-scrollbar="true"]');
    const thumb = page.locator('[data-wb-scrollbar-thumb="true"]');
    await expect(scrollbar).toBeVisible();
    await expect(thumb).toBeVisible();

    const trackBox = await scrollbar.boundingBox();
    const thumbBox = await thumb.boundingBox();
    expect(trackBox).not.toBeNull();
    expect(thumbBox).not.toBeNull();
    expect(trackBox!.height).toBeGreaterThan(250);

    // Drag thumb near the bottom of the track -> ty should become strongly negative and thumb moves to bottom half
    const startX = thumbBox!.x + thumbBox!.width / 2;
    const startY = thumbBox!.y + thumbBox!.height / 2;
    const targetY = trackBox!.y + trackBox!.height - 16;

    await page.mouse.move(startX, startY);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(startX, targetY, { steps: 10 });
    await page.mouse.up({ button: 'left' });

    const scrolledDown = await canvas.getTransform();
    expect(scrolledDown.ty).toBeLessThan(-500);

    const movedThumb = await thumb.boundingBox();
    expect(movedThumb).not.toBeNull();
    expect(movedThumb!.y).toBeGreaterThan(trackBox!.y + trackBox!.height * 0.55);

    // Click directly on the middle of the track -> thumb jumps near middle and ty lies between top & bottom
    await page.mouse.click(trackBox!.x + trackBox!.width / 2, trackBox!.y + trackBox!.height * 0.5);
    const midTransform = await canvas.getTransform();
    const midThumb = await thumb.boundingBox();
    expect(midThumb).not.toBeNull();
    expect(midThumb!.y).toBeGreaterThan(trackBox!.y + trackBox!.height * 0.25);
    expect(midThumb!.y).toBeLessThan(trackBox!.y + trackBox!.height * 0.75);
    expect(midTransform.ty).toBeLessThan(-60);
    expect(midTransform.ty).toBeGreaterThan(scrolledDown.ty);

    // Drag back to the top of the track -> ty should return near 0 and thumb returns to top
    await page.mouse.move(midThumb!.x + midThumb!.width / 2, midThumb!.y + midThumb!.height / 2);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(startX, trackBox!.y + 10, { steps: 10 });
    await page.mouse.up({ button: 'left' });

    const scrolledBack = await canvas.getTransform();
    expect(scrolledBack.ty).toBeGreaterThan(-60);
    const topThumb = await thumb.boundingBox();
    expect(topThumb).not.toBeNull();
    expect(topThumb!.y).toBeLessThan(trackBox!.y + 40);
  });

  test('TC-01-07: Vertical quick-scroll bar scrolls in the right direction on Infinite Canvas without jumping', async ({ page }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);

    await toolbar.selectTool('ink');
    await canvas.drawStroke([
      { x: 320, y: 260 },
      { x: 430, y: 260 },
    ], { steps: 3 });

    // Pan viewport down across the infinite canvas to separate strokes vertically
    for (let i = 0; i < 4; i++) {
      await canvas.pan(0, -280);
    }

    await toolbar.selectTool('ink');
    await canvas.drawStroke([
      { x: 320, y: 360 },
      { x: 430, y: 360 },
    ], { steps: 3 });
    await canvas.waitForObjectCount(2);

    const scrollbar = page.locator('[data-wb-scrollbar="true"]');
    const thumb = page.locator('[data-wb-scrollbar-thumb="true"]');
    await expect(scrollbar).toBeVisible();
    await expect(thumb).toBeVisible();

    const trackBox = await scrollbar.boundingBox();
    expect(trackBox).not.toBeNull();
    expect(trackBox!.height).toBeGreaterThan(250);

    // Drag thumb near top first so we have clean downward travel
    const thumbInitial = await thumb.boundingBox();
    expect(thumbInitial).not.toBeNull();
    const cx = trackBox!.x + trackBox!.width / 2;
    await page.mouse.move(thumbInitial!.x + thumbInitial!.width / 2, thumbInitial!.y + thumbInitial!.height / 2);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(cx, trackBox!.y + 14, { steps: 8 });
    await page.mouse.up({ button: 'left' });

    const beforeDown = await canvas.getTransform();
    const thumbBeforeDown = await thumb.boundingBox();
    expect(thumbBeforeDown).not.toBeNull();

    // Drag thumb down -> viewport.ty should decrease (content moves up) and thumb moves down
    await page.mouse.move(thumbBeforeDown!.x + thumbBeforeDown!.width / 2, thumbBeforeDown!.y + thumbBeforeDown!.height / 2);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(cx, trackBox!.y + trackBox!.height - 16, { steps: 10 });
    await page.mouse.up({ button: 'left' });

    const afterDown = await canvas.getTransform();
    const thumbAfterDown = await thumb.boundingBox();
    expect(thumbAfterDown).not.toBeNull();
    expect(afterDown.ty).toBeLessThan(beforeDown.ty - 150);
    expect(thumbAfterDown!.y).toBeGreaterThan(thumbBeforeDown!.y + 40);

    // Drag thumb back up -> viewport.ty should increase and thumb moves up
    await page.mouse.move(thumbAfterDown!.x + thumbAfterDown!.width / 2, thumbAfterDown!.y + thumbAfterDown!.height / 2);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(cx, trackBox!.y + 16, { steps: 10 });
    await page.mouse.up({ button: 'left' });

    const afterUp = await canvas.getTransform();
    const thumbAfterUp = await thumb.boundingBox();
    expect(thumbAfterUp).not.toBeNull();
    expect(afterUp.ty).toBeGreaterThan(afterDown.ty + 150);
    expect(thumbAfterUp!.y).toBeLessThan(thumbAfterDown!.y - 40);
  });
});
