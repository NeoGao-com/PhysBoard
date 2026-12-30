import { test, expect } from "@playwright/test";
import { WHITEBOARD_COMMANDS } from "../../../src/lib/canvas/commands";

test.describe("Unified Command Palette & Sidebar Icons", () => {
  test("every command renders an SVG icon matching toolbar style with zero overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("physboard_feature_guide_seen_v1", "1");
      } catch {
        // ignore
      }
    });

    await page.goto(`/?room=cmd-icons-${Date.now()}`);
    await page.waitForSelector('svg[data-wb-canvas="true"], svg.wb-canvas', {
      state: "attached",
      timeout: 15_000,
    });

    // Open Command Palette via sidebar button or Ctrl+K
    const shortcutBtn = page.locator('button[title="Cửa sổ lệnh & Phím tắt"]').first();
    if (await shortcutBtn.isVisible()) {
      await shortcutBtn.click();
    } else {
      await page.keyboard.press("Control+k");
    }

    const palette = page.locator('[data-wb-command-palette="true"]');
    await expect(palette).toBeVisible();

    // Header icon must be an SVG (not raw Unicode ⌘)
    const headerIcon = palette.locator('[data-cmd-header-icon="true"]');
    await expect(headerIcon.locator("svg")).toHaveCount(1);
    expect((await headerIcon.textContent())?.trim()).toBe("");

    // Every single command in WHITEBOARD_COMMANDS must render an <svg> inside its badge
    const audit = await page.evaluate((cmdIds: string[]) => {
      const missing: string[] = [];
      const overflow: string[] = [];
      for (const id of cmdIds) {
        const badge = document.querySelector(`[data-cmd-icon="${id}"]`);
        if (!badge) {
          missing.push(`${id} (badge missing)`);
          continue;
        }
        const svg = badge.querySelector("svg");
        if (!svg) {
          missing.push(`${id} (svg missing)`);
          continue;
        }
        const bRect = badge.getBoundingClientRect();
        const sRect = svg.getBoundingClientRect();
        if (sRect.width > bRect.width + 1 || sRect.height > bRect.height + 1) {
          overflow.push(`${id}: svg ${sRect.width}x${sRect.height} > badge ${bRect.width}x${bRect.height}`);
        }
      }
      return { missing, overflow };
    }, WHITEBOARD_COMMANDS.map((c) => c.id));

    expect(audit.missing).toEqual([]);
    expect(audit.overflow).toEqual([]);

    // Switch to "Thao tác & Trang" tab and confirm zoomReset & action icons render cleanly
    await palette.locator('button:has-text("Thao tác & Trang")').click();
    const zoomResetBadge = palette.locator('[data-cmd-icon="action:zoomReset"]');
    await expect(zoomResetBadge).toBeVisible();
    await expect(zoomResetBadge.locator("svg")).toHaveCount(1);

    // Ensure raw text "100%" is NOT overflowing as a text badge
    const zoomResetBox = await zoomResetBadge.boundingBox();
    const zoomResetSvgBox = await zoomResetBadge.locator("svg").boundingBox();
    expect(zoomResetBox).not.toBeNull();
    expect(zoomResetSvgBox).not.toBeNull();
    expect(zoomResetSvgBox!.width).toBeLessThanOrEqual(zoomResetBox!.width);
    expect(zoomResetSvgBox!.height).toBeLessThanOrEqual(zoomResetBox!.height);

    // Verify zero console errors and zero page errors
    expect(errors).toEqual([]);
  });

  test("Plane and Space geometry dropdown menus render unified SVG icons with no horizontal overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    await page.addInitScript(() => {
      try {
        window.localStorage.setItem("physboard_feature_guide_seen_v1", "1");
      } catch {
        // ignore
      }
    });

    await page.goto(`/?room=menu-icons-${Date.now()}`);
    await page.waitForSelector('svg[data-wb-canvas="true"], svg.wb-canvas', {
      state: "attached",
      timeout: 15_000,
    });

    // 1. Check PlaneGeometryMenu ("Hình phẳng")
    await page.locator('button[data-dropdown="planeGeometry"]').first().click();
    const planeMenu = page.locator('[data-wb-plane-menu="true"]');
    await expect(planeMenu).toBeVisible();

    const planeAudit = await planeMenu.evaluate((el) => {
      const icons = Array.from(el.querySelectorAll("[data-menu-icon]"));
      const missingSvg = icons
        .filter((node) => !node.querySelector("svg"))
        .map((node) => node.getAttribute("data-menu-icon"));
      const hasOverflow = el.scrollWidth > el.clientWidth + 1;
      return { count: icons.length, missingSvg, hasOverflow };
    });
    expect(planeAudit.count).toBeGreaterThanOrEqual(20);
    expect(planeAudit.missingSvg).toEqual([]);
    expect(planeAudit.hasOverflow).toBe(false);

    // Close plane menu
    await page.keyboard.press("Escape");
    await expect(planeMenu).toBeHidden();

    // 2. Check SpaceGeometryMenu ("Không gian")
    await page.locator('button[data-dropdown="spaceGeometry"]').first().click();
    const spaceMenu = page.locator('[data-wb-space-menu="true"]');
    await expect(spaceMenu).toBeVisible();

    const spaceAudit = await spaceMenu.evaluate((el) => {
      const icons = Array.from(el.querySelectorAll("[data-menu-icon]"));
      const missingSvg = icons
        .filter((node) => !node.querySelector("svg"))
        .map((node) => node.getAttribute("data-menu-icon"));
      const hasOverflow = el.scrollWidth > el.clientWidth + 1;
      return { count: icons.length, missingSvg, hasOverflow };
    });
    expect(spaceAudit.count).toBeGreaterThanOrEqual(25);
    expect(spaceAudit.missingSvg).toEqual([]);
    expect(spaceAudit.hasOverflow).toBe(false);
    await page.keyboard.press("Escape");
    await expect(spaceMenu).toBeHidden();

    // 3. Check Functions, Statistics & RealWorld dropdown menus
    const menuChecks = [
      { dropdown: "functions", menuSel: '[data-wb-menu="functions"]', minIcons: 7 },
      { dropdown: "statistics", menuSel: '[data-wb-menu="statistics"]', minIcons: 9 },
      { dropdown: "realworld", menuSel: '[data-wb-menu="realworld"]', minIcons: 10 },
    ];
    for (const mc of menuChecks) {
      await page.locator(`button[data-dropdown="${mc.dropdown}"]`).first().click();
      const menuEl = page.locator(mc.menuSel);
      await expect(menuEl).toBeVisible();
      const audit = await menuEl.evaluate((el) => {
        const icons = Array.from(el.querySelectorAll("[data-menu-icon]"));
        const missingSvg = icons
          .filter((node) => !node.querySelector("svg"))
          .map((node) => node.getAttribute("data-menu-icon"));
        const hasOverflow = el.scrollWidth > el.clientWidth + 1;
        return { count: icons.length, missingSvg, hasOverflow };
      });
      expect(audit.count, `${mc.dropdown} icon count`).toBeGreaterThanOrEqual(mc.minIcons);
      expect(audit.missingSvg, `${mc.dropdown} missing SVGs`).toEqual([]);
      expect(audit.hasOverflow, `${mc.dropdown} horizontal overflow`).toBe(false);
      await page.keyboard.press("Escape");
      await expect(menuEl).toBeHidden();
    }

    expect(errors).toEqual([]);
  });
});
