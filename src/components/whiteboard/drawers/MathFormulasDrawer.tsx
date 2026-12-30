"use client";

import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  filterMathFormulas,
  MATH_TOPIC_GROUPS,
  type MathTopicCategory,
} from "@/lib/content/math-formulas";
import { KaTeXFormula } from "../elements/MathElement";
import { IconMath } from "../toolbar/ToolbarIcons";

export interface MathFormulasDrawerProps {
  open: boolean;
  onClose: () => void;
  onInsertFormulaLatex: (latex: string) => void;
}

export const MathFormulasDrawer: React.FC<MathFormulasDrawerProps> = (props) => {
  if (!props.open) return null;
  return <MathFormulasDrawerContent {...props} />;
};

const MathFormulasDrawerContent: React.FC<MathFormulasDrawerProps> = ({
  onClose,
  onInsertFormulaLatex,
}) => {
  const [topicFilter, setTopicFilter] = useState<MathTopicCategory | "all">("all");
  const [query, setQuery] = useState("");

  const filteredAll = useMemo(() => filterMathFormulas(query, "all"), [query]);

  return (
    <aside
      data-wb-drawer="math-formulas"
      data-testid="math-formulas-drawer"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") onClose();
      }}
      style={{
        position: "fixed",
        top: "calc(56px + env(safe-area-inset-top, 0px))",
        right: 8,
        width: "min(calc(100vw - 16px), 420px)",
        maxWidth: "min(calc(100vw - 16px), 420px)",
        height: "calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))",
        maxHeight: "min(calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)), 820px)",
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
      }}
    >
      <style>{`
        @media (max-width: 640px) {
          [data-wb-drawer="math-formulas"] .wb-drawer-pills {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
        }
        @media (max-height: 780px) {
          [data-wb-drawer="math-formulas"] .wb-drawer-header {
            padding: 8px 12px !important;
          }
          [data-wb-drawer="math-formulas"] .wb-drawer-search {
            padding: 6px 12px 2px !important;
          }
          [data-wb-drawer="math-formulas"] .wb-drawer-pills {
            padding: 5px 12px 6px !important;
          }
        }
        @media (max-width: 374px) {
          [data-wb-drawer="math-formulas"] .wb-drawer-body {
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
            <IconMath size={18} />
            <span>Bảng Công thức Toán 10–11–12</span>
          </div>
          <div style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b", lineHeight: 1.35, marginTop: 2 }}>
            Đại số • Lượng giác • Giải tích • Hình học &amp; Xác suất theo từng chủ đề
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bảng công thức Toán"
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

      {/* Search */}
      <div className="wb-drawer-search" style={{ padding: "var(--wb-gap-md, 10px) var(--wb-card-pad, 14px) 4px", flexShrink: 0 }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm công thức Toán (vd: dao ham, luong giac, viet, bayes...)"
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
          data-math-topic="all"
          onClick={() => setTopicFilter("all")}
          style={{
            minHeight: "var(--wb-btn-h-sm, 26px)",
            padding: "4px 10px",
            borderRadius: 999,
            border: topicFilter === "all" ? "1px solid #2563eb" : "1px solid #e2e8f0",
            background: topicFilter === "all" ? "#dbeafe" : "#f8fafc",
            color: topicFilter === "all" ? "#1d4ed8" : "#334155",
            fontSize: "var(--wb-font-xs, 11px)",
            fontWeight: 600,
            cursor: "pointer",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          Tất cả ({filteredAll.length})
        </button>
        {MATH_TOPIC_GROUPS.map((grp) => {
          const count = filteredAll.filter((f) => f.category === grp.id).length;
          if (count === 0) return null;
          const active = topicFilter === grp.id;
          return (
            <button
              key={grp.id}
              type="button"
              data-math-topic={grp.id}
              onClick={() => setTopicFilter(grp.id)}
              style={{
                minHeight: "var(--wb-btn-h-sm, 26px)",
                padding: "4px 10px",
                borderRadius: 999,
                border: active ? "1px solid #2563eb" : "1px solid #e2e8f0",
                background: active ? "#dbeafe" : "#f8fafc",
                color: active ? "#1d4ed8" : "#334155",
                fontSize: "var(--wb-font-xs, 11px)",
                fontWeight: 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {grp.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Scrollable Body Grouped by Topic */}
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
          gap: "var(--wb-gap-md, 10px)",
        }}
      >
        {filteredAll.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: "#64748b", fontSize: "var(--wb-font-sm, 12.5px)" }}>
            Không tìm thấy công thức nào khớp với “{query}”.
          </div>
        ) : (
          MATH_TOPIC_GROUPS.filter(
            (grp) => topicFilter === "all" || topicFilter === grp.id
          ).map((grp) => {
            const items = filteredAll.filter((f) => f.category === grp.id);
            if (items.length === 0) return null;
            return (
              <div
                key={grp.id}
                data-math-topic-section={grp.id}
                style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)" }}
              >
                <div
                  style={{
                    fontSize: "var(--wb-font-xs, 11px)",
                    fontWeight: 700,
                    color: "#334155",
                    background: "#f1f5f9",
                    padding: "5px 10px",
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <span>{grp.label}</span>
                  <span style={{ color: "#64748b", fontWeight: 600 }}>{items.length}</span>
                </div>
                {items.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "var(--wb-radius-md, 12px)",
                      padding: "var(--wb-card-pad, 14px)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "var(--wb-gap-sm, 6px)",
                      boxSizing: "border-box",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--wb-font-sm, 12.5px)", fontWeight: 700, lineHeight: 1.35 }}>
                      <span>{f.name}</span>
                    </div>
                    <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", padding: "4px 0", fontSize: "var(--wb-font-md, 13.5px)" }}>
                      <KaTeXFormula latex={f.latex} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--wb-gap-sm, 6px)", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b", lineHeight: 1.35, flex: 1, minWidth: 0 }}>{f.note}</span>
                      <button
                        type="button"
                        data-math-insert-formula={f.id}
                        onClick={() => {
                          onInsertFormulaLatex(f.latex);
                          onClose();
                        }}
                        style={{
                          minHeight: "var(--wb-btn-h-sm, 26px)",
                          padding: "4px 11px",
                          borderRadius: "var(--wb-radius-sm, 8px)",
                          border: "none",
                          background: "#2563eb",
                          color: "#ffffff",
                          fontSize: "var(--wb-font-xs, 11px)",
                          fontWeight: 600,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                        }}
                      >
                        + Chèn
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
