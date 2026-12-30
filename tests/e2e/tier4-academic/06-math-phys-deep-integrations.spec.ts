import { test, expect } from '@playwright/test';
import { CanvasDriver } from '../helpers/canvas-driver';
import { ToolbarDriver } from '../helpers/toolbar-driver';

test.describe('Tier 4: Math & Physics Deep Integrations', () => {
  let canvas: CanvasDriver;
  let toolbar: ToolbarDriver;

  test.beforeEach(async ({ page }) => {
    canvas = new CanvasDriver(page);
    toolbar = new ToolbarDriver(page);
    const roomId = `deep-integrations-${Date.now()}`;
    await page.goto(`/?room=${roomId}`);
    await canvas.svgCanvas.waitFor({ state: 'attached', timeout: 15_000 });
  });

  test('Physics Drawer Integration: Insert physics formula directly onto canvas', async ({ page }) => {
    // Open Physics Drawer and insert a physics formula onto the canvas
    await page.locator('[data-action="open-physics-drawer"]').first().click();
    const drawer = page.locator('[data-testid="physics-drawer"]');
    await drawer.waitFor({ state: 'visible' });

    const firstFormulaBtn = drawer.locator('[data-physics-insert-formula]').first();
    await expect(firstFormulaBtn).toBeVisible();
    await firstFormulaBtn.click();

    await expect(page.locator('g[data-element-type="MathText"]').first()).toBeVisible();
  });

  test('Formula Popover: 1-click Quick Actions (Vẽ đồ thị, Bảng biến thiên, Tô miền tích phân)', async ({
    page,
  }) => {
    // Select Formula tool from Toolbar
    await page.locator('[data-tool="formula"]').click();
    const center = await canvas.getCanvasCenter();
    await canvas.clickAt(center);

    // Verify MathEditor modal / card is visible with the 3 quick action buttons
    const mathEditor = page.locator('.wb-math-editor');
    await expect(mathEditor).toBeVisible();

    const plotBtn = mathEditor.locator('[data-action="formula-quick-plot"]');
    const varTableBtn = mathEditor.locator('[data-action="formula-quick-vartable"]');
    const shadeBtn = mathEditor.locator('[data-action="formula-quick-shade"]');

    await expect(plotBtn).toBeVisible();
    await expect(varTableBtn).toBeVisible();
    await expect(shadeBtn).toBeVisible();

    // Click "Tạo bảng biến thiên"
    await varTableBtn.click();
    await expect(page.locator('g[data-element-type="VarTable"]').first()).toBeVisible();
  });

  test('3D Net Unfolding: Unfold 3D solid into 2D printable net', async ({ page }) => {
    // Insert 3D Pyramid
    await toolbar.selectDropdownItem('Không gian', 'Chóp tam giác');
    const center = await canvas.getCanvasCenter();
    await canvas.clickAt(center);

    const solid = page.locator('g[data-element-type="Solid3D"]').first();
    await expect(solid).toBeVisible();

    // Choose Unfold tool from 3D space menu
    await toolbar.selectDropdownItem('Không gian', 'Trải phẳng (Net 2D)');

    // Click on the pyramid to unfold it
    await canvas.clickAt(center);

    // Verify 2D unfolded polygons were created
    const netPolygons = page.locator('g[data-element-type="GeomPolygon"]');
    await expect.poll(async () => netPolygons.count(), { timeout: 7000 }).toBeGreaterThanOrEqual(2);
  });
});
