import { test, expect } from "@playwright/test";
import {
  ELEMENT_VALENCES,
  POLYATOMIC_VALENCES,
  SOLUBILITY_ANIONS,
  SOLUBILITY_CATIONS,
  SOLUBILITY_MATRIX,
  buildCompoundFromIons,
} from "../../../src/lib/content/chemistry-reference";

test.describe("Chemistry Reference Tab: Valences, Solubility Table & Reactivity Series", () => {
  test("unit: datasets are complete and buildCompoundFromIons balances formulas accurately", () => {
    expect(ELEMENT_VALENCES.length).toBe(36);
    expect(POLYATOMIC_VALENCES.length).toBe(22);
    expect(SOLUBILITY_CATIONS.length).toBe(21);
    expect(SOLUBILITY_ANIONS.length).toBe(14);

    // Every cell in the 21 x 14 matrix must have a valid solubility code
    const validCodes = new Set(["T", "I", "K", "-"]);
    let cellCount = 0;
    for (const anion of SOLUBILITY_ANIONS) {
      for (const cation of SOLUBILITY_CATIONS) {
        const code = SOLUBILITY_MATRIX[anion.id]?.[cation.id];
        expect(validCodes.has(code), `Invalid code at ${cation.id} + ${anion.id}: ${code}`).toBe(true);
        cellCount++;
      }
    }
    expect(cellCount).toBe(294);

    const findCat = (id: string) => SOLUBILITY_CATIONS.find((c) => c.id === id)!;
    const findAn = (id: string) => SOLUBILITY_ANIONS.find((a) => a.id === id)!;

    expect(buildCompoundFromIons(findCat("Ba2+"), findAn("SO42-")).latex).toBe("\\text{Ba}\\text{SO}_4");
    expect(buildCompoundFromIons(findCat("Fe3+"), findAn("OH-")).latex).toBe("\\text{Fe}(\\text{OH})_{3}");
    expect(buildCompoundFromIons(findCat("Al3+"), findAn("SO42-")).latex).toBe("\\text{Al}_{2}(\\text{SO}_4)_{3}");
    expect(buildCompoundFromIons(findCat("NH4+"), findAn("CO32-")).latex).toBe("(\\text{NH}_4)_{2}\\text{CO}_3");
    expect(buildCompoundFromIons(findCat("Na+"), findAn("CH3COO-")).latex).toBe("\\text{CH}_3\\text{COO}\\text{Na}");
    expect(buildCompoundFromIons(findCat("H+"), findAn("OH-")).latex).toBe("\\text{H}_2\\text{O}");
  });

  test("E2E: open Chemistry Reference tab, inspect BaSO4 & Fe(OH)3, and insert onto board", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    await page.addInitScript(() => {
      window.localStorage.setItem("physboard_feature_guide_seen_v1", "1");
    });

    await page.goto(`/?room=chem-ref-${Date.now()}`);
    await page.waitForSelector('svg[data-wb-canvas="true"], svg.wb-canvas', {
      state: "attached",
      timeout: 15_000,
    });

    // Open Chemistry drawer
    await page.locator('[data-action="open-chemistry-drawer"]').first().click();
    const drawer = page.locator('[data-testid="chemistry-formulas-drawer"]');
    await expect(drawer).toBeVisible();

    // Switch to Reference tab
    await drawer.locator('[data-chem-tab="reference"]').click();
    const refPanel = drawer.locator('[data-testid="chemistry-reference-panel"]');
    await expect(refPanel).toBeVisible();

    // Verify all 4 sections render
    await expect(refPanel).toContainText("Hoá trị thường gặp của một số nguyên tố");
    await expect(refPanel).toContainText("Hoá trị của một số nhóm nguyên tử");
    await expect(refPanel).toContainText("Bảng tính tan của một số chất trong nước (20°C)");
    await expect(refPanel).toContainText("Dãy hoạt động hoá học");

    // Inspect Fe(OH)3 cell
    await refPanel.locator('[data-sol-cell="Fe3+_OH-"]').click();
    const inspector = refPanel.getByTestId("solubility-inspector");
    await expect(inspector).toContainText("Không tan");
    await expect(inspector).toContainText("nâu đỏ");

    // Inspect BaSO4 cell and insert onto board
    await refPanel.locator('[data-sol-cell="Ba2+_SO42-"]').click();
    await expect(inspector).toContainText("Không tan");
    await expect(inspector).toContainText("trắng");
    await refPanel.locator('[data-chem-insert-compound="true"]').click();

    await expect(page.locator('g[data-element-type="MathText"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
