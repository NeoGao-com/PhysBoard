"use client";

import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  filterPhysicsFormulas,
  getPhysicsTopicCategory,
  normalizeVietnameseQuery,
  PHYSICS_CONSTANTS,
  PHYSICS_TOPIC_GROUPS,
  PHYSICS_UNIT_CONVERSIONS,
  type PhysicsTopicCategory,
} from "@/lib/content/physics-formulas";
import { KaTeXFormula } from "../elements/MathElement";
import { IconPhysics } from "../toolbar/ToolbarIcons";

export type PhysicsDrawerTab = "formulas" | "constants" | "units";

export interface PhysicsDrawerProps {
  open: boolean;
  onClose: () => void;
  onInsertFormulaLatex: (latex: string) => void;
}

const TABS: Array<{ id: PhysicsDrawerTab; label: string }> = [
  { id: "formulas", label: "Bảng Công thức" },
  { id: "constants", label: "Hằng số Vật lý" },
  { id: "units", label: "Đổi đơn vị" },
];

export const PhysicsDrawer: React.FC<PhysicsDrawerProps> = (props) => {
  if (!props.open) return null;
  return <PhysicsDrawerContent {...props} />;
};

const PhysicsDrawerContent: React.FC<PhysicsDrawerProps> = ({
  onClose,
  onInsertFormulaLatex,
}) => {
  const [tab, setTab] = useState<PhysicsDrawerTab>("formulas");
  const [topicFilter, setTopicFilter] = useState<PhysicsTopicCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [convId, setConvId] = useState(PHYSICS_UNIT_CONVERSIONS[0].id);
  const [convInput, setConvInput] = useState("72");
  const [convReverse, setConvReverse] = useState(false);

  const nq = normalizeVietnameseQuery(query);

  const filteredFormulas = useMemo(
    () => filterPhysicsFormulas(query, "all"),
    [query]
  );

  const filteredConstants = useMemo(() => {
    if (!nq) return PHYSICS_CONSTANTS;
    return PHYSICS_CONSTANTS.filter((c) =>
      normalizeVietnameseQuery(`${c.name} ${c.symbol} ${c.keywords.join(" ")}`).includes(nq)
    );
  }, [nq]);

  const activeConv =
    PHYSICS_UNIT_CONVERSIONS.find((c) => c.id === convId) ??
    PHYSICS_UNIT_CONVERSIONS[0];
  const rawNum = Number(convInput);
  const outNum = Number.isFinite(rawNum)
    ? convReverse
      ? activeConv.reverse(rawNum)
      : activeConv.convert(rawNum)
    : NaN;
  const formattedOut = Number.isFinite(outNum)
    ? Math.abs(outNum) < 1e-3 || Math.abs(outNum) >= 1e5
      ? outNum.toExponential(3)
      : Number(outNum.toFixed(4)).toString()
    : "—";

  return (
    <aside
      data-wb-drawer="physics"
      data-testid="physics-drawer"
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
          [data-wb-drawer="physics"] .wb-drawer-pills {
            flex-wrap: nowrap !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
        }
        @media (max-height: 780px) {
          [data-wb-drawer="physics"] .wb-drawer-header {
            padding: 8px 12px !important;
          }
          [data-wb-drawer="physics"] .wb-drawer-search {
            padding: 6px 12px 2px !important;
          }
          [data-wb-drawer="physics"] .wb-drawer-pills {
            padding: 5px 12px 6px !important;
          }
        }
        @media (max-width: 374px) {
          [data-wb-drawer="physics"] .wb-drawer-body {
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
            <IconPhysics size={18} />
            <span>Công cụ Vật lý &amp; Sơ đồ</span>
          </div>
          <div style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b", lineHeight: 1.35, marginTop: 2 }}>
            Bảng công thức, hằng số Vật lý &amp; Đổi đơn vị
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thư viện Vật lý"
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
          placeholder="Tìm công thức, hằng số (vd: newton, om, song...)"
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

      {/* Tabs */}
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
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            data-physics-tab={t.id}
            onClick={() => setTab(t.id)}
            style={{
              minHeight: "var(--wb-btn-h-sm, 26px)",
              padding: "4px 10px",
              borderRadius: 999,
              border: tab === t.id ? "1px solid #2563eb" : "1px solid #e2e8f0",
              background: tab === t.id ? "#dbeafe" : "#f8fafc",
              color: tab === t.id ? "#1d4ed8" : "#334155",
              fontSize: "var(--wb-font-xs, 11px)",
              fontWeight: 600,
              cursor: "pointer",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Scrollable Body */}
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
        {tab === "formulas" && (
          <>
            <div style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 700, color: "#1e3a8a" }}>
              CÔNG THỨC SGK 10–11–12 THEO CHỦ ĐỀ
            </div>
            {/* Topic Filter Pills */}
            <div className="wb-drawer-pills" style={{ display: "flex", flexWrap: "wrap", gap: "var(--wb-gap-sm, 6px)" }}>
              <button
                type="button"
                data-physics-topic="all"
                onClick={() => setTopicFilter("all")}
                style={{
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  padding: "3px 9px",
                  borderRadius: 999,
                  border: topicFilter === "all" ? "1px solid #1d4ed8" : "1px solid #cbd5e1",
                  background: topicFilter === "all" ? "#eff6ff" : "#f8fafc",
                  color: topicFilter === "all" ? "#1d4ed8" : "#475569",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                Tất cả ({filteredFormulas.length})
              </button>
              {PHYSICS_TOPIC_GROUPS.map((grp) => {
                const count = filteredFormulas.filter(
                  (f) => getPhysicsTopicCategory(f) === grp.id
                ).length;
                if (count === 0) return null;
                const active = topicFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    data-physics-topic={grp.id}
                    onClick={() => setTopicFilter(grp.id)}
                    style={{
                      minHeight: "var(--wb-btn-h-sm, 26px)",
                      padding: "3px 9px",
                      borderRadius: 999,
                      border: active ? "1px solid #1d4ed8" : "1px solid #cbd5e1",
                      background: active ? "#eff6ff" : "#f8fafc",
                      color: active ? "#1d4ed8" : "#475569",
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

            {PHYSICS_TOPIC_GROUPS.filter(
              (grp) => topicFilter === "all" || topicFilter === grp.id
            ).map((grp) => {
              const items = filteredFormulas.filter(
                (f) => getPhysicsTopicCategory(f) === grp.id
              );
              if (items.length === 0) return null;
              return (
                <div
                  key={grp.id}
                  data-physics-topic-section={grp.id}
                  style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)", marginTop: 4 }}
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
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 6, fontSize: "var(--wb-font-sm, 12.5px)", fontWeight: 700, lineHeight: 1.35, flexWrap: "wrap" }}>
                        <span>{f.name}</span>
                        <span style={{ color: "#64748b", fontSize: "var(--wb-font-xs, 11px)", fontWeight: 500 }}>{f.topic}</span>
                      </div>
                      <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", padding: "4px 0", fontSize: "var(--wb-font-md, 13.5px)" }}>
                        <KaTeXFormula latex={f.latex} />
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--wb-gap-sm, 6px)", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b", lineHeight: 1.35, flex: 1, minWidth: 0 }}>{f.note}</span>
                        <button
                          type="button"
                          data-physics-insert-formula={f.id}
                          onClick={() => {
                            onInsertFormulaLatex(f.latex);
                            onClose();
                          }}
                          style={{
                            minHeight: "var(--wb-btn-h-sm, 26px)",
                            padding: "4px 11px",
                            borderRadius: "var(--wb-radius-sm, 8px)",
                            border: "none",
                            background: "#16a34a",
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
            })}
          </>
        )}

        {tab === "constants" && (
          <>
            <div style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 700, color: "#0f766e" }}>
              BẢNG HẰNG SỐ VẬT LÝ (1 CHẠM CHÈN LATEX)
            </div>
            {filteredConstants.length === 0 ? (
              <div style={{ padding: 20, textAlign: "center", color: "#64748b", fontSize: "var(--wb-font-sm, 12.5px)" }}>
                Không tìm thấy hằng số nào khớp với “{query}”.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)" }}>
                {filteredConstants.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "var(--wb-radius-md, 12px)",
                      padding: "var(--wb-card-pad, 14px)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "var(--wb-gap-sm, 6px)",
                      boxSizing: "border-box",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                      <span style={{ fontSize: "var(--wb-font-sm, 12.5px)", fontWeight: 700, color: "#0f172a", lineHeight: 1.35 }}>
                        {c.name}
                      </span>
                      <span style={{ fontSize: "var(--wb-font-sm, 12.5px)", color: "#0f766e", fontWeight: 600 }}>
                        {c.symbol} = {c.valueText}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-physics-insert-constant={c.id}
                      onClick={() => {
                        onInsertFormulaLatex(c.latex);
                        onClose();
                      }}
                      style={{
                        minHeight: "var(--wb-btn-h-sm, 26px)",
                        padding: "4px 11px",
                        borderRadius: "var(--wb-radius-sm, 8px)",
                        border: "none",
                        background: "#0f766e",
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
                ))}
              </div>
            )}
          </>
        )}

        {tab === "units" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-md, 10px)" }}>
            <div style={{ fontSize: "var(--wb-font-sm, 12.5px)", fontWeight: 700, color: "#0f172a" }}>
              Đổi đơn vị Vật lý nhanh
            </div>
            <select
              value={convId}
              onChange={(e) => setConvId(e.target.value)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                minHeight: "var(--wb-btn-h, 32px)",
                padding: "0 10px",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "1px solid #cbd5e1",
                fontSize: "var(--wb-font-sm, 12.5px)",
              }}
            >
              {PHYSICS_UNIT_CONVERSIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}: {c.fromUnit} ↔ {c.toUnit}
                </option>
              ))}
            </select>
            <div
              data-physics-unit-formula="true"
              style={{
                padding: "var(--wb-card-pad, 14px)",
                borderRadius: "var(--wb-radius-md, 12px)",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "var(--wb-gap-sm, 6px)",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 2, overflowX: "auto", minWidth: 0, flex: 1 }}>
                <span style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 700, color: "#64748b" }}>
                  Công thức đổi:
                </span>
                <div style={{ fontSize: "var(--wb-font-md, 13.5px)", color: "#0f172a" }}>
                  <KaTeXFormula
                    latex={
                      convReverse
                        ? activeConv.reverseFormulaLatex
                        : activeConv.formulaLatex
                    }
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onInsertFormulaLatex(
                    convReverse
                      ? activeConv.reverseFormulaLatex
                      : activeConv.formulaLatex
                  );
                  onClose();
                }}
                style={{
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  padding: "4px 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                + Chèn CT
              </button>
            </div>
            <div style={{ display: "flex", gap: "var(--wb-gap-sm, 6px)", alignItems: "center" }}>
              <input
                type="number"
                value={convInput}
                onChange={(e) => setConvInput(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  boxSizing: "border-box",
                  minHeight: "var(--wb-btn-h, 32px)",
                  padding: "0 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  fontSize: "var(--wb-font-md, 13.5px)",
                }}
              />
              <span style={{ fontWeight: 700, fontSize: "var(--wb-font-sm, 12.5px)", whiteSpace: "nowrap" }}>
                {convReverse ? activeConv.toUnit : activeConv.fromUnit}
              </span>
              <button
                type="button"
                onClick={() => setConvReverse((r) => !r)}
                title="Đảo chiều đổi"
                style={{
                  minWidth: "var(--wb-btn-h, 32px)",
                  minHeight: "var(--wb-btn-h, 32px)",
                  padding: "0 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  cursor: "pointer",
                  fontSize: "var(--wb-font-md, 13.5px)",
                  flexShrink: 0,
                }}
              >
                ⇄
              </button>
            </div>
            <div
              style={{
                padding: "var(--wb-card-pad, 14px)",
                borderRadius: "var(--wb-radius-md, 12px)",
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                fontSize: "var(--wb-font-xl, 18px)",
                fontWeight: 800,
                color: "#1d4ed8",
                textAlign: "center",
                wordBreak: "break-word",
              }}
            >
              = {formattedOut} {convReverse ? activeConv.fromUnit : activeConv.toUnit}
            </div>
            <button
              type="button"
              onClick={() => {
                const u1 = convReverse ? activeConv.toUnit : activeConv.fromUnit;
                const u2 = convReverse ? activeConv.fromUnit : activeConv.toUnit;
                onInsertFormulaLatex(`${convInput}\\text{ ${u1}} = ${formattedOut}\\text{ ${u2}}`);
                onClose();
              }}
              style={{
                minHeight: "var(--wb-btn-h-lg, 38px)",
                padding: "0 14px",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "var(--wb-font-sm, 12.5px)",
                cursor: "pointer",
              }}
            >
              + Chèn kết quả lên bảng
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
