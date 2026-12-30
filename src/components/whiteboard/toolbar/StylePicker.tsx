"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  COLOR_PRESETS,
  STROKE_WIDTH_PRESETS,
  STROKE_STYLE_PRESETS,
} from "@/lib/canvas/selection";
import type { StylePatch, SelectionStyleState } from "@/types/whiteboard";
export type { StylePatch, SelectionStyleState };

export interface StylePickerProps {
  current: {
    stroke: string | null;
    width: number | null;
    dash: boolean | null;
  };
  selection: SelectionStyleState;
  onPick: (patch: StylePatch, isCtrlPressed: boolean) => void;
  buttonStyle?: React.CSSProperties;
  iconOnly?: boolean;
}

export const StylePicker: React.FC<StylePickerProps> = ({
  current,
  selection,
  onPick,
  buttonStyle,
  iconOnly = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [customColors, setCustomColors] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem("physboard_custom_colors");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((c) => typeof c === "string").slice(0, 6) : [];
    } catch {
      return [];
    }
  });
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const hasSelection = selection.count > 0;
  const activeStroke = hasSelection ? selection.stroke : current.stroke;
  const activeWidth = hasSelection ? selection.width : current.width;
  const activeDash = hasSelection ? selection.dash : current.dash;
  const displayedHex =
    hexDraft ??
    (typeof activeStroke === "string" && activeStroke.startsWith("#")
      ? activeStroke
      : "#2563eb");

  const applyCustomColor = (hex: string, ctrlKey = false) => {
    const normalized = /^#[0-9a-fA-F]{6}$/.test(hex.trim())
      ? hex.trim().toLowerCase()
      : null;
    if (!normalized) return;
    setHexDraft(normalized);
    onPick({ stroke: normalized }, ctrlKey);
    if (!COLOR_PRESETS.some((p) => p.hex.toLowerCase() === normalized)) {
      setCustomColors((prev) => {
        const next = [normalized, ...prev.filter((c) => c !== normalized)].slice(0, 6);
        try {
          window.localStorage.setItem("physboard_custom_colors", JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  };

  // Click outside and Escape key listener
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !panelRef.current?.contains(target) &&
        !btnRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const toggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
      const panelW = Math.min(vw - 16, 276);
      const panelH = Math.min(vh - 76, 360);
      const opensUpward = rect.bottom + panelH > vh && rect.top > panelH;
      setPos({
        top: opensUpward
          ? Math.max(8, rect.top - panelH - 6)
          : rect.bottom + 6,
        left: Math.max(8, Math.min(rect.left, vw - panelW - 8)),
      });
      setIsOpen(true);
    }
  };

  const handlePick = (patch: StylePatch) => (e: React.MouseEvent) => {
    if ("stroke" in patch) setHexDraft(null);
    onPick(patch, e.ctrlKey || e.metaKey);
    setIsOpen(false);
  };

  const strokeDisplayColor =
    activeStroke === "mixed"
      ? "conic-gradient(#e03131 0 25%, #1971c2 0 50%, #2f9e44 0 75%, #f08c00 0)"
      : (activeStroke ??
        "linear-gradient(135deg, #fff 45%, #94a3b8 45% 55%, #fff 55%)");

  const lineWidth =
    typeof activeWidth === "number" ? Math.min(activeWidth, 6) : 2;

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      {/* Trigger Button */}
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-label="Màu và nét"
        title="Màu và nét"
        data-popover="style"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        data-testid="style-picker"
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          gap: iconOnly ? 4 : 6,
          height: "var(--wb-btn-h, 32px)",
          padding: iconOnly ? "0 6px" : "0 10px",
          borderRadius: "var(--wb-radius-sm, 8px)",
          border: "1px solid #cbd5e1",
          background: "#ffffff",
          color: "#334155",
          fontSize: "var(--wb-font-sm, 12.5px)",
          cursor: "pointer",
          userSelect: "none",
          boxSizing: "border-box",
          ...buttonStyle,
        }}
      >
        <span
          style={{
            width: iconOnly ? 10 : 14,
            height: iconOnly ? 10 : 14,
            borderRadius: "50%",
            border: "1px solid #94a3b8",
            background: strokeDisplayColor,
            flex: "0 0 auto",
          }}
        />
        <svg width={iconOnly ? 11 : 18} height="12" aria-hidden="true">
          <line
            x1="1"
            y1="6"
            x2={iconOnly ? 10 : 17}
            y2="6"
            stroke="#334155"
            strokeWidth={lineWidth}
            strokeDasharray={activeDash === true ? "4 3" : undefined}
            strokeLinecap="round"
          />
        </svg>
        {iconOnly ? (
          <span className="sr-only">Màu và nét</span>
        ) : (
          <span>Màu và nét</span>
        )}
        {hasSelection && !iconOnly && (
          <span style={{ color: "#1971c2", fontWeight: 600 }}>
            ({selection.count})
          </span>
        )}
        {hasSelection && iconOnly && (
          <span
            aria-label={`${selection.count} đang chọn`}
            style={{
              position: "absolute",
              top: -5,
              right: -5,
              minWidth: 14,
              height: 14,
              padding: "0 3px",
              borderRadius: 9999,
              background: "#1a73e8",
              color: "#ffffff",
              fontSize: 9.5,
              fontWeight: 700,
              lineHeight: "14px",
              textAlign: "center",
              pointerEvents: "none",
            }}
          >
            {selection.count}
          </span>
        )}
        <span style={{ fontSize: 10 }}>▾</span>
      </button>

      {/* Popover Portal */}
      {isOpen &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="Màu và nét"
            data-wb-style-picker="true"
            className="wb-style-picker"
            style={{
              position: "fixed",
              top: pos.top,
              left: pos.left,
              zIndex: 5000,
              width: "min(calc(100vw - 16px), 276px)",
              maxWidth: "min(calc(100vw - 16px), 276px)",
              maxHeight: "min(calc(100dvh - 76px), 520px)",
              overflowY: "auto",
              boxSizing: "border-box",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "var(--wb-radius-md, 12px)",
              boxShadow: "0 10px 28px rgba(15,23,42,0.16)",
              padding: "var(--wb-card-pad, 12px)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--wb-gap-md, 10px)",
              fontSize: "var(--wb-font-sm, 12.5px)",
              color: "#334155",
              fontFamily:
                'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            }}
          >
            {/* Popover Header */}
            <div style={{ fontWeight: 600 }}>
              {hasSelection
                ? `Đang chọn ${selection.count} đối tượng`
                : "Hình vẽ tiếp theo"}
              {(activeStroke === "mixed" || activeWidth === "mixed") && (
                <span style={{ fontWeight: 400, color: "#64748b" }}>
                  {" "}
                  · nhiều màu/nét khác nhau
                </span>
              )}
            </div>

            {/* Swatches Radiogroup */}
            <div
              role="radiogroup"
              aria-label="Màu"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
                gap: "var(--wb-gap-sm, 6px)",
              }}
            >
              {/* Auto swatch */}
              <button
                type="button"
                role="radio"
                aria-checked={activeStroke === null}
                title="Tự động — mỗi loại hình giữ màu riêng (chỉ áp cho hình vẽ sau)"
                onClick={handlePick({ stroke: null })}
                style={{
                  width: "100%",
                  aspectRatio: "1",
                  minHeight: 30,
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  cursor: "pointer",
                  background:
                    "linear-gradient(135deg, #fff 45%, #94a3b8 45% 55%, #fff 55%)",
                  outline:
                    activeStroke === null ? "2px solid #1a56db" : "none",
                  outlineOffset: 2,
                }}
              />
              {/* 10 Presets */}
              {COLOR_PRESETS.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  role="radio"
                  data-color={swatch.hex}
                  data-testid={`color-${swatch.hex}`}
                  aria-checked={activeStroke === swatch.hex}
                  aria-label={swatch.name}
                  title={swatch.name}
                  onClick={handlePick({ stroke: swatch.hex })}
                  style={{
                    width: "100%",
                    aspectRatio: "1",
                    minHeight: 30,
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    border: "1px solid rgba(0,0,0,0.15)",
                    background: swatch.hex,
                    cursor: "pointer",
                    color: "#ffffff",
                    fontSize: 14,
                    fontWeight: 700,
                    outline:
                      activeStroke === swatch.hex
                        ? "2px solid #1a56db"
                        : "none",
                    outlineOffset: 2,
                  }}
                >
                  {activeStroke === swatch.hex ? "✓" : ""}
                </button>
              ))}
              {/* Custom + Color input */}
              <label
                title="Chọn màu bất kỳ…"
                style={{
                  width: "100%",
                  aspectRatio: "1",
                  minHeight: 30,
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  position: "relative",
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#ffffff",
                  textShadow: "0 1px 2px rgba(0,0,0,0.45)",
                  background:
                    "conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)",
                }}
              >
                +
                <input
                  type="color"
                  aria-label="Màu khác"
                  value={/^#[0-9a-fA-F]{6}$/.test(displayedHex) ? displayedHex : "#2563eb"}
                  onChange={(e) => applyCustomColor(e.target.value, false)}
                  style={{
                    position: "absolute",
                    inset: 0,
                    opacity: 0,
                    cursor: "pointer",
                  }}
                />
              </label>
            </div>

            {/* Custom Hex Input + Recent Custom Colors */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <label
                  style={{
                    width: "var(--wb-btn-h-sm, 28px)",
                    height: "var(--wb-btn-h-sm, 28px)",
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    border: "1px solid #cbd5e1",
                    background: /^#[0-9a-fA-F]{6}$/.test(displayedHex) ? displayedHex : "#2563eb",
                    position: "relative",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                  title="Mở bảng chọn màu tuỳ ý"
                >
                  <input
                    type="color"
                    aria-label="Bảng màu tuỳ ý"
                    value={/^#[0-9a-fA-F]{6}$/.test(displayedHex) ? displayedHex : "#2563eb"}
                    onChange={(e) => applyCustomColor(e.target.value, false)}
                    style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }}
                  />
                </label>
                <input
                  type="text"
                  aria-label="Mã màu Hex"
                  data-testid="custom-color-hex"
                  value={displayedHex}
                  onChange={(e) => {
                    const v = e.target.value;
                    setHexDraft(v);
                    if (/^#[0-9a-fA-F]{6}$/.test(v.trim())) {
                      applyCustomColor(v, false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (/^#[0-9a-fA-F]{6}$/.test(displayedHex.trim())) {
                        applyCustomColor(displayedHex, false);
                      }
                      setIsOpen(false);
                    }
                  }}
                  placeholder="#2563eb"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: "var(--wb-btn-h-sm, 28px)",
                    padding: "0 8px",
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    border: "1px solid #cbd5e1",
                    fontSize: "var(--wb-font-xs, 11.5px)",
                    fontFamily: "monospace",
                    color: "#0f172a",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              {customColors.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5 }}>
                  <span style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b" }}>Gần đây:</span>
                  {customColors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      data-color={hex}
                      aria-label={`Màu tuỳ ý ${hex}`}
                      title={hex}
                      onClick={(e) => {
                        applyCustomColor(hex, e.ctrlKey || e.metaKey);
                        setIsOpen(false);
                      }}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 6,
                        border: "1px solid rgba(0,0,0,0.18)",
                        background: hex,
                        cursor: "pointer",
                        outline: activeStroke === hex ? "2px solid #1a56db" : "none",
                        outlineOffset: 1,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Stroke Width Radiogroup */}
            <div
              role="radiogroup"
              aria-label="Độ dày nét"
              style={{ display: "flex", gap: "var(--wb-gap-sm, 6px)" }}
            >
              {STROKE_WIDTH_PRESETS.map((w) => {
                const presetName =
                  w.px === 1
                    ? "thin"
                    : w.px === 2
                    ? "medium"
                    : w.px === 3.5
                    ? "bold"
                    : "extrabold";
                return (
                  <button
                    key={w.px}
                    type="button"
                    role="radio"
                    data-stroke-width={presetName}
                    aria-checked={activeWidth === w.px}
                    aria-label={`Nét ${w.name}`}
                    title={`Nét ${w.name}`}
                    onClick={handlePick({ width: w.px })}
                    style={{
                      flex: 1,
                      height: "var(--wb-btn-h, 32px)",
                      borderRadius: "var(--wb-radius-sm, 8px)",
                      border: "1px solid #cbd5e1",
                      background: activeWidth === w.px ? "#e8f0fe" : "#ffffff",
                      cursor: "pointer",
                      outline:
                        activeWidth === w.px ? "2px solid #1a56db" : "none",
                      outlineOffset: 2,
                      position: "relative",
                    }}
                  >
                    <span data-stroke-width={w.px} style={{ display: "none" }}>
                      {w.px}
                    </span>
                    <svg width="100%" height="12" aria-hidden="true">
                      <line
                        x1="15%"
                        y1="6"
                        x2="85%"
                        y2="6"
                        stroke="#1e293b"
                        strokeWidth={w.px}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span
                      style={{
                        position: "absolute",
                        width: 1,
                        height: 1,
                        overflow: "hidden",
                        clip: "rect(0,0,0,0)",
                      }}
                    >
                      {w.name} {w.px} {presetName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Width Slider */}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: "var(--wb-font-xs, 11px)", color: "#64748b", whiteSpace: "nowrap" }}>
                Cỡ nét:
              </span>
              <input
                type="range"
                aria-label="Thanh kéo độ dày nét"
                min={1}
                max={14}
                step={0.5}
                value={typeof activeWidth === "number" ? activeWidth : 2}
                onChange={(e) =>
                  onPick({ width: Number(e.target.value) }, e.nativeEvent instanceof KeyboardEvent ? false : false)
                }
                style={{ flex: 1, minHeight: 28, cursor: "pointer", accentColor: "#2563eb" }}
              />
              <span style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 600, minWidth: 30, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                {typeof activeWidth === "number" ? `${activeWidth}px` : "2px"}
              </span>
            </div>

            {/* Stroke Style Radiogroup */}
            <div
              role="radiogroup"
              aria-label="Kiểu nét"
              style={{ display: "flex", gap: "var(--wb-gap-sm, 6px)" }}
            >
              {STROKE_STYLE_PRESETS.map((style) => (
                <button
                  key={style.name}
                  type="button"
                  role="radio"
                  data-stroke-style={style.v ? "dashed" : "solid"}
                  aria-checked={activeDash === style.v}
                  onClick={handlePick({ dash: style.v })}
                  style={{
                    flex: 1,
                    height: "var(--wb-btn-h, 32px)",
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    border: "1px solid #cbd5e1",
                    background: activeDash === style.v ? "#e8f0fe" : "#ffffff",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    outline:
                      activeDash === style.v ? "2px solid #1a56db" : "none",
                    outlineOffset: 2,
                  }}
                >
                  <svg width="28" height="10" aria-hidden="true">
                    <line
                      x1="2"
                      y1="5"
                      x2="26"
                      y2="5"
                      stroke="#1e293b"
                      strokeWidth="2"
                      strokeDasharray={style.d}
                    />
                  </svg>
                  <span>{style.name}</span>
                  <span style={{ display: "none" }}>
                    {style.v ? "dashed" : "solid"}
                  </span>
                </button>
              ))}
            </div>

            {/* Footer helper note */}
            <div
              style={{
                color: "#64748b",
                fontSize: 11.5,
                lineHeight: 1.4,
              }}
            >
              {hasSelection
                ? "Áp cho đối tượng đang chọn và các hình vẽ sau. Giữ Ctrl (⌘) khi bấm: chỉ đổi đối tượng đang chọn."
                : "Từ giờ mọi hình vẽ mới sẽ dùng màu & nét này."}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
