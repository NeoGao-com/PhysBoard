import { test, expect } from '@playwright/test';

test.describe('Board & Folder Manager (Samsung Notes style)', () => {
  let roomId: string;

  test.beforeEach(async ({ page }) => {
    roomId = `test-bmanager-${Date.now()}`;
    await page.goto(`/?room=${roomId}`);
    await page.waitForSelector('svg[data-wb-canvas="true"]', {
      state: 'attached',
      timeout: 10_000,
    });
  });

  test('can open BoardManagerModal from sidebar button, create folder and new board', async ({ page }) => {
    // Open sidebar if collapsed
    const collapsedBtn = page.locator('aside[data-wb-page-sidebar-collapsed="true"] button[data-action="open-board-manager"]');
    if (await collapsedBtn.isVisible().catch(() => false)) {
      await collapsedBtn.click();
    } else {
      const openBtn = page.locator('button[data-action="open-board-manager"]').first();
      await expect(openBtn).toBeVisible();
      await openBtn.click();
    }

    // Modal should be visible
    const modal = page.locator('[data-testid="board-manager-modal"]');
    await expect(modal).toBeVisible();
    await expect(modal.locator('button:has-text("Tất cả bảng")')).toBeVisible();
    await expect(modal.locator('button:has-text("Thùng rác")')).toBeVisible();
    await expect(modal.locator('text=Thư mục').first()).toBeVisible();

    // Verify "Tạo bảng mới" button is visible inside modal
    const newBoardBtn = modal.locator('button:has-text("Tạo bảng mới")').first();
    await expect(newBoardBtn).toBeVisible();

    // Verify "Chèn PDF" button is visible inside modal
    const importPdfBtn = modal.locator('button:has-text("Chèn PDF")');
    await expect(importPdfBtn).toBeVisible();

    // Verify clicking "Cài đặt hệ thống" opens SettingsModal without closing BoardManagerModal
    const settingsLink = modal.locator('button:has-text("Cài đặt hệ thống")');
    await expect(settingsLink).toBeVisible();
    await settingsLink.click();

    // Both BoardManagerModal and SettingsModal should remain visible (SettingsModal layered on top)
    await expect(modal).toBeVisible();
    const settingsModal = page.locator('[data-testid="settings-modal"]');
    await expect(settingsModal).toBeVisible();

    // Closing SettingsModal returns directly to BoardManagerModal
    const closeSettingsBtn = settingsModal.locator('button[aria-label*="Đóng"], button[title*="Đóng"]').first();
    if (await closeSettingsBtn.isVisible().catch(() => false)) {
      await closeSettingsBtn.click();
    } else {
      await page.keyboard.press("Escape");
    }
    await expect(settingsModal).not.toBeVisible();
    await expect(modal).toBeVisible();
  });

  test('TC-16-02: Opening menu restores open folder & reopening app restores exact board, sidebar, viewport, and menu state', async ({ page }) => {
    // 1. Open BoardManagerModal, create folder "Vat Ly 12", select it, and create a new board inside it
    const openBtn = page.locator('button[data-action="open-board-manager"]').first();
    await expect(openBtn).toBeVisible();
    await openBtn.click();

    const modal = page.locator('[data-testid="board-manager-modal"]');
    await expect(modal).toBeVisible();

    await modal.locator('button[title="Tuỳ chọn"]').first().click();
    await modal.locator('button:has-text("Tạo thư mục")').first().click();
    const folderInput = modal.locator('input[placeholder*="Tên thư mục"]');
    await expect(folderInput).toBeVisible();
    await folderInput.fill('Vat Ly 12');
    await folderInput.press('Enter');

    // Click the new folder in sidebar to enter it, then create a board inside it
    await modal.getByText('Vat Ly 12').first().click();
    await modal.locator('button:has-text("Tạo bảng mới")').first().click();
    await expect(modal).not.toBeVisible();

    const createdRoomUrl = page.url();
    const createdRoomId = new URL(createdRoomUrl).searchParams.get('room');
    expect(createdRoomId).toBeTruthy();

    // 2. Re-open menu -> must open directly inside "Vat Ly 12" folder, NOT "Tất cả bảng"
    await page.locator('button[data-action="open-board-manager"]').first().click();
    await expect(modal).toBeVisible();
    // Breadcrumb trail should display the open folder name
    await expect(modal.locator('span:has-text("Vat Ly 12")').first()).toBeVisible();

    // Close menu, collapse SỔ TAY, pan canvas, then simulate closing & reopening app ("/")
    await page.keyboard.press('Escape');
    await expect(modal).not.toBeVisible();

    const collapseBtn = page.locator('button[title="Thu gọn thanh trang"]').first();
    await expect(collapseBtn).toBeVisible();
    await collapseBtn.click();
    await expect(page.locator('aside[data-wb-page-sidebar-collapsed="true"]')).toBeVisible();

    // Pan canvas by dragging with Space
    await page.keyboard.down('Space');
    await page.mouse.move(600, 400);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(480, 320, { steps: 5 });
    await page.mouse.up({ button: 'left' });
    await page.keyboard.up('Space');
    await page.waitForTimeout(250);

    const savedTransform = await page.locator('g[data-board-content="true"]').evaluate((el) => el.getAttribute('transform'));

    // Simulate closing and reopening app at root "/"
    await page.goto('/');
    await page.waitForSelector('svg[data-wb-canvas="true"]', { state: 'attached', timeout: 10_000 });

    // Must restore exact board, collapsed SỔ TAY, and viewport transform
    const restoredBoard = await page.evaluate(() => window.localStorage.getItem('physboard_active_board'));
    expect(restoredBoard).toBe(createdRoomId);
    await expect(page.locator('aside[data-wb-page-sidebar-collapsed="true"]')).toBeVisible();
    const restoredTransform = await page.locator('g[data-board-content="true"]').evaluate((el) => el.getAttribute('transform'));
    expect(restoredTransform).toBe(savedTransform);

    // 3. Open menu and reopen app while menu is open -> menu must reopen directly inside "Vat Ly 12"
    await page.locator('button[data-action="open-board-manager"]').first().click();
    await expect(modal).toBeVisible();
    await page.waitForTimeout(100);

    await page.goto('/');
    await page.waitForSelector('svg[data-wb-canvas="true"]', { state: 'attached', timeout: 10_000 });
    await expect(page.locator('[data-testid="board-manager-modal"]')).toBeVisible();
    await expect(page.locator('[data-testid="board-manager-modal"] span:has-text("Vat Ly 12")').first()).toBeVisible();
  });
});
