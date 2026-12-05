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

  test("TC-21-04: Dense left-aligned exam does not clip 'Câu'/'A./B./C./D.' & portrait mode has zero UI overlap", async ({ page }) => {
    test.setTimeout(60_000);
    // 1. Test dense left-aligned text at x=75/720 (10.4%) — must NOT be mistaken for a photocopy border
    const densePngBase64 = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1000;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#0f172a";
      const ys = [70, 290, 510, 730];
      ys.forEach((y, idx) => {
        ctx.font = "bold 21px Arial, sans-serif";
        ctx.fillText(`Cau ${idx + 8}: Trong qua trinh dang ap cua mot khoi khi li tuong`, 75, y);
        ctx.font = "19px Arial, sans-serif";
        ctx.fillText(`A. nhiet do cua khoi khi khong doi.`, 75, y + 36);
        ctx.fillText(`B. the tich cua khoi khi tang khi nhiet do giam.`, 75, y + 70);
        ctx.fillText(`C. the tich cua khoi khi giam khi nhiet do giam.`, 75, y + 104);
        ctx.fillText(`D. the tich cua khoi khi khong doi.`, 75, y + 138);
      });
      return c.toDataURL("image/png").split(",")[1];
    });
    const imgBuf = Buffer.from(densePngBase64, "base64");

    await page.locator('button:has-text("Cắt đề")').first().click();
    const modal = page.getByTestId("question-crop-modal");
    await expect(modal).toBeVisible();

    await modal.locator('input[type="file"]').first().setInputFiles({
      name: "dense-left-aligned.png",
      mimeType: "image/png",
      buffer: imgBuf,
    });

    await modal.locator('button:has-text("Tự nhận diện")').first().click();
    await expect(modal.getByTestId("crop-gap-slider")).toBeVisible({ timeout: 45_000 });

    // Every detected box must start at or before x=10% (so "Cau 8" / "A./B./C./D." at x=10.4% are never clipped)
    const boxLefts = await modal.locator("[data-detected-box]").evaluateAll((els) =>
      els.map((el) => parseFloat(el.style.left || "100"))
    );
    expect(boxLefts.length).toBeGreaterThanOrEqual(3);
    for (const leftPct of boxLefts) {
      expect(leftPct).toBeLessThanOrEqual(10.0);
    }
    await page.keyboard.press("Escape");

    // 2. Test portrait viewport (768x1024): Toolbar, expanded SỔ TAY, and SelectionBar must NOT overlap
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(200);

    // Draw a quick stroke, switch to Select, and marquee-select it so SelectionBar appears
    await page.locator('button[title*="Bút"], button:has-text("Bút")').first().click();
    await page.mouse.move(320, 360);
    await page.mouse.down({ button: "left" });
    await page.mouse.move(460, 440, { steps: 5 });
    await page.mouse.up({ button: "left" });

    await page.locator('button[title*="Chọn"], button:has-text("Chọn")').first().click();
    await page.mouse.move(300, 340);
    await page.mouse.down({ button: "left" });
    await page.mouse.move(480, 460, { steps: 5 });
    await page.mouse.up({ button: "left" });

    // Open SỔ TAY while SelectionBar is visible
    const expandBtn = page.locator('button[title="Mở sổ tay trang"]').first();
    if (await expandBtn.isVisible().catch(() => false)) {
      await expandBtn.click();
    }
    const sidebar = page.locator('[data-wb-page-sidebar="true"]');
    await expect(sidebar).toBeVisible();
    const toolbar = page.locator('header[data-wb-toolbar="true"]');
    const selBar = page.locator('[data-wb-selection-bar="true"]');
    await expect(selBar).toBeVisible();

    const sbBox = await sidebar.boundingBox();
    const tbBox = await toolbar.boundingBox();
    const selBox = await selBar.boundingBox();
    expect(sbBox).not.toBeNull();
    expect(tbBox).not.toBeNull();
    expect(selBox).not.toBeNull();

    // SỔ TAY must start below Toolbar (never covering [P] / [Chọn] / [Bút])
    expect(sbBox!.y).toBeGreaterThanOrEqual(tbBox!.y + tbBox!.height - 1);
    // SelectionBar must settle to the right of SỔ TAY (after 0.2s transition) and sit above bottom Zoom pill
    await expect.poll(async () => (await selBar.boundingBox())?.x ?? 0).toBeGreaterThanOrEqual(
      sbBox!.x + sbBox!.width
    );
    const settledSelBox = await selBar.boundingBox();
    expect(settledSelBox!.y + settledSelBox!.height).toBeLessThanOrEqual(1024 - 48);
  });

  test("TC-21-05: Cross-page question with diagram + A/B/C/D on top of next page stitches onto previous question", async ({ page }) => {
    test.setTimeout(60_000);

    // Build a valid 2-page PDF (595x842 pt) where:
    // Page 1 ends with Cau 9 stem only (no choices)
    // Page 2 starts with diagram labels (I1, 2 cm, M, 2 cm, I2) + A./B./C./D., followed by Cau 10
    const buildPdf = (): Buffer => {
      const p1Stream = [
        "BT",
        "/F1 12 Tf",
        "50 720 Td (Cau 9. Ba dong dien thang song song vuong goc voi mat phang hinh ve.) Tj",
        "0 -20 Td (Khoang cach tu diem M den ba dong dien mo ta nhu hinh ve. Biet I1 = I2 = 10 A.) Tj",
        "0 -20 Td (Cam ung tu tong hop tai M co do lon la) Tj",
        "ET",
      ].join("\n");

      const p2Stream = [
        "0 0 0 RG 1.2 w",
        "210 710 m 380 710 l S",
        "298 710 m 298 765 l S",
        "BT",
        "/F1 11 Tf",
        "208 732 Td (I1) Tj",
        "35 -12 Td (2 cm) Tj",
        "48 -24 Td (M) Tj",
        "35 24 Td (2 cm) Tj",
        "45 12 Td (I2) Tj",
        "ET",
        "BT",
        "/F1 12 Tf",
        "50 645 Td (A. 10^-4 T.     B. 2,24.10^-4 T.     C. 2.10^-4 T.     D. 3,36.10^-4 T.) Tj",
        "140 -50 Td (CHU DE 2. CAM UNG TU) Tj",
        "70 -24 Td (GAY RA) Tj",
        "-210 -51 Td (Cau 10. Mot khung day phang dien tich 20 cm^2 dat trong tu truong deu co B = 0,2 T.) Tj",
        "0 -24 Td (A. 0,4 mWb.     B. 0,2 mWb.     C. 0,1 mWb.     D. 0,8 mWb.) Tj",
        "ET",
      ].join("\n");

      const objs: string[] = [
        "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        "2 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n",
        "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
        "4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>\nendobj\n",
        "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        `6 0 obj\n<< /Length ${Buffer.byteLength(p1Stream, "utf8")} >>\nstream\n${p1Stream}\nendstream\nendobj\n`,
        `7 0 obj\n<< /Length ${Buffer.byteLength(p2Stream, "utf8")} >>\nstream\n${p2Stream}\nendstream\nendobj\n`,
      ];

      let pdf = "%PDF-1.4\n";
      const offsets: number[] = [0];
      for (const obj of objs) {
        offsets.push(Buffer.byteLength(pdf, "utf8"));
        pdf += obj;
      }
      const xrefOffset = Buffer.byteLength(pdf, "utf8");
      pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
      for (let i = 1; i <= objs.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
      }
      pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
      return Buffer.from(pdf, "utf8");
    };

    await page.locator('button:has-text("Cắt đề")').first().click();
    const modal = page.getByTestId("question-crop-modal");
    await expect(modal).toBeVisible();

    await modal.locator('input[type="file"]').first().setInputFiles({
      name: "cross-page-diagram-mcq.pdf",
      mimeType: "application/pdf",
      buffer: buildPdf(),
    });

    // Wait for PDF pages to render and multi-page stitch button to appear
    const multiBtn = modal.locator('button:has-text("Quét & nối vắt trang")').first();
    await expect(multiBtn).toBeVisible({ timeout: 25_000 });
    await multiBtn.click();

    // Expect exactly 2 questions (Cau 9 stitched across pages 1->2 + Cau 10), NOT 3!
    await expect(modal.getByText(/Đã quét Trang 1→2: 2 câu hỏi \(tự động ghép 1 câu vắt trang!\)/)).toBeVisible({
      timeout: 35_000,
    });
  });
});
