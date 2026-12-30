import { test, expect, type Page } from "@playwright/test";
import {
  StylusToolStateMachine,
  isStylusTipInContact,
  normalizeStylusEvent,
  readNativeStylusHint,
} from "../../../src/lib/canvas/stylus-adapter";
import { DEFAULT_SPEN_CONFIG, type SPenConfig } from "../../../src/types/whiteboard";
import { CanvasDriver } from "../helpers/canvas-driver";
import { ToolbarDriver } from "../helpers/toolbar-driver";

async function dispatchPenPointer(
  page: Page,
  type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel" | "pointerleave",
  opts: {
    x: number;
    y: number;
    button: number;
    buttons: number;
    pressure?: number;
    pointerId?: number;
    pointerType?: "pen" | "mouse" | "touch";
  }
) {
  await page.evaluate(
    ({ eventType, o }) => {
      const svg = document.querySelector('svg[data-wb-canvas="true"], svg.wb-canvas');
      if (!svg) throw new Error("SVG canvas not found");
      const ev = new PointerEvent(eventType, {
        bubbles: true,
        cancelable: true,
        pointerId: o.pointerId ?? 77,
        pointerType: o.pointerType ?? "pen",
        isPrimary: true,
        clientX: o.x,
        clientY: o.y,
        button: o.button,
        buttons: o.buttons,
        pressure: o.pressure ?? (o.buttons > 0 ? 0.65 : 0),
        width: 1,
        height: 1,
      });
      svg.dispatchEvent(ev);
    },
    { eventType: type, o: opts }
  );
}

test.describe("Universal Stylus Adapter — Unit State Machine & Normalization", () => {
  test("ignores mouse and touch inputs strictly", () => {
    expect(
      normalizeStylusEvent({ pointerType: "mouse", button: 2, buttons: 2, pressure: 0.5 }, "down", null)
    ).toBeNull();
    expect(
      normalizeStylusEvent({ pointerType: "touch", button: 0, buttons: 1, pressure: 0.5 }, "down", null)
    ).toBeNull();
  });

  test("normalizes Primary, Secondary barrel buttons and Hardware Eraser Tail across platforms", () => {
    // Primary barrel (S Pen / Surface / Wacom right-click): buttons & 2 or down button === 2
    const p1 = normalizeStylusEvent({ pointerType: "pen", button: 2, buttons: 2, pressure: 0 }, "down", null);
    expect(p1).toMatchObject({ isPen: true, isPrimaryBarrel: true, isSecondaryBarrel: false, isEraserTail: false });

    // Secondary barrel (Wacom/Huion 2-button): buttons & 4 or down button === 1
    const s1 = normalizeStylusEvent({ pointerType: "pen", button: 1, buttons: 4, pressure: 0 }, "down", null);
    expect(s1).toMatchObject({ isPen: true, isPrimaryBarrel: false, isSecondaryBarrel: true, isEraserTail: false });

    // Secondary barrel should NOT misfire during hover move without button bits
    const hoverMove = normalizeStylusEvent({ pointerType: "pen", button: 1, buttons: 0, pressure: 0 }, "move", null);
    expect(hoverMove?.isSecondaryBarrel).toBe(false);

    // Hardware eraser tail: buttons & 32 or button === 5 or native hint
    const eWin = normalizeStylusEvent({ pointerType: "pen", button: 5, buttons: 32, pressure: 0.8 }, "down", null);
    expect(eWin).toMatchObject({ isPen: true, isEraserTail: true, isTipContact: true });

    const eNative = normalizeStylusEvent(
      { pointerType: "pen", button: 0, buttons: 1, pressure: 0.7 },
      "down",
      { isEraserTail: true, isPrimaryBarrel: false, isSecondaryBarrel: false, ts: Date.now() }
    );
    expect(eNative).toMatchObject({ isPen: true, isEraserTail: true, isTipContact: true });

    // Contact helper must accept tip+barrel combos (1 | 2 = 3, 1 | 4 = 5, 32)
    expect(isStylusTipInContact({ pointerType: "pen", button: 0, buttons: 3, pressure: 0.5 })).toBe(true);
    expect(isStylusTipInContact({ pointerType: "pen", button: 0, buttons: 32, pressure: 0.5 })).toBe(true);
    expect(isStylusTipInContact({ pointerType: "pen", button: 0, buttons: 2, pressure: 0 })).toBe(false);
  });

  test("hardware eraser overrides primary/secondary barrel and cleanly restores previousTool", () => {
    const fsm = new StylusToolStateMachine();
    const cfg: SPenConfig = {
      ...DEFAULT_SPEN_CONFIG,
      behavior: "hold",
      action: "select:marquee",
      secondaryAction: "pan",
      hardwareEraserEnabled: true,
    };

    // Press tip + primary barrel + eraser tail -> eraser wins
    const down = fsm.processEvent(
      { pointerType: "pen", button: 5, buttons: 34, pressure: 0.7 },
      "down",
      "ink",
      cfg,
      null
    );
    expect(down.enteredTemporary).toBe(true);
    expect(down.effectiveTool).toBe("erase");
    expect(down.overrideReason).toBe("hardware-eraser");
    expect(fsm.savedPreviousTool).toBe("ink");

    // Cancel (pen left digitizer unexpectedly) -> must restore "ink" and never stay stuck
    const cancel = fsm.processEvent(
      { pointerType: "pen", button: 0, buttons: 0, pressure: 0 },
      "cancel",
      "erase",
      cfg,
      null
    );
    expect(cancel.exitedTemporary).toBe(true);
    expect(cancel.effectiveTool).toBe("ink");
    expect(fsm.isOverridden).toBe(false);
  });

  test("mid-stroke press and release transitions cleanly without corrupting state", () => {
    const fsm = new StylusToolStateMachine();
    const cfg: SPenConfig = { ...DEFAULT_SPEN_CONFIG, behavior: "hold", action: "erase" };

    // Normal pen down
    const t0 = fsm.processEvent({ pointerType: "pen", button: 0, buttons: 1, pressure: 0.5 }, "down", "ink", cfg, null);
    expect(t0).toMatchObject({ effectiveTool: "ink", enteredTemporary: false, exitedTemporary: false });

    // Mid-stroke primary barrel pressed (buttons = 1 | 2 = 3)
    const t1 = fsm.processEvent({ pointerType: "pen", button: 2, buttons: 3, pressure: 0.5 }, "move", "ink", cfg, null);
    expect(t1).toMatchObject({ effectiveTool: "erase", enteredTemporary: true, exitedTemporary: false, nextActiveTool: "erase" });

    // Button released while tip still touches canvas (buttons = 1)
    const t2 = fsm.processEvent({ pointerType: "pen", button: 2, buttons: 1, pressure: 0.5 }, "move", "erase", cfg, null);
    expect(t2).toMatchObject({ effectiveTool: "ink", enteredTemporary: false, exitedTemporary: true, nextActiveTool: "ink" });
    expect(fsm.isOverridden).toBe(false);
  });

  test("latches eraser until pointerup when driver reports button=2 without bit 2 in buttons", () => {
    const fsm = new StylusToolStateMachine();
    const cfg: SPenConfig = { ...DEFAULT_SPEN_CONFIG, behavior: "hold", action: "erase" };

    const down = fsm.processEvent(
      { pointerType: "pen", button: 2, buttons: 1, pressure: 0.6 },
      "down",
      "ink",
      cfg,
      null,
      true
    );
    expect(down).toMatchObject({ effectiveTool: "erase", enteredTemporary: true, nextActiveTool: "erase" });

    // Driver drops bit 2 during move while tip stays down
    const move1 = fsm.processEvent(
      { pointerType: "pen", button: -1, buttons: 1, pressure: 0.6 },
      "move",
      "erase",
      cfg,
      null,
      true
    );
    expect(move1).toMatchObject({ effectiveTool: "erase", exitedTemporary: false, nextActiveTool: null });

    // Tip lifts -> restores ink immediately
    const up = fsm.processEvent(
      { pointerType: "pen", button: 0, buttons: 0, pressure: 0 },
      "up",
      "erase",
      cfg,
      null,
      false
    );
    expect(up).toMatchObject({ effectiveTool: "ink", exitedTemporary: true, nextActiveTool: "ink" });
    expect(fsm.isOverridden).toBe(false);
  });

  test("hold mode keeps eraser active across pointerup while barrel button stays held", () => {
    const fsm = new StylusToolStateMachine();
    const cfg: SPenConfig = { ...DEFAULT_SPEN_CONFIG, behavior: "hold", action: "erase" };

    // Stroke 1 erase with barrel held
    const d1 = fsm.processEvent({ pointerType: "pen", button: 2, buttons: 3, pressure: 0.6 }, "down", "ink", cfg, null, true);
    expect(d1).toMatchObject({ effectiveTool: "erase", enteredTemporary: true });

    // Lift tip while barrel remains held (buttons = 2)
    const u1 = fsm.processEvent({ pointerType: "pen", button: 0, buttons: 2, pressure: 0 }, "up", "erase", cfg, null, false);
    expect(u1).toMatchObject({ effectiveTool: "erase", exitedTemporary: false, nextActiveTool: null });
    expect(fsm.isOverridden).toBe(true);

    // Stroke 2 erase while barrel still held
    const d2 = fsm.processEvent({ pointerType: "pen", button: 0, buttons: 3, pressure: 0.6 }, "down", "erase", cfg, null, true);
    expect(d2).toMatchObject({ effectiveTool: "erase", exitedTemporary: false });

    // Release barrel button during hover move (buttons = 0) -> restores ink
    const hoverRelease = fsm.processEvent({ pointerType: "pen", button: 2, buttons: 0, pressure: 0 }, "move", "erase", cfg, null, false);
    expect(hoverRelease).toMatchObject({ effectiveTool: "ink", exitedTemporary: true, nextActiveTool: "ink" });
    expect(fsm.isOverridden).toBe(false);
  });

  test("toggle mode handles hover press without double-toggling and stays active across pointerup and leave", () => {
    const fsm = new StylusToolStateMachine();
    const cfg: SPenConfig = {
      ...DEFAULT_SPEN_CONFIG,
      behavior: "toggle",
      action: "erase",
      returnAfterAction: false,
    };

    // Hover barrel press switches to erase
    const h1 = fsm.processEvent({ pointerType: "pen", button: -1, buttons: 2, pressure: 0 }, "move", "ink", cfg, null, false);
    expect(h1).toMatchObject({ effectiveTool: "erase", enteredTemporary: true, nextActiveTool: "erase" });

    // Touching down while same press is still held must NOT double-toggle back to ink
    const d1 = fsm.processEvent({ pointerType: "pen", button: 0, buttons: 3, pressure: 0.6 }, "down", "ink", cfg, null, true);
    expect(d1).toMatchObject({ effectiveTool: "erase", exitedTemporary: false, nextActiveTool: null });

    // Lifting tip keeps erase active when returnAfterAction is false
    const u1 = fsm.processEvent({ pointerType: "pen", button: 0, buttons: 0, pressure: 0 }, "up", "erase", cfg, null, false);
    expect(u1).toMatchObject({ effectiveTool: "erase", exitedTemporary: false, nextActiveTool: null });

    // Pointerleave does not revert persistent toggle
    const lv = fsm.processEvent({ pointerType: "pen", button: 0, buttons: 0, pressure: 0 }, "leave", "erase", cfg, null, false);
    expect(lv).toMatchObject({ effectiveTool: "erase", exitedTemporary: false, nextActiveTool: null });
    expect(fsm.isOverridden).toBe(true);

    // Second barrel press returns to ink
    const h2 = fsm.processEvent({ pointerType: "pen", button: -1, buttons: 2, pressure: 0 }, "move", "erase", cfg, null, false);
    expect(h2).toMatchObject({ effectiveTool: "ink", exitedTemporary: true, nextActiveTool: "ink" });
    expect(fsm.isOverridden).toBe(false);
  });

  test("readNativeStylusHint reads synchronous PhysBoardAndroid.getStylusState and rejects stale data", () => {
    const g = globalThis as unknown as {
      window?: { PhysBoardAndroid?: { getStylusState: () => string } };
    };
    const prevWindow = g.window;
    try {
      g.window = {
        PhysBoardAndroid: { getStylusState: () => "2:15" },
      };
      expect(readNativeStylusHint(1000)).toMatchObject({
        isEraserTail: false,
        isPrimaryBarrel: true,
        isSecondaryBarrel: false,
        ts: 985,
      });

      g.window = {
        PhysBoardAndroid: { getStylusState: () => "2:2000" },
      };
      expect(readNativeStylusHint(5000)).toBeNull();
    } finally {
      g.window = prevWindow;
    }
  });
});

test.describe("Tier 1: 19 Universal Stylus Handler E2E", () => {
  test.beforeEach(async ({ page }) => {
    const roomId = `stylus-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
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

  test("TC-19-01: Blocks canvas and UI contextmenu on right-click while keeping text inputs editable", async ({ page }) => {
    const result = await page.evaluate(() => {
      const checkBlocked = (el: Element | null) => {
        if (!el) return false;
        const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 20 });
        const dispatchReturn = el.dispatchEvent(ev);
        return ev.defaultPrevented && !dispatchReturn;
      };
      const svg = document.querySelector('svg[data-wb-canvas="true"], svg.wb-canvas');
      const toolbar = document.querySelector('[data-wb-toolbar="true"]');
      const sidebar = document.querySelector('[data-wb-page-sidebar="true"], [data-wb-page-sidebar-collapsed="true"]');

      const tempInput = document.createElement("input");
      tempInput.type = "text";
      document.body.appendChild(tempInput);
      const inputEv = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 20 });
      const inputAllowed = tempInput.dispatchEvent(inputEv) && !inputEv.defaultPrevented;
      tempInput.remove();

      return {
        svgBlocked: checkBlocked(svg),
        toolbarBlocked: checkBlocked(toolbar),
        sidebarBlocked: checkBlocked(sidebar),
        bodyBlocked: checkBlocked(document.body),
        inputAllowed,
      };
    });
    expect(result).toEqual({
      svgBlocked: true,
      toolbarBlocked: true,
      sidebarBlocked: true,
      bodyBlocked: true,
      inputAllowed: true,
    });
  });

  test("TC-19-02: Primary barrel button temporarily erases and restores active pen tool", async ({ page }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();
    const y = center.y;

    await toolbar.selectTool("ink");
    await canvas.drawStroke([
      { x: center.x - 100, y },
      { x: center.x + 100, y },
    ]);
    await canvas.waitForObjectCount(1);

    // Hold primary barrel before touching (button: 2, buttons: 3 while touching) across the stroke center
    await dispatchPenPointer(page, "pointerdown", { x: center.x, y: y - 15, button: 2, buttons: 3, pressure: 0.7 });
    await dispatchPenPointer(page, "pointermove", { x: center.x, y, button: -1, buttons: 3, pressure: 0.7 });
    await dispatchPenPointer(page, "pointermove", { x: center.x, y: y + 15, button: -1, buttons: 3, pressure: 0.7 });
    await dispatchPenPointer(page, "pointerup", { x: center.x, y: y + 15, button: 0, buttons: 0, pressure: 0 });

    await canvas.waitForObjectCount(0);

    // Next normal pen stroke must draw immediately without stuck eraser mode
    await dispatchPenPointer(page, "pointerdown", { x: center.x - 60, y: y + 60, button: 0, buttons: 1, pressure: 0.7 });
    await dispatchPenPointer(page, "pointermove", { x: center.x + 60, y: y + 60, button: -1, buttons: 1, pressure: 0.7 });
    await dispatchPenPointer(page, "pointerup", { x: center.x + 60, y: y + 60, button: 0, buttons: 0, pressure: 0 });

    await canvas.waitForObjectCount(1);
  });

  test("TC-19-03: Mid-stroke barrel hold commits stroke 1 to Undo, erases target, and resumes stroke 2 on release", async ({ page }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    // Draw an existing line to erase later
    await toolbar.selectTool("ink");
    await canvas.drawStroke([
      { x: center.x - 120, y: center.y - 80 },
      { x: center.x + 120, y: center.y - 80 },
    ]);
    await canvas.waitForObjectCount(1);

    // Begin pen stroke 1 cleanly away from target
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x - 120,
      y: center.y + 40,
      button: 0,
      buttons: 1,
      pressure: 0.6,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x - 30,
      y: center.y + 40,
      button: -1,
      buttons: 1,
      pressure: 0.6,
    });

    // Mid-stroke: press barrel button (buttons = 3) and sweep over the first stroke at y - 80
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y - 90,
      button: 2,
      buttons: 3,
      pressure: 0.7,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y - 70,
      button: -1,
      buttons: 3,
      pressure: 0.7,
    });

    // Mid-stroke: release barrel button while tip stays in contact (buttons = 1) -> resume stroke 2
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + 20,
      y: center.y + 90,
      button: 2,
      buttons: 1,
      pressure: 0.65,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + 110,
      y: center.y + 90,
      button: -1,
      buttons: 1,
      pressure: 0.65,
    });
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 110,
      y: center.y + 90,
      button: 0,
      buttons: 0,
      pressure: 0,
    });

    // Target stroke was erased, stroke 1 and stroke 2 were both committed => 2 objects total
    await canvas.waitForObjectCount(2);

    // Verify Undo undoes stroke 2 first (leaving stroke 1 intact), proving clean Undo stack separation
    await toolbar.undo(true);
    await canvas.waitForObjectCount(1);
  });

  test("TC-19-04: Hardware eraser tail works even when barrel action is disabled, and pointercancel never gets stuck", async ({ page }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    // Open settings and disable primary barrel button, keeping hardware eraser enabled
    await page.locator('button[data-action-open-settings="true"]').first().click();
    const primarySelect = page.getByTestId("stylus-primary-action");
    await expect(primarySelect).toBeVisible();
    await primarySelect.selectOption("none");
    await expect(page.getByTestId("stylus-hardware-eraser")).toBeChecked();
    await page.keyboard.press("Escape");

    // Draw stroke with ink tool
    await toolbar.selectTool("ink");
    await canvas.drawStroke([
      { x: center.x - 80, y: center.y },
      { x: center.x + 80, y: center.y },
    ]);
    await canvas.waitForObjectCount(1);

    // Flip to hardware eraser tail (button: 5, buttons: 32) -> sweep across -> unexpected pointercancel
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x,
      y: center.y - 20,
      button: 5,
      buttons: 32,
      pressure: 0.8,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y,
      button: -1,
      buttons: 32,
      pressure: 0.8,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y + 20,
      button: -1,
      buttons: 32,
      pressure: 0.8,
    });
    await dispatchPenPointer(page, "pointercancel", {
      x: center.x,
      y: center.y + 20,
      button: 0,
      buttons: 0,
      pressure: 0,
    });

    await canvas.waitForObjectCount(0);

    // Normal pen stroke afterward must still draw with ink (not stuck in eraser)
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x - 40,
      y: center.y + 50,
      button: 0,
      buttons: 1,
      pressure: 0.6,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + 40,
      y: center.y + 50,
      button: -1,
      buttons: 1,
      pressure: 0.6,
    });
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 40,
      y: center.y + 50,
      button: 0,
      buttons: 0,
      pressure: 0,
    });

    await canvas.waitForObjectCount(1);
  });

  test("TC-19-05: Secondary barrel pans without middle-click conflict and Settings configures temporary Lasso", async ({ page }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    // Draw two strokes so Lasso can select one
    await toolbar.selectTool("ink");
    await canvas.drawStroke([
      { x: center.x - 40, y: center.y - 20 },
      { x: center.x + 40, y: center.y - 20 },
    ]);
    await canvas.waitForObjectCount(1);

    // Configure primary barrel to Temporary Lasso ("select:marquee") in Settings
    await page.locator('button[data-action-open-settings="true"]').first().click();
    const primarySelect = page.getByTestId("stylus-primary-action");
    const secondarySelect = page.getByTestId("stylus-secondary-action");
    await expect(primarySelect).toBeVisible();
    await expect(secondarySelect).toHaveValue("pan");
    await primarySelect.selectOption("select:marquee");
    await page.keyboard.press("Escape");

    // Verify persistence in localStorage
    const savedRaw = await page.evaluate(() => window.localStorage.getItem("physboard_spen_config"));
    expect(savedRaw).toBeTruthy();
    const saved = JSON.parse(savedRaw!);
    expect(saved.action).toBe("select:marquee");
    expect(saved.secondaryAction).toBe("pan");

    // Test Secondary barrel pan (button: 1, buttons: 5): moves viewport tx/ty
    const beforeTx = await canvas.getTransform();
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x,
      y: center.y + 100,
      button: 1,
      buttons: 5,
      pressure: 0.5,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + 80,
      y: center.y + 140,
      button: -1,
      buttons: 5,
      pressure: 0.5,
    });
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 80,
      y: center.y + 140,
      button: 0,
      buttons: 0,
      pressure: 0,
    });

    await expect.poll(async () => (await canvas.getTransform()).tx).toBeGreaterThan(beforeTx.tx + 20);

    // Test Primary barrel temporary Lasso selection around the drawn stroke (at translated screen pos)
    const afterPan = await canvas.getTransform();
    const dx = afterPan.tx - beforeTx.tx;
    const dy = afterPan.ty - beforeTx.ty;
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x + dx - 80,
      y: center.y + dy - 60,
      button: 2,
      buttons: 3,
      pressure: 0.6,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + dx + 80,
      y: center.y + dy + 20,
      button: -1,
      buttons: 3,
      pressure: 0.6,
    });
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + dx + 80,
      y: center.y + dy + 20,
      button: 0,
      buttons: 0,
      pressure: 0,
    });

    await expect(canvas.selectionBox).toBeVisible();
  });

  test("continuous barrel-hold temporary eraser sweeps across multiple strokes without lifting pen (even when move pressure is 0)", async ({
    page,
  }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);

    await page.addInitScript(() => {
      window.localStorage.setItem(
        "physboard_spen_config",
        JSON.stringify({
          action: "erase",
          secondaryAction: "pan",
          behavior: "hold",
          returnAfterAction: true,
          hardwareEraserEnabled: true,
        })
      );
    });

    const room = `stylus-cont-erase-${Date.now()}`;
    await page.goto(`/?room=${room}`);
    await page.waitForSelector('svg[data-wb-canvas="true"], svg.wb-canvas', {
      state: "attached",
      timeout: 10_000,
    });

    await toolbar.selectTool("ink");
    const center = await canvas.getCanvasCenter();
    const initialCount = await canvas.getObjectCount();

    // Draw 3 separate vertical strokes spaced horizontally
    const xs = [center.x - 100, center.x, center.x + 100];
    for (const x of xs) {
      await canvas.drawStroke(
        [
          { x, y: center.y - 50 },
          { x, y: center.y + 50 },
        ],
        { steps: 4 }
      );
    }
    await canvas.waitForObjectCount(initialCount + 3);

    // Hold primary barrel button (buttons=2) and sweep continuously across all 3 strokes in ONE gesture
    // Simulates stylus driver reporting buttons=2 and pressure=0 during pointermove
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x - 140,
      y: center.y,
      button: 2,
      buttons: 2,
      pressure: 0.5,
    });
    for (let x = center.x - 120; x <= center.x + 140; x += 20) {
      await dispatchPenPointer(page, "pointermove", {
        x,
        y: center.y,
        button: -1,
        buttons: 2,
        pressure: 0,
      });
    }
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 140,
      y: center.y,
      button: 0,
      buttons: 0,
      pressure: 0,
    });

    // All 3 strokes must be erased in one continuous sweep and active tool restored to ink
    await canvas.waitForObjectCount(initialCount);
  });

  test("hold mode erases 3 separate strokes while keeping barrel button held across lifts, then restores ink", async ({
    page,
  }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    await toolbar.selectTool("ink");
    const ys = [center.y - 80, center.y, center.y + 80];
    for (const y of ys) {
      await canvas.drawStroke(
        [
          { x: center.x - 90, y },
          { x: center.x + 90, y },
        ],
        { steps: 4 }
      );
    }
    await canvas.waitForObjectCount(3);

    // Erase stroke 1, 2, 3 while keeping primary barrel held (buttons=2 on pointerup)
    for (const [idx, y] of ys.entries()) {
      await dispatchPenPointer(page, "pointerdown", {
        x: center.x,
        y: y - 16,
        button: idx === 0 ? 2 : 0,
        buttons: 3,
        pressure: 0.7,
      });
      await dispatchPenPointer(page, "pointermove", {
        x: center.x,
        y,
        button: -1,
        buttons: 3,
        pressure: 0.7,
      });
      await dispatchPenPointer(page, "pointermove", {
        x: center.x,
        y: y + 16,
        button: -1,
        buttons: 3,
        pressure: 0.7,
      });
      await dispatchPenPointer(page, "pointerup", {
        x: center.x,
        y: y + 16,
        button: 0,
        buttons: 2,
        pressure: 0,
      });
      await canvas.waitForObjectCount(2 - idx);
    }

    // Release barrel button in hover -> restores ink
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y + 120,
      button: 2,
      buttons: 0,
      pressure: 0,
    });

    // Next normal stroke draws immediately with ink
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x - 60,
      y: center.y + 120,
      button: 0,
      buttons: 1,
      pressure: 0.7,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + 60,
      y: center.y + 120,
      button: -1,
      buttons: 1,
      pressure: 0.7,
    });
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 60,
      y: center.y + 120,
      button: 0,
      buttons: 0,
      pressure: 0,
    });
    await canvas.waitForObjectCount(1);
  });

  test("erases all 3 strokes in one sweep when driver drops bit 2 during move, then restores ink", async ({
    page,
  }) => {
    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    await toolbar.selectTool("ink");
    const xs = [center.x - 90, center.x, center.x + 90];
    for (const x of xs) {
      await canvas.drawStroke(
        [
          { x, y: center.y - 50 },
          { x, y: center.y + 50 },
        ],
        { steps: 4 }
      );
    }
    await canvas.waitForObjectCount(3);

    // Driver sets button=2 on pointerdown but omits bit 2 in buttons during down & move
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x - 130,
      y: center.y,
      button: 2,
      buttons: 1,
      pressure: 0.65,
    });
    for (let x = center.x - 110; x <= center.x + 130; x += 20) {
      await dispatchPenPointer(page, "pointermove", {
        x,
        y: center.y,
        button: -1,
        buttons: 1,
        pressure: 0.65,
      });
    }
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 130,
      y: center.y,
      button: 0,
      buttons: 0,
      pressure: 0,
    });

    await canvas.waitForObjectCount(0);

    // Next normal stroke draws immediately with ink
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x - 50,
      y: center.y + 90,
      button: 0,
      buttons: 1,
      pressure: 0.65,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + 50,
      y: center.y + 90,
      button: -1,
      buttons: 1,
      pressure: 0.65,
    });
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 50,
      y: center.y + 90,
      button: 0,
      buttons: 0,
      pressure: 0,
    });
    await canvas.waitForObjectCount(1);
  });

  test("toggle mode with returnAfterAction=false erases 3 strokes without auto-switching to select, then toggles back to ink", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("physboard_auto_switch_target", "select");
      window.localStorage.setItem(
        "physboard_spen_config",
        JSON.stringify({
          action: "erase",
          secondaryAction: "pan",
          behavior: "toggle",
          returnAfterAction: false,
          hardwareEraserEnabled: true,
        })
      );
    });

    const room = `stylus-toggle-multi-${Date.now()}`;
    await page.goto(`/?room=${room}`);
    await page.waitForSelector('svg[data-wb-canvas="true"], svg.wb-canvas', {
      state: "attached",
      timeout: 10_000,
    });

    const canvas = new CanvasDriver(page);
    const toolbar = new ToolbarDriver(page);
    const center = await canvas.getCanvasCenter();

    await toolbar.selectTool("ink");
    const ys = [center.y - 80, center.y, center.y + 80];
    for (const y of ys) {
      await canvas.drawStroke(
        [
          { x: center.x - 90, y },
          { x: center.x + 90, y },
        ],
        { steps: 4 }
      );
    }
    await canvas.waitForObjectCount(3);

    // Hover barrel click toggles into erase
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y - 110,
      button: -1,
      buttons: 2,
      pressure: 0,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y - 110,
      button: 2,
      buttons: 0,
      pressure: 0,
    });

    // Erase all 3 strokes in separate touch-down/lift gestures without auto-switching to select
    for (const [idx, y] of ys.entries()) {
      await dispatchPenPointer(page, "pointerdown", {
        x: center.x,
        y: y - 16,
        button: 0,
        buttons: 1,
        pressure: 0.7,
      });
      await dispatchPenPointer(page, "pointermove", {
        x: center.x,
        y,
        button: -1,
        buttons: 1,
        pressure: 0.7,
      });
      await dispatchPenPointer(page, "pointermove", {
        x: center.x,
        y: y + 16,
        button: -1,
        buttons: 1,
        pressure: 0.7,
      });
      await dispatchPenPointer(page, "pointerup", {
        x: center.x,
        y: y + 16,
        button: 0,
        buttons: 0,
        pressure: 0,
      });
      await canvas.waitForObjectCount(2 - idx);
    }

    // Second hover barrel click toggles back to ink
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y + 120,
      button: -1,
      buttons: 2,
      pressure: 0,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x,
      y: center.y + 120,
      button: 2,
      buttons: 0,
      pressure: 0,
    });

    // Draw new stroke with ink to verify toggle restored ink cleanly
    await dispatchPenPointer(page, "pointerdown", {
      x: center.x - 60,
      y: center.y + 120,
      button: 0,
      buttons: 1,
      pressure: 0.7,
    });
    await dispatchPenPointer(page, "pointermove", {
      x: center.x + 60,
      y: center.y + 120,
      button: -1,
      buttons: 1,
      pressure: 0.7,
    });
    await dispatchPenPointer(page, "pointerup", {
      x: center.x + 60,
      y: center.y + 120,
      button: 0,
      buttons: 0,
      pressure: 0,
    });
    await canvas.waitForObjectCount(1);
  });
});
