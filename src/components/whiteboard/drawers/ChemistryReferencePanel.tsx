"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ELECTROCHEMICAL_SERIES_LATEX,
  ELEMENT_VALENCES,
  METAL_REACTIVITY_LATEX,
  METAL_REACTIVITY_SERIES,
  POLYATOMIC_VALENCES,
  PRECIPITATE_NOTES,
  QUICK_SOLUBILITY_RULES,
  SOLUBILITY_ANIONS,
  SOLUBILITY_CATIONS,
  SOLUBILITY_MATRIX,
  buildCompoundFromIons,
  type IonSpec,
  type SolubilityCode,
} from "@/lib/content/chemistry-reference";
import { normalizeVietnameseQuery } from "@/lib/content/physics-formulas";
import { KaTeXFormula } from "../elements/MathElement";

export interface ChemistryReferencePanelProps {
  onInsertFormulaLatex: (latex: string) => void;
}

const SOL_STYLE: Record<
  SolubilityCode,
  { bg: string; fg: string; border: string; label: string; badgeBg: string; badgeFg: string }
> = {
  T: {
    bg: "#f5df8c",
    fg: "#713f12",
    border: "#e2c65e",
    label: "Tan (> 1 g / 100 g H₂O)",
    badgeBg: "#fef9c3",
    badgeFg: "#854d0e",
  },
  I: {
    bg: "#f3b888",
    fg: "#7c2d12",
    border: "#e09a64",
    label: "Ít tan (0,001 – 1 g / 100 g H₂O)",
    badgeBg: "#ffedd5",
    badgeFg: "#9a3412",
  },
  K: {
    bg: "#9fcce3",
    fg: "#0c4a6e",
    border: "#7bb2cf",
    label: "Không tan (< 0,001 g / 100 g H₂O)",
    badgeBg: "#e0f2fe",
    badgeFg: "#075985",
  },
  "-": {
    bg: "#f8fafc",
    fg: "#94a3b8",
    border: "#e2e8f0",
    label: "Phân huỷ hoặc không tồn tại",
    badgeBg: "#f1f5f9",
    badgeFg: "#475569",
  },
};

export const ChemistryReferencePanel: React.FC<ChemistryReferencePanelProps> = ({
  onInsertFormulaLatex,
}) => {
  const [query, setQuery] = useState("");
  const [showExtended, setShowExtended] = useState(true);
  const [selectedCell, setSelectedCell] = useState<{
    cation: IonSpec;
    anion: IonSpec;
  }>({
    cation: SOLUBILITY_CATIONS.find((c) => c.id === "Ba2+") ?? SOLUBILITY_CATIONS[10],
    anion: SOLUBILITY_ANIONS.find((a) => a.id === "SO42-") ?? SOLUBILITY_ANIONS[7],
  });

  const secValenceRef = useRef<HTMLElement>(null);
  const secPolyRef = useRef<HTMLElement>(null);
  const secSolRef = useRef<HTMLElement>(null);
  const secSeriesRef = useRef<HTMLElement>(null);

  const qNorm = normalizeVietnameseQuery(query.trim());

  const filteredElements = useMemo(() => {
    return ELEMENT_VALENCES.filter((el) => {
      if (!showExtended && el.extended) return false;
      if (!qNorm) return true;
      const hay = normalizeVietnameseQuery(
        `${el.symbol} ${el.name} ${el.valence} ${el.keywords.join(" ")}`
      );
      return hay.includes(qNorm);
    });
  }, [qNorm, showExtended]);

  const filteredPoly = useMemo(() => {
    return POLYATOMIC_VALENCES.filter((g) => {
      if (!showExtended && g.extended) return false;
      if (!qNorm) return true;
      const hay = normalizeVietnameseQuery(
        `${g.formula} ${g.ionLabel} ${g.name} ${g.valence} ${g.note ?? ""} ${g.keywords.join(" ")}`
      );
      return hay.includes(qNorm);
    });
  }, [qNorm, showExtended]);

  const visibleCations = useMemo(
    () => SOLUBILITY_CATIONS.filter((c) => showExtended || !c.extended),
    [showExtended]
  );
  const visibleAnions = useMemo(
    () => SOLUBILITY_ANIONS.filter((a) => showExtended || !a.extended),
    [showExtended]
  );

  const selectedCompound = useMemo(
    () => buildCompoundFromIons(selectedCell.cation, selectedCell.anion),
    [selectedCell]
  );
  const selectedCode: SolubilityCode =
    SOLUBILITY_MATRIX[selectedCell.anion.id]?.[selectedCell.cation.id] ?? "-";
  const selectedStyle = SOL_STYLE[selectedCode];
  const selectedNote = PRECIPITATE_NOTES[selectedCompound.key];

  const scrollTo = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      data-testid="chemistry-reference-panel"
      style={{
        padding: "var(--wb-card-pad, 14px)",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        boxSizing: "border-box",
      }}
    >
      {/* Search + Quick Section Nav */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nguyên tố, nhóm nguyên tử (vd: sat, fe, sulfate, po4...)"
            style={{
              flex: "1 1 220px",
              minWidth: 0,
              boxSizing: "border-box",
              minHeight: "var(--wb-btn-h, 32px)",
              padding: "0 12px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "1px solid #cbd5e1",
              fontSize: "var(--wb-font-sm, 12.5px)",
              outline: "none",
            }}
          />
          <button
            type="button"
            onClick={() => setShowExtended((v) => !v)}
            style={{
              minHeight: "var(--wb-btn-h, 32px)",
              padding: "0 10px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: showExtended ? "1px solid #059669" : "1px solid #cbd5e1",
              background: showExtended ? "#ecfdf5" : "#f8fafc",
              color: showExtended ? "#047857" : "#475569",
              fontSize: "var(--wb-font-xs, 11px)",
              fontWeight: 700,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {showExtended ? "✓ Hiện mở rộng THPT" : "Chỉ bản SGK cơ bản"}
          </button>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            { label: "Hoá trị nguyên tố", ref: secValenceRef },
            { label: "Nhóm nguyên tử", ref: secPolyRef },
            { label: "Bảng tính tan (20°C)", ref: secSolRef },
            { label: "Dãy hoạt động & Mẹo nhanh", ref: secSeriesRef },
          ].map((nav) => (
            <button
              key={nav.label}
              type="button"
              onClick={() => scrollTo(nav.ref)}
              style={{
                minHeight: "var(--wb-btn-h-sm, 26px)",
                padding: "3px 10px",
                borderRadius: 999,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                color: "#334155",
                fontSize: "var(--wb-font-xs, 11px)",
                fontWeight: 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: Element Valences */}
      <section ref={secValenceRef} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div
          style={{
            fontSize: "var(--wb-font-sm, 13px)",
            fontWeight: 800,
            color: "#1e3a8a",
            textTransform: "uppercase",
            letterSpacing: 0.3,
          }}
        >
          Hoá trị thường gặp của một số nguyên tố ({filteredElements.length})
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 6,
          }}
        >
          {filteredElements.map((el) => (
            <div
              key={el.symbol}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.5fr) 44px minmax(0, 1fr) 40px 28px",
                alignItems: "center",
                gap: 6,
                padding: "6px 8px",
                borderRadius: 8,
                border: el.extended ? "1px dashed #93c5fd" : "1px solid #e2e8f0",
                background: el.extended ? "#f8fbff" : "#ffffff",
                fontSize: "var(--wb-font-xs, 11.5px)",
              }}
            >
              <div style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#0f172a", fontWeight: 500 }}>
                {el.name}
                {el.extended && (
                  <span
                    style={{
                      marginLeft: 4,
                      fontSize: 9.5,
                      fontWeight: 700,
                      color: "#1d4ed8",
                      background: "#dbeafe",
                      padding: "1px 4px",
                      borderRadius: 4,
                    }}
                  >
                    MR
                  </span>
                )}
              </div>
              <div style={{ textAlign: "center", fontWeight: 800, color: "#0f766e", background: "#f0fdfa", borderRadius: 5, padding: "2px 0" }}>
                {el.symbol}
              </div>
              <div style={{ textAlign: "center", fontWeight: 700, color: "#9a3412", background: "#fff7ed", borderRadius: 5, padding: "2px 4px" }}>
                {el.valence}
              </div>
              <div style={{ textAlign: "right", color: "#64748b", fontSize: 10.5 }} title="Nguyên tử khối (g/mol)">
                {el.atomicMass}
              </div>
              <button
                type="button"
                title={`Chèn ${el.symbol} lên bảng`}
                onClick={() =>
                  onInsertFormulaLatex(
                    `\\text{${el.symbol} (${el.name}): hoá trị ${el.valence}}\\; (M = ${el.atomicMass})`
                  )
                }
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  border: "1px solid #a7f3d0",
                  background: "#ecfdf5",
                  color: "#047857",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 0,
                  fontSize: 13,
                }}
              >
                +
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: Polyatomic Groups */}
      <section ref={secPolyRef} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div
          style={{
            fontSize: "var(--wb-font-sm, 13px)",
            fontWeight: 800,
            color: "#1e3a8a",
            textTransform: "uppercase",
            letterSpacing: 0.3,
          }}
        >
          Hoá trị của một số nhóm nguyên tử ({filteredPoly.length})
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 6,
          }}
        >
          {filteredPoly.map((g) => (
            <div
              key={g.formula}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                padding: "7px 10px",
                borderRadius: 8,
                border: g.extended ? "1px dashed #86efac" : "1px solid #e2e8f0",
                background: g.extended ? "#f7fef9" : "#ffffff",
                fontSize: "var(--wb-font-xs, 11.5px)",
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700, color: "#0f172a" }}>
                  {g.name}{" "}
                  <span style={{ color: "#0284c7", fontWeight: 800 }}>({g.ionLabel})</span>
                </div>
                {g.note && (
                  <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 1 }}>{g.note}</div>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                <span
                  style={{
                    fontWeight: 700,
                    color: "#9a3412",
                    background: "#ffedd5",
                    padding: "2px 7px",
                    borderRadius: 5,
                    minWidth: 24,
                    textAlign: "center",
                  }}
                >
                  {g.valence}
                </span>
                <span style={{ color: "#64748b", fontSize: 10.5, minWidth: 28, textAlign: "right" }} title="Khối lượng mol (g/mol)">
                  M={g.molarMass}
                </span>
                <button
                  type="button"
                  title={`Chèn nhóm ${g.ionLabel} lên bảng`}
                  onClick={() =>
                    onInsertFormulaLatex(
                      `${g.latex}\\;\\text{(${g.name}, hoá trị ${g.valence}, }M = ${g.molarMass}\\text{)}`
                    )
                  }
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    border: "1px solid #a7f3d0",
                    background: "#ecfdf5",
                    color: "#047857",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 0,
                    fontSize: 13,
                  }}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: Solubility Table at 20°C */}
      <section ref={secSolRef} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div
            style={{
              fontSize: "var(--wb-font-sm, 13px)",
              fontWeight: 800,
              color: "#1e3a8a",
              textTransform: "uppercase",
              letterSpacing: 0.3,
            }}
          >
            Bảng tính tan của một số chất trong nước (20°C)
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 11, fontWeight: 600 }}>
            {(["T", "I", "K", "-"] as SolubilityCode[]).map((code) => (
              <span key={code} style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "#334155" }}>
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    background: SOL_STYLE[code].bg,
                    border: `1px solid ${SOL_STYLE[code].border}`,
                    color: SOL_STYLE[code].fg,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 10.5,
                  }}
                >
                  {code === "-" ? "" : code}
                </span>
                <span>{code === "T" ? "Tan" : code === "I" ? "Ít tan" : code === "K" ? "Không tan" : "Phân huỷ"}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Selected Compound Inspector */}
        <div
          data-testid="solubility-inspector"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid #cbd5e1",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div
              style={{
                padding: "4px 10px",
                borderRadius: 8,
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                fontSize: 15,
                fontWeight: 700,
                color: "#0f172a",
              }}
            >
              <KaTeXFormula latex={selectedCompound.latex} />
            </div>
            <span
              style={{
                padding: "3px 9px",
                borderRadius: 999,
                background: selectedStyle.badgeBg,
                color: selectedStyle.badgeFg,
                border: `1px solid ${selectedStyle.border}`,
                fontSize: 11.5,
                fontWeight: 700,
              }}
            >
              {selectedStyle.label}
            </span>
            {selectedNote && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#334155" }}>
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    background: selectedNote.swatch,
                    border: "1px solid #94a3b8",
                    display: "inline-block",
                    flexShrink: 0,
                  }}
                />
                <span>
                  <strong>{selectedNote.color}</strong>
                  {selectedNote.note ? ` — ${selectedNote.note}` : ""}
                </span>
              </span>
            )}
          </div>
          <button
            type="button"
            data-chem-insert-compound="true"
            onClick={() => {
              const statusText =
                selectedCode === "T"
                  ? "tan"
                  : selectedCode === "I"
                    ? "ít tan"
                    : selectedCode === "K"
                      ? "không tan \\downarrow"
                      : "phân huỷ";
              onInsertFormulaLatex(
                `${selectedCompound.latex}\\;\\text{(${statusText}${selectedNote ? `, ${selectedNote.color}` : ""})}`
              );
            }}
            style={{
              minHeight: "var(--wb-btn-h-sm, 28px)",
              padding: "4px 12px",
              borderRadius: 8,
              border: "1px solid #a7f3d0",
              background: "#ecfdf5",
              color: "#047857",
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            + Chèn lên bảng
          </button>
        </div>

        {/* Interactive Matrix */}
        <div
          style={{
            overflowX: "auto",
            WebkitOverflowScrolling: "touch",
            border: "1px solid #cbd5e1",
            borderRadius: 10,
            background: "#ffffff",
          }}
        >
          <table
            style={{
              borderCollapse: "collapse",
              width: "100%",
              minWidth: 740,
              fontSize: 11,
              textAlign: "center",
            }}
          >
            <thead>
              <tr>
                <th
                  style={{
                    position: "sticky",
                    left: 0,
                    zIndex: 2,
                    background: "#e2e8f0",
                    border: "1px solid #cbd5e1",
                    padding: "5px 6px",
                    fontWeight: 800,
                    color: "#334155",
                    minWidth: 66,
                  }}
                >
                  Ion
                </th>
                {visibleCations.map((cat) => {
                  const isColSelected = selectedCell.cation.id === cat.id;
                  return (
                    <th
                      key={cat.id}
                      style={{
                        background: isColSelected ? "#dbeafe" : cat.extended ? "#f0fdf4" : "#e2e8f0",
                        border: "1px solid #cbd5e1",
                        padding: "5px 2px",
                        fontWeight: 700,
                        color: isColSelected ? "#1d4ed8" : "#1e293b",
                        minWidth: 31,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {cat.label}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visibleAnions.map((an) => {
                const isRowSelected = selectedCell.anion.id === an.id;
                return (
                  <tr key={an.id}>
                    <th
                      style={{
                        position: "sticky",
                        left: 0,
                        zIndex: 1,
                        background: isRowSelected ? "#dbeafe" : an.extended ? "#f0fdf4" : "#f1f5f9",
                        border: "1px solid #cbd5e1",
                        padding: "4px 6px",
                        fontWeight: 700,
                        color: isRowSelected ? "#1d4ed8" : "#1e293b",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {an.label}
                    </th>
                    {visibleCations.map((cat) => {
                      const code: SolubilityCode = SOLUBILITY_MATRIX[an.id]?.[cat.id] ?? "-";
                      const st = SOL_STYLE[code];
                      const isActive =
                        selectedCell.cation.id === cat.id &&
                        selectedCell.anion.id === an.id;
                      const isCross = isRowSelected || selectedCell.cation.id === cat.id;
                      return (
                        <td
                          key={cat.id}
                          style={{
                            border: isActive ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                            padding: 0,
                            background: st.bg,
                            opacity: !isActive && isCross ? 0.92 : 1,
                          }}
                        >
                          <button
                            type="button"
                            data-sol-cell={`${cat.id}_${an.id}`}
                            title={`${cat.label} + ${an.label}: ${st.label}`}
                            onClick={() => setSelectedCell({ cation: cat, anion: an })}
                            style={{
                              width: "100%",
                              height: 26,
                              border: "none",
                              background: "transparent",
                              color: st.fg,
                              fontWeight: 800,
                              fontSize: 11,
                              cursor: "pointer",
                              padding: 0,
                              outline: isActive ? "1px solid #ffffff" : "none",
                            }}
                          >
                            {code === "-" ? "" : code}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 4: Reactivity Series, Electrochemical Series & Quick Rules */}
      <section ref={secSeriesRef} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div
            style={{
              fontSize: "var(--wb-font-sm, 13px)",
              fontWeight: 800,
              color: "#1e3a8a",
              textTransform: "uppercase",
              letterSpacing: 0.3,
            }}
          >
            Dãy hoạt động hoá học, Dãy điện hoá &amp; Mẹo nhớ tính tan
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => onInsertFormulaLatex(METAL_REACTIVITY_LATEX)}
              style={{
                minHeight: "var(--wb-btn-h-sm, 26px)",
                padding: "3px 9px",
                borderRadius: 6,
                border: "1px solid #a7f3d0",
                background: "#ecfdf5",
                color: "#047857",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              + Chèn dãy hoạt động
            </button>
            <button
              type="button"
              onClick={() => onInsertFormulaLatex(ELECTROCHEMICAL_SERIES_LATEX)}
              style={{
                minHeight: "var(--wb-btn-h-sm, 26px)",
                padding: "3px 9px",
                borderRadius: 6,
                border: "1px solid #bfdbfe",
                background: "#eff6ff",
                color: "#1d4ed8",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              + Chèn dãy điện hoá
            </button>
          </div>
        </div>

        {/* Metal Reactivity Strip */}
        <div
          style={{
            display: "flex",
            gap: 4,
            flexWrap: "wrap",
            padding: 10,
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            background: "#f8fafc",
          }}
        >
          {METAL_REACTIVITY_SERIES.map((m) => (
            <div
              key={m.symbol}
              title={m.note}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                minWidth: 36,
                padding: "4px 6px",
                borderRadius: 7,
                background: m.isH ? "#fee2e2" : "#ffffff",
                border: m.isH ? "1.5px solid #dc2626" : "1px solid #cbd5e1",
              }}
            >
              <span style={{ fontWeight: 800, fontSize: 12.5, color: m.isH ? "#b91c1c" : "#0f172a" }}>
                {m.isH ? "(H)" : m.symbol}
              </span>
              <span style={{ fontSize: 10, color: "#64748b" }}>{m.mnemonic}</span>
            </div>
          ))}
        </div>

        {/* Electrochemical Series */}
        <div
          style={{
            overflowX: "auto",
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid #e2e8f0",
            background: "#ffffff",
            fontSize: 12.5,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
            Dãy điện hoá chuẩn (quy tắc α: oxi hoá mạnh + khử mạnh → oxi hoá yếu + khử yếu):
          </div>
          <KaTeXFormula latex={ELECTROCHEMICAL_SERIES_LATEX} />
        </div>

        {/* Quick Solubility Rules */}
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid #fde68a",
            background: "#fffbeb",
            fontSize: 12,
            color: "#78350f",
            display: "flex",
            flexDirection: "column",
            gap: 4,
            lineHeight: 1.45,
          }}
        >
          <div style={{ fontWeight: 800, marginBottom: 2 }}>💡 Quy tắc nhớ nhanh tính tan</div>
          {QUICK_SOLUBILITY_RULES.map((rule, i) => (
            <div key={i}>• {rule}</div>
          ))}
        </div>
      </section>
    </div>
  );
};
