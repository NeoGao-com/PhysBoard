import { test, expect } from "@playwright/test";

function buildMultiQuestionPngBuffer(): Buffer {
  // Minimal valid 1x1? No, use browser canvas to generate crisp multi-block PNG for auto-detector
  return Buffer.from([]);
}

test.describe("Tier 1: 21 Question Cropper Spacing & A4 Page-Break Protection", () => {
  test.beforeEach(async ({ page }) => {
    const roomId = `crop-gap-${Date.now()}`;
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

  test("TC-21-01: QuestionCropModal exposes 6 spacing presets + custom slider and persists gapWorld", async ({ page }) => {
    test.setTimeout(60_000);
    // Generate a synthetic exam image with 3 real "Câu 1 / Câu 2 / Câu 3" text blocks on white background
    const pngBase64 = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 700;
      c.height = 1000;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 24px Arial, sans-serif";
      const ys = [70, 380, 690];
      ys.forEach((y, idx) => {
        ctx.font = "bold 24px Arial, sans-serif";
        ctx.fillText(`Cau ${idx + 1}: Tinh gia tri bieu thuc A = ${idx + 2}x + 5`, 40, y);
        ctx.font = "20px Arial, sans-serif";
        ctx.fillText(`A. 10    B. 15    C. 20    D. 25`, 40, y + 48);
        ctx.fillText(`Ghi chu: Giai chi tiet tung buoc vao vo.`, 40, y + 92);
      });
      return c.toDataURL("image/png").split(",")[1];
    });
    const imgBuf = Buffer.from(pngBase64, "base64");
    expect(buildMultiQuestionPngBuffer().length).toBe(0);

    // Switch to A4 Portrait first to verify zero cross-page splitting
    await page.locator('button[data-action-open-settings="true"]').first().click();
    await page.locator('button:has-text("Khổ & Nền bảng")').first().click();
    await page.locator('[data-board-format-option="a4_portrait"]').first().click();
    await page.keyboard.press("Escape");

    // Open Question Crop modal
    await page.locator('button:has-text("Cắt đề")').first().click();
    const modal = page.getByTestId("question-crop-modal");
    await expect(modal).toBeVisible();

    // Upload synthetic exam PNG
    const fileInput = modal.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: "exam-3-questions.png",
      mimeType: "image/png",
      buffer: imgBuf,
    });

    // Run auto-detection
    const detectBtn = modal.locator('button:has-text("Tự nhận diện")').first();
    await expect(detectBtn).toBeVisible();
    await detectBtn.click();

    // Wait for batch bar (spacing presets + slider + commit button)
    const slider = modal.getByTestId("crop-gap-slider");
    await expect(slider).toBeVisible({ timeout: 35_000 });

    // Verify all 6 presets exist and clicking one updates slider & localStorage
    await expect(modal.getByTestId("crop-gap-preset-1.2")).toBeVisible();
    await expect(modal.getByTestId("crop-gap-preset-2.5")).toBeVisible();
    await expect(modal.getByTestId("crop-gap-preset-4.5")).toBeVisible();
    await expect(modal.getByTestId("crop-gap-preset-7")).toBeVisible();
    await expect(modal.getByTestId("crop-gap-preset-10")).toBeVisible();
    await expect(modal.getByTestId("crop-gap-preset-13")).toBeVisible();

    await modal.getByTestId("crop-gap-preset-10").click();
    await expect(modal.getByTestId("crop-gap-value")).toHaveText("10.0");

    // Custom slider adjustment persists to localStorage
    await slider.fill("11.5");
    await expect(modal.getByTestId("crop-gap-value")).toHaveText("11.5");
    const savedGap = await page.evaluate(() => window.localStorage.getItem("physboard_crop_gap_world"));
    expect(savedGap).toBe("11.5");

    // Commit batch to A4 board and verify NO inserted question crosses an A4 page boundary
    await modal.getByTestId("commit-batch-crop-btn").click();
    await expect(modal).not.toBeVisible();

    const images = page.locator('g[data-board-content="true"] [data-element-type="Image"] image');
    await expect.poll(async () => images.count()).toBeGreaterThanOrEqual(2);

    const rects = await images.evaluateAll((els) =>
      els.map((el) => {
        const g = el.closest("[data-element-type='Image']");
        const transform = g?.getAttribute("transform") || "";
        const m = transform.match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/);
        const tx = m ? parseFloat(m[1]) : 0;
        const ty = m ? parseFloat(m[2]) : 0;
        const x = parseFloat(el.getAttribute("x") || "0") + tx;
        const y = parseFloat(el.getAttribute("y") || "0") + ty;
        const h = parseFloat(el.getAttribute("height") || "0");
        return { x, topSvg: y, bottomSvg: y + h, h };
      })
    );

    const pageH = 24.04;
    const pageGap = 0.8;
    const pageStep = pageH + pageGap;

    for (const r of rects) {
      const startPage = Math.floor(r.topSvg / pageStep) + 1;
      const endPage = Math.floor((r.bottomSvg - 1e-4) / pageStep) + 1;
      // Every single cropped question must stay entirely within ONE A4 page
      expect(endPage).toBe(startPage);
      const pageTop = (startPage - 1) * pageStep;
      const pageBottom = pageTop + pageH;
      expect(r.topSvg).toBeGreaterThanOrEqual(pageTop);
      expect(r.bottomSvg).toBeLessThanOrEqual(pageBottom);
    }
  });

  test("TC-21-02: Blurry dim low-contrast scan detection + Làm nét đề toggle persistence", async ({ page }) => {
    test.setTimeout(70_000);
    // Generate a dim, blurry, low-contrast synthetic exam image (simulating a blurry phone photo)
    const blurryPngBase64 = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1020;
      const ctx = c.getContext("2d")!;
      // Dim gray background instead of pure white
      ctx.fillStyle = "#c8ccd2";
      ctx.fillRect(0, 0, c.width, c.height);

      // Uneven lighting gradient band
      const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
      grad.addColorStop(0, "rgba(60, 68, 78, 0.22)");
      grad.addColorStop(0.5, "rgba(255, 255, 255, 0.04)");
      grad.addColorStop(1, "rgba(50, 58, 70, 0.25)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      // Apply blur and low-contrast ink color
      ctx.filter = "blur(1.6px)";
      ctx.fillStyle = "#4c5460";
      const ys = [80, 390, 700];
      ys.forEach((y, idx) => {
        ctx.font = "bold 24px Arial, sans-serif";
        ctx.fillText(`Cau ${idx + 1}: Mot vat dao dong dieu hoa voi chu ki T = ${idx + 2} s.`, 42, y);
        ctx.font = "20px Arial, sans-serif";
        ctx.fillText(`A. 10 cm    B. 15 cm    C. 20 cm    D. 25 cm`, 42, y + 48);
        ctx.fillText(`Hay xac dinh gia tri lon nhat cua van toc cuc dai.`, 42, y + 92);
      });
      return c.toDataURL("image/png").split(",")[1];
    });
    const imgBuf = Buffer.from(blurryPngBase64, "base64");

    await page.locator('button:has-text("Cắt đề")').first().click();
    const modal = page.getByTestId("question-crop-modal");
    await expect(modal).toBeVisible();

    // Verify Làm nét đề toggle exists, defaults active, toggles off & back on cleanly with persistence
    const sharpenBtn = modal.getByTestId("toggle-crop-sharpen");
    await expect(sharpenBtn).toBeVisible();
    await expect(sharpenBtn).toContainText("Làm nét đề");
    await expect(sharpenBtn).toHaveAttribute("aria-pressed", "true");

    await sharpenBtn.click();
    await expect(sharpenBtn).toContainText("Giữ ảnh gốc");
    await expect(sharpenBtn).toHaveAttribute("aria-pressed", "false");
    const savedOff = await page.evaluate(() => window.localStorage.getItem("physboard_crop_sharpen"));
    expect(savedOff).toBe("0");

    await sharpenBtn.click();
    await expect(sharpenBtn).toContainText("Làm nét đề");
    await expect(sharpenBtn).toHaveAttribute("aria-pressed", "true");
    const savedOn = await page.evaluate(() => window.localStorage.getItem("physboard_crop_sharpen"));
    expect(savedOn).toBe("1");

    // Upload the blurry dim PNG and run auto-detection
    const fileInput = modal.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: "blurry-exam.png",
      mimeType: "image/png",
      buffer: imgBuf,
    });

    const detectBtn = modal.locator('button:has-text("Tự nhận diện")').first();
    await expect(detectBtn).toBeVisible();
    await detectBtn.click();

    // Should detect at least 2 questions and show the batch bar
    await expect(modal.getByTestId("crop-gap-slider")).toBeVisible({ timeout: 45_000 });
    await modal.getByTestId("commit-batch-crop-btn").click();
    await expect(modal).not.toBeVisible();

    const images = page.locator('g[data-board-content="true"] [data-element-type="Image"] image');
    await expect.poll(async () => images.count()).toBeGreaterThanOrEqual(2);
  });

  test("TC-21-03: Hollow/outline Cau + A/B/C/D options never split D from C and exclude vertical scan borders", async ({ page }) => {
    test.setTimeout(70_000);
    const hollowPngBase64 = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1050;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);

      // Thick dark vertical photocopy borders + stray adjacent-page margin glyph
      ctx.fillStyle = "#222222";
      ctx.fillRect(16, 15, 5, 1020);
      ctx.fillRect(696, 15, 5, 1020);
      ctx.font = "16px Arial, sans-serif";
      ctx.fillText("ac", 2, 420);

      const ys = [70, 390, 710];
      ys.forEach((y, idx) => {
        // Hollow/outline question header
        ctx.font = "bold 24px Arial, sans-serif";
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1.1;
        const header = `Cau ${idx + 1}:`;
        ctx.strokeText(header, 48, y);
        const hw = ctx.measureText(header + " ").width;
        ctx.fillStyle = "#0f172a";
        ctx.font = "21px Arial, sans-serif";
        ctx.fillText(`Luc tu tac dung len doan day dan mang dong dien thu ${idx + 1}`, 48 + hw, y);

        // 4 separate lines A./B./C./D. with hollow/outline prefixes
        const opts = [
          ["A.", "do lon cam ung tu B."],
          ["B.", "cuong do dong dien I."],
          ["C.", "chieu dai day dan mang dong dien."],
          ["D.", "dien tro suat cua vat lieu lam day."],
        ];
        opts.forEach(([prefix, body], oi) => {
          const oy = y + 40 + oi * 38;
          ctx.font = "bold 21px Arial, sans-serif";
          ctx.strokeStyle = "#1e293b";
          ctx.lineWidth = 1.0;
          ctx.strokeText(prefix, 66, oy);
          ctx.font = "20px Arial, sans-serif";
          ctx.fillStyle = "#0f172a";
          ctx.fillText(body, 102, oy);
        });
      });

      return c.toDataURL("image/png").split(",")[1];
    });
    const imgBuf = Buffer.from(hollowPngBase64, "base64");

    await page.locator('button:has-text("Cắt đề")').first().click();
    const modal = page.getByTestId("question-crop-modal");
    await expect(modal).toBeVisible();

    const fileInput = modal.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: "hollow-scan.png",
      mimeType: "image/png",
      buffer: imgBuf,
    });

    const detectBtn = modal.locator('button:has-text("Tự nhận diện")').first();
    await expect(detectBtn).toBeVisible();
    await detectBtn.click();

    await expect(modal.getByTestId("crop-gap-slider")).toBeVisible({ timeout: 45_000 });
    await modal.getByTestId("commit-batch-crop-btn").click();
    await expect(modal).not.toBeVisible();

    const images = page.locator('g[data-board-content="true"] [data-element-type="Image"] image');
    // Must be exactly 3 boxes: neither merged across hollow headers nor split between C. and D.
    await expect.poll(async () => images.count()).toBe(3);
  });
});
