"use client";

import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  CHEMISTRY_TOPIC_GROUPS,
  filterChemistryFormulas,
  type ChemistryTopicCategory,
} from "@/lib/content/chemistry-formulas";
import { KaTeXFormula } from "../elements/MathElement";
import { IconChemistry, IconFormula, IconPhysics } from "../toolbar/ToolbarIcons";
import { IconGrid } from "../toolbar/CommandIcons";
import { PeriodicTablePanel } from "./PeriodicTablePanel";
import { ChemistryReferencePanel } from "./ChemistryReferencePanel";

export interface ChemistryFormulasDrawerProps {
  open: boolean;
  onClose: () => void;
  onInsertFormulaLatex: (latex: string) => void;
}

export const ChemistryFormulasDrawer: React.FC<ChemistryFormulasDrawerProps> = (props) => {
  if (!props.open) return null;
  return <ChemistryFormulasDrawerContent {...props} />;
};

const ChemistryFormulasDrawerContent: React.FC<ChemistryFormulasDrawerProps> = ({
  onClose,
  onInsertFormulaLatex,
}) => {
  const [tab, setTab] = useState<"formulas" | "reference" | "periodic">("formulas");
  const [topicFilter, setTopicFilter] = useState<ChemistryTopicCategory | "all">("all");
  const [query, setQuery] = useState("");

  const filteredAll = useMemo(() => filterChemistryFormulas(query, "all"), [query]);

  return (
    <aside
      data-wb-drawer="chemistry-formulas"
      data-testid="chemistry-formulas-drawer"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
      }}
      style={{
        position: "fixed",
        top: "calc(56px + env(safe-area-inset-top, 0px))",
        right: 8,
        width:
          tab === "periodic" || tab === "reference"
            ? "min(calc(100vw - 16px), 920px)"
            : "min(calc(100vw - 16px), 420px)",
        maxWidth:
          tab === "periodic" || tab === "reference"
            ? "min(calc(100vw - 16px), 920px)"
            : "min(calc(100vw - 16px), 420px)",
        height: "calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))",
        maxHeight: "min(calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)), 860px)",
        boxSizing: "border-box",
        background: "#ffffff",
        border: "1px solid #cbd5e1",
        borderRadius: "var(--wb-radius-lg, 16px)",
        boxShadow: "0 16px 40px rgba(15, 23, 42, 0.18)",
        zIndex: 90,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        fontFamily: "system-ui, -apple-system, sans-serif",
        transition: "width 0.18s ease, max-width 0.18s ease",
      }}
    >
      <style>{`
        @media (max-width: 640px) {
          [data-wb-drawer="chemistry-formulas"] .wb-drawer-pills {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
        }
        @media (max-height: 780px) {
          [data-wb-drawer="chemistry-formulas"] .wb-drawer-header {
            padding: 8px 12px !important;
          }
          [data-wb-drawer="chemistry-formulas"] .wb-drawer-search {
            padding: 6px 12px 2px !important;
          }
          [data-wb-drawer="chemistry-formulas"] .wb-drawer-pills {
            padding: 5px 12px 6px !important;
          }
        }
        @media (max-width: 374px) {
          [data-wb-drawer="chemistry-formulas"] .wb-drawer-body {
            padding: 8px !important;
          }
        }
      `}</style>
      {/* Header */}
      <div
        className="wb-drawer-header"
        style={{
          padding: "var(--wb-card-pad, 14px)",
          borderBottom: "1px solid #e2e8f0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--wb-gap-sm, 6px)",
          flexShrink: 0,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "var(--wb-font-lg, 15.5px)", fontWeight: 700, color: "#0f172a", lineHeight: 1.3, display: "flex", alignItems: "center", gap: 7 }}>
            <IconChemistry size={18} />
            <span>Hoá học 10–11–12 &amp; Bảng Tuần Hoàn</span>
          </div>
          <div style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b", lineHeight: 1.35, marginTop: 2 }}>
            Công thức, Bảng hoá trị – tính tan &amp; Bảng tuần hoàn 118 nguyên tố
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bảng công thức Hoá học"
          style={{
            border: "none",
            background: "#f1f5f9",
            color: "#334155",
            borderRadius: "var(--wb-radius-sm, 8px)",
            minWidth: "var(--wb-btn-h, 32px)",
            minHeight: "var(--wb-btn-h, 32px)",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: "var(--wb-font-md, 13.5px)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <X size={15} strokeWidth={2.2} />
        </button>
      </div>

      {/* Mode Tabs */}
      <div
        style={{
          display: "flex",
          gap: "var(--wb-gap-sm, 6px)",
          padding: "var(--wb-gap-sm, 6px) var(--wb-card-pad, 14px)",
          borderBottom: "1px solid #e2e8f0",
          background: "#f8fafc",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          data-chem-tab="formulas"
          onClick={() => setTab("formulas")}
          style={{
            flex: 1,
            minHeight: "var(--wb-btn-h, 32px)",
            padding: "4px 10px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: tab === "formulas" ? "1px solid #059669" : "1px solid #e2e8f0",
            background: tab === "formulas" ? "#ecfdf5" : "#ffffff",
            color: tab === "formulas" ? "#047857" : "#475569",
            fontSize: "var(--wb-font-sm, 12.5px)",
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            cursor: "pointer",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          <IconFormula size={14} />
          <span>Công thức</span>
        </button>
        <button
          type="button"
          data-chem-tab="reference"
          onClick={() => setTab("reference")}
          style={{
            flex: 1,
            minHeight: "var(--wb-btn-h, 32px)",
            padding: "4px 8px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: tab === "reference" ? "1px solid #059669" : "1px solid #e2e8f0",
            background: tab === "reference" ? "#ecfdf5" : "#ffffff",
            color: tab === "reference" ? "#047857" : "#475569",
            fontSize: "var(--wb-font-sm, 12px)",
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            cursor: "pointer",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          <IconGrid size={14} />
          <span>Hoá trị &amp; Tính tan</span>
        </button>
        <button
          type="button"
          data-chem-tab="periodic"
          onClick={() => setTab("periodic")}
          style={{
            flex: 1,
            minHeight: "var(--wb-btn-h, 32px)",
            padding: "4px 8px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: tab === "periodic" ? "1px solid #059669" : "1px solid #e2e8f0",
            background: tab === "periodic" ? "#ecfdf5" : "#ffffff",
            color: tab === "periodic" ? "#047857" : "#475569",
            fontSize: "var(--wb-font-sm, 12px)",
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            cursor: "pointer",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          <IconPhysics size={14} />
          <span>Tuần hoàn (118)</span>
        </button>
      </div>

      {tab === "reference" ? (
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", WebkitOverflowScrolling: "touch" }}>
          <ChemistryReferencePanel
            onInsertFormulaLatex={(latex) => {
              onInsertFormulaLatex(latex);
              onClose();
            }}
          />
        </div>
      ) : tab === "periodic" ? (
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "hidden", WebkitOverflowScrolling: "touch" }}>
          <PeriodicTablePanel
            onInsertFormulaLatex={(latex) => {
              onInsertFormulaLatex(latex);
              onClose();
            }}
          />
        </div>
      ) : (
        <>

      {/* Search */}
      <div className="wb-drawer-search" style={{ padding: "var(--wb-gap-md, 10px) var(--wb-card-pad, 14px) 4px", flexShrink: 0 }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm công thức Hoá (vd: mol, nong do, ph, enthalpy, faraday...)"
          style={{
            width: "100%",
            boxSizing: "border-box",
            minHeight: "var(--wb-btn-h, 32px)",
            padding: "0 12px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: "1px solid #cbd5e1",
            fontSize: "var(--wb-font-sm, 12.5px)",
            outline: "none",
          }}
        />
      </div>

      {/* Topic Filter Pills */}
      <div
        className="wb-drawer-pills"
        style={{
          display: "flex",
          gap: "var(--wb-gap-sm, 6px)",
          padding: "var(--wb-gap-sm, 6px) var(--wb-card-pad, 14px) var(--wb-gap-md, 10px)",
          borderBottom: "1px solid #e2e8f0",
          flexWrap: "wrap",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => setTopicFilter("all")}
          style={{
            minHeight: "var(--wb-btn-h-sm, 26px)",
            padding: "4px 10px",
            borderRadius: 999,
            border: topicFilter === "all" ? "1px solid #059669" : "1px solid #e2e8f0",
            background: topicFilter === "all" ? "#ecfdf5" : "#ffffff",
            color: topicFilter === "all" ? "#047857" : "#475569",
            fontSize: "var(--wb-font-xs, 11px)",
            fontWeight: topicFilter === "all" ? 700 : 500,
            cursor: "pointer",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          Tất cả ({filteredAll.length})
        </button>
        {CHEMISTRY_TOPIC_GROUPS.map((g) => {
          const count = filteredAll.filter((f) => f.category === g.id).length;
          if (query.trim() && count === 0) return null;
          const active = topicFilter === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setTopicFilter(g.id)}
              style={{
                minHeight: "var(--wb-btn-h-sm, 26px)",
                padding: "4px 10px",
                borderRadius: 999,
                border: active ? "1px solid #059669" : "1px solid #e2e8f0",
                background: active ? "#ecfdf5" : "#ffffff",
                color: active ? "#047857" : "#475569",
                fontSize: "var(--wb-font-xs, 11px)",
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {g.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Formula List grouped by topic */}
      <div
        className="wb-drawer-body"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
          padding: "var(--wb-card-pad, 14px)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--wb-gap-lg, 14px)",
        }}
      >
        {CHEMISTRY_TOPIC_GROUPS.filter(
          (g) => topicFilter === "all" || topicFilter === g.id
        ).map((group) => {
          const items = filteredAll.filter((f) => f.category === group.id);
          if (items.length === 0) return null;
          return (
            <section
              key={group.id}
              style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)" }}
            >
              <div
                style={{
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  color: "#047857",
                  textTransform: "uppercase",
                  letterSpacing: 0.4,
                  padding: "2px 4px",
                  borderBottom: "1px dashed #a7f3d0",
                }}
              >
                {group.label} ({items.length})
              </div>
              {items.map((f) => (
                <div
                  key={f.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "var(--wb-radius-md, 12px)",
                    padding: "var(--wb-card-pad, 14px)",
                    background: "#ffffff",
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--wb-gap-sm, 6px)",
                    boxSizing: "border-box",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "var(--wb-gap-sm, 6px)",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ fontSize: "var(--wb-font-sm, 12.5px)", fontWeight: 700, color: "#0f172a", lineHeight: 1.35, flex: 1, minWidth: 0 }}>
                      {f.name}
                    </div>
                    <button
                      type="button"
                      data-chem-insert-formula={f.id}
                      onClick={() => {
                        onInsertFormulaLatex(f.latex);
                        onClose();
                      }}
                      style={{
                        flexShrink: 0,
                        minHeight: "var(--wb-btn-h-sm, 26px)",
                        padding: "4px 10px",
                        borderRadius: "var(--wb-radius-sm, 8px)",
                        border: "1px solid #a7f3d0",
                        background: "#ecfdf5",
                        color: "#047857",
                        fontSize: "var(--wb-font-xs, 11px)",
                        fontWeight: 700,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      + Chèn bảng
                    </button>
                  </div>
                  <div
                    style={{
                      overflowX: "auto",
                      WebkitOverflowScrolling: "touch",
                      padding: "6px 8px",
                      background: "#f8fafc",
                      borderRadius: "var(--wb-radius-sm, 8px)",
                      fontSize: "var(--wb-font-md, 13.5px)",
                      color: "#0f172a",
                    }}
                  >
                    <KaTeXFormula latex={f.latex} />
                  </div>
                  {f.note && (
                    <div style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b", lineHeight: 1.35 }}>
                      {f.note}
                    </div>
                  )}
                </div>
              ))}
            </section>
          );
        })}

        {filteredAll.length === 0 && (
          <div style={{ textAlign: "center", padding: 24, color: "#64748b", fontSize: "var(--wb-font-sm, 12.5px)" }}>
            Không tìm thấy công thức Hoá học phù hợp với &ldquo;{query}&rdquo;.
          </div>
        )}
      </div>
        </>
      )}
    </aside>
  );
};
