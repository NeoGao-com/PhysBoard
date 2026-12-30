import { test, expect } from "@playwright/test";
import * as Y from "yjs";
import { CanvasDriver } from "../helpers/canvas-driver";
import { ToolbarDriver } from "../helpers/toolbar-driver";
import {
  buildPageReorderMap,
  getYjsPageState,
  reorderYjsPage,
} from "../../../src/lib/board/yjs-pages";
import {
  BOARD_PAGES_YMAP,
  readPageBoardConfig,
  writePageBoardConfig,
} from "../../../src/lib/board/board-themes";

function seedObjectOnPage(
  doc: Y.Doc,
  id: string,
  page: number,
  ty = 0,
  type = "GeomPoint"
) {
  const arr = doc.getArray<Y.Map<unknown>>("objects");
  const el = new Y.Map<unknown>();
  el.set("id", id);
  el.set("type", type);
  const meta = new Y.Map<unknown>();
  meta.set("page", page);
  el.set("meta", meta);
  const transform = new Y.Map<unknown>();
  transform.set("x", 0);
  transform.set("y", ty);
  transform.set("scale", 1);
  transform.set("rotation", 0);
  transform.set("z", 0);
  el.set("transform", transform);
  el.set("props", new Y.Map<unknown>());
  arr.push([el]);
}

function getObjectPageMap(doc: Y.Doc): Record<string, { page: number; y: number }> {
  const out: Record<string, { page: number; y: number }> = {};
  const arr = doc.getArray<Y.Map<unknown>>("objects");
  for (let i = 0; i < arr.length; i++) {
    const el = arr.get(i);
    const id = String(el.get("id"));
    const meta = el.get("meta") as Y.Map<unknown>;
    const transform = el.get("transform") as Y.Map<unknown>;
    out[id] = {
      page: Number(meta.get("page") ?? 1),
      y: Number(transform.get("y") ?? 0),
    };
  }
  return out;
}

test.describe("Drag-and-Drop Page Reordering", () => {
  test("unit: buildPageReorderMap and reorderYjsPage remap objects, configs, active page, and A4 offsets", () => {
    // 1. Permutation map checks
    expect(buildPageReorderMap(1, 1, 1)).toBeNull();
    expect(buildPageReorderMap(3, 2, 2)).toBeNull();
    expect(buildPageReorderMap(3, 0, 2)).toBeNull();
    expect(buildPageReorderMap(3, 2, 4)).toBeNull();

    const move3to1 = buildPageReorderMap(3, 3, 1)!;
    expect(move3to1.get(3)).toBe(1);
    expect(move3to1.get(1)).toBe(2);
    expect(move3to1.get(2)).toBe(3);

    // 2. Infinite board reorder
    const doc = new Y.Doc();
    const pagesMap = doc.getMap<number>("pages");
    pagesMap.set("count", 3);
    pagesMap.set("cur", 3);

    writePageBoardConfig(doc, 1, { surface: "white", pattern: "grid", gridSize: "md", format: "infinite" });
    writePageBoardConfig(doc, 2, { surface: "greenboard", pattern: "grid", gridSize: "md", format: "infinite" });
    writePageBoardConfig(doc, 3, { surface: "cream", pattern: "grid", gridSize: "md", format: "infinite" });

    seedObjectOnPage(doc, "obj_p1", 1);
    seedObjectOnPage(doc, "obj_p2", 2);
    seedObjectOnPage(doc, "obj_p3", 3);

    const after3to1 = reorderYjsPage(doc, 3, 1);
    expect(after3to1).toEqual({ current: 1, count: 3 });
    expect(getYjsPageState(doc)).toEqual({ current: 1, count: 3 });

    const objAfter = getObjectPageMap(doc);
    expect(objAfter.obj_p3.page).toBe(1);
    expect(objAfter.obj_p1.page).toBe(2);
    expect(objAfter.obj_p2.page).toBe(3);

    expect(readPageBoardConfig(doc, 1).surface).toBe("cream");
    expect(readPageBoardConfig(doc, 2).surface).toBe("white");
    expect(readPageBoardConfig(doc, 3).surface).toBe("greenboard");

    // Restore original order by moving 1 -> 3
    const restored = reorderYjsPage(doc, 1, 3);
    expect(restored).toEqual({ current: 3, count: 3 });
    const objRestored = getObjectPageMap(doc);
    expect(objRestored.obj_p1.page).toBe(1);
    expect(objRestored.obj_p2.page).toBe(2);
    expect(objRestored.obj_p3.page).toBe(3);
    expect(doc.getMap<unknown>(BOARD_PAGES_YMAP).size).toBe(3);

    // 3. A4 portrait vertical sheet offset shift (pageStep = 24.04 + 0.8 = 24.84)
    const a4Doc = new Y.Doc();
    const a4Pages = a4Doc.getMap<number>("pages");
    a4Pages.set("count", 2);
    a4Pages.set("cur", 1);
    writePageBoardConfig(a4Doc, 1, { surface: "white", pattern: "grid", gridSize: "md", format: "a4_portrait" });
    writePageBoardConfig(a4Doc, 2, { surface: "white", pattern: "grid", gridSize: "md", format: "a4_portrait" });

    seedObjectOnPage(a4Doc, "a4_p1", 1, -5);
    seedObjectOnPage(a4Doc, "a4_p2", 2, -29.84);

    reorderYjsPage(a4Doc, 2, 1);
    const a4After = getObjectPageMap(a4Doc);
    expect(a4After.a4_p2.page).toBe(1);
    expect(a4After.a4_p2.y).toBeCloseTo(-5, 2);
    expect(a4After.a4_p1.page).toBe(2);
    expect(a4After.a4_p1.y).toBeCloseTo(-29.84, 2);
  });

  test("E2E: drag and drop pages to reorder in PageManagerModal and PageSidebar", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    const roomId = `page-reorder-${Date.now()}`;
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

    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    // Ensure PageSidebar is open
    const sidebar = page.locator('[data-wb-page-sidebar="true"]');
    if (!(await sidebar.isVisible())) {
      await page.locator('[data-wb-page-sidebar-collapsed="true"] button[title="Mở sổ tay trang"]').click();
      await expect(sidebar).toBeVisible();
    }

    // Turn off auto-switch so drawing multiple segments is fast and reliable
    await page.locator('button[data-action-open-settings="true"]').first().click();
    await page.locator("label", { hasText: "Không tự chuyển" }).first().click();
    await page.keyboard.press("Escape");

    // Page 1: draw 1 segment
    await toolbar.selectTool("segment");
    await canvas.drag({ x: center.x - 100, y: center.y }, { x: center.x, y: center.y });
    await canvas.waitForObjectCount(1);

    // Add Page 2: draw 2 segments
    await page.locator('[data-wb-page-sidebar="true"] button:has-text("Thêm trang")').first().click();
    await expect(page.locator('[data-sidebar-page-card="2"]')).toBeVisible();
    await toolbar.selectTool("segment");
    await canvas.drag({ x: center.x - 100, y: center.y - 40 }, { x: center.x, y: center.y - 40 });
    await canvas.drag({ x: center.x - 100, y: center.y + 40 }, { x: center.x, y: center.y + 40 });
    await canvas.waitForObjectCount(2);

    // Add Page 3: leave empty (0 objects, active page = 3)
    await page.locator('[data-wb-page-sidebar="true"] button:has-text("Thêm trang")').first().click();
    await expect(page.locator('[data-sidebar-page-card="3"]')).toBeVisible();
    await canvas.waitForObjectCount(0);

    // Open PageManagerModal
    await page.locator('[data-wb-page-sidebar="true"] button[title*="Mở trình quản lý trang"]').click();
    const dialog = page.locator('div[role="dialog"][aria-label="Trình quản lý trang sổ tay"]');
    await expect(dialog).toBeVisible();

    const card1 = dialog.locator('[data-pm-page-card="1"]');
    const card2 = dialog.locator('[data-pm-page-card="2"]');
    const card3 = dialog.locator('[data-pm-page-card="3"]');
    await expect(card1).toBeVisible();
    await expect(card2).toBeVisible();
    await expect(card3).toBeVisible();
    await expect(card3).toContainText("Đang mở");

    // Drag Page 3 -> Page 1 in PageManagerModal
    await card3.dragTo(card1);
    await expect(card1).toContainText("Đang mở");
    await expect(card1).toContainText("Trang 1 ★");

    // Close modal and verify object counts per page: P1=0, P2=1, P3=2
    await dialog.locator('button:has-text("Đóng")').last().click();
    await expect(dialog).toBeHidden();

    await expect(page.locator('[data-sidebar-page-card="1"]')).toHaveAttribute("data-active", "true");
    await canvas.waitForObjectCount(0);

    await page.locator('[data-sidebar-page-card="2"]').click();
    await canvas.waitForObjectCount(1);

    await page.locator('[data-sidebar-page-card="3"]').click();
    await canvas.waitForObjectCount(2);

    // Drag Page 2 (1 object) -> Page 1 (0 objects) in PageSidebar where both are fully visible at 720p
    const sbCard1 = page.locator('[data-sidebar-page-card="1"]');
    const sbCard2 = page.locator('[data-sidebar-page-card="2"]');
    await sbCard2.click();
    await expect(sbCard2).toHaveAttribute("data-active", "true");
    await canvas.waitForObjectCount(1);

    await sbCard1.scrollIntoViewIfNeeded();
    await sbCard2.dragTo(sbCard1, {
      sourcePosition: { x: 40, y: 45 },
      targetPosition: { x: 40, y: 45 },
    });
    await expect(sbCard1).toHaveAttribute("data-active", "true");
    await canvas.waitForObjectCount(1);

    await sbCard2.click();
    await canvas.waitForObjectCount(0);

    expect(errors).toEqual([]);
  });
});
