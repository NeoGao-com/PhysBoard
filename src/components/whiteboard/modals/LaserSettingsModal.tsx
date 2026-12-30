"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { LaserConfig } from "@/lib/canvas/laser-config";

export interface LaserSettingsModalProps {
  open: boolean;
  onClose: () => void;
  config: LaserConfig;
  onChangeConfig: (newCfg: LaserConfig) => void;
}

const PRESET_COLORS = [
  { label: "Đỏ", hex: "#ef4444" },
  { label: "Vàng", hex: "#eab308" },
  { label: "Xanh lá", hex: "#10b981" },
  { label: "Xanh dương", hex: "#3b82f6" },
  { label: "Tím", hex: "#a855f7" },
];

export const LaserSettingsModal: React.FC<LaserSettingsModalProps> = ({
  open,
  onClose,
  config,
  onChangeConfig,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt con trỏ Laser"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding:
          "max(12px, env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px))",
        boxSizing: "border-box",
        zIndex: 99999,
      }}
    >
      <style>{`
        .wb-laser-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--wb-gap-sm, 6px);
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          border-bottom: 1px solid #f1f5f9;
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .wb-laser-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          padding: var(--wb-panel-pad, 18px);
          display: flex;
          flex-direction: column;
          gap: var(--wb-gap-lg, 14px);
          box-sizing: border-box;
        }
        .wb-laser-preview {
          margin-top: var(--wb-gap-sm, 6px);
          height: 60px;
          background: #0f172a;
          border-radius: var(--wb-radius-md, 12px);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .wb-laser-footer {
          display: flex;
          justify-content: flex-end;
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          border-top: 1px solid #f1f5f9;
          background: #f8fafc;
          flex-shrink: 0;
          box-sizing: border-box;
        }
        @media (max-width: 639px) {
          .wb-laser-label {
            font-size: var(--wb-font-md, 14px) !important;
          }
          .wb-laser-mode-btn {
            min-height: var(--wb-btn-h-lg, 44px) !important;
            font-size: var(--wb-font-sm, 12.5px) !important;
            overflow-wrap: anywhere;
          }
          .wb-laser-close-cta {
            width: 100%;
            height: var(--wb-btn-h-lg, 44px) !important;
            font-size: var(--wb-font-md, 14px) !important;
          }
          .wb-laser-swatch {
            width: 36px !important;
            height: 36px !important;
          }
        }
        @media (max-width: 374px) {
          .wb-laser-header {
            padding: 10px 12px;
          }
          .wb-laser-body {
            padding: 12px;
            gap: 12px;
          }
          .wb-laser-mode-btn {
            padding: 10px 6px !important;
          }
          .wb-laser-footer {
            padding: 10px 12px;
          }
        }
        @media (max-height: 780px) {
          .wb-laser-header {
            padding: 9px 14px;
          }
          .wb-laser-body {
            padding: 12px 14px;
            gap: 10px;
          }
          .wb-laser-preview {
            height: 48px;
          }
          .wb-laser-footer {
            padding: 8px 14px;
          }
        }
      `}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "min(calc(100vw - 16px), 420px)",
          maxHeight: "min(calc(100dvh - 24px), 680px)",
          boxSizing: "border-box",
          background: "#ffffff",
          borderRadius: "var(--wb-radius-lg, 16px)",
          boxShadow:
            "0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
          color: "#0f172a",
          fontFamily:
            'var(--font-sans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)',
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div className="wb-laser-header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--wb-gap-sm, 6px)",
              minWidth: 0,
            }}
          >
            <span style={{ fontSize: "var(--wb-icon-lg, 22px)", flexShrink: 0 }}>
              🔴
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: "var(--wb-font-lg, 15.5px)",
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: 1.3,
              }}
            >
              Cài đặt Bút chỉ Laser
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            style={{
              background: "transparent",
              border: "none",
              fontSize: "var(--wb-icon-md, 18px)",
              cursor: "pointer",
              color: "#64748b",
              width: "var(--wb-btn-h, 32px)",
              height: "var(--wb-btn-h, 32px)",
              borderRadius: "var(--wb-radius-sm, 8px)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="wb-laser-body">
          {/* Chế độ hiển thị: Dấu chấm hay Vệt sáng */}
          <div>
            <label
              className="wb-laser-label"
              style={{
                display: "block",
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                color: "#334155",
                marginBottom: "var(--wb-gap-sm, 6px)",
              }}
            >
              Chế độ hoạt động
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "var(--wb-gap-sm, 6px)",
              }}
            >
              <button
                type="button"
                className="wb-laser-mode-btn"
                onClick={() => onChangeConfig({ ...config, mode: "dot" })}
                style={{
                  padding: "var(--wb-card-pad, 14px) 10px",
                  minHeight: "var(--wb-btn-h-lg, 38px)",
                  borderRadius: "var(--wb-radius-md, 12px)",
                  border:
                    config.mode === "dot"
                      ? "2px solid #ef4444"
                      : "1px solid #cbd5e1",
                  background: config.mode === "dot" ? "#fef2f2" : "#f8fafc",
                  color: config.mode === "dot" ? "#b91c1c" : "#475569",
                  fontWeight: 600,
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  lineHeight: 1.35,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  textAlign: "center",
                }}
              >
                <span style={{ fontSize: "var(--wb-icon-md, 18px)", lineHeight: 1 }}>
                  •
                </span>
                <span>1 Dấu chấm (Spot)</span>
              </button>
              <button
                type="button"
                className="wb-laser-mode-btn"
                onClick={() => onChangeConfig({ ...config, mode: "trail" })}
                style={{
                  padding: "var(--wb-card-pad, 14px) 10px",
                  minHeight: "var(--wb-btn-h-lg, 38px)",
                  borderRadius: "var(--wb-radius-md, 12px)",
                  border:
                    config.mode === "trail"
                      ? "2px solid #ef4444"
                      : "1px solid #cbd5e1",
                  background: config.mode === "trail" ? "#fef2f2" : "#f8fafc",
                  color: config.mode === "trail" ? "#b91c1c" : "#475569",
                  fontWeight: 600,
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  lineHeight: 1.35,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  textAlign: "center",
                }}
              >
                <span style={{ fontSize: "var(--wb-icon-md, 18px)", lineHeight: 1 }}>
                  〰️
                </span>
                <span>Vệt sáng tự mờ (Trail)</span>
              </button>
            </div>
          </div>

          {/* Thanh trượt kích thước */}
          {config.mode === "dot" ? (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "var(--wb-gap-sm, 6px)",
                }}
              >
                <label
                  className="wb-laser-label"
                  style={{
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    fontWeight: 600,
                    color: "#334155",
                  }}
                >
                  Kích thước dấu chấm:
                </label>
                <span
                  style={{
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    fontWeight: 700,
                    color: "#ef4444",
                  }}
                >
                  {config.dotSize}px
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={42}
                step={2}
                value={config.dotSize}
                onChange={(e) =>
                  onChangeConfig({ ...config, dotSize: Number(e.target.value) })
                }
                style={{
                  width: "100%",
                  height: 28,
                  accentColor: config.color,
                  cursor: "pointer",
                  boxSizing: "border-box",
                }}
              />
              {/* Live preview */}
              <div className="wb-laser-preview">
                <div
                  style={{
                    width: config.dotSize,
                    height: config.dotSize,
                    borderRadius: "50%",
                    background: config.color,
                    boxShadow: `0 0 8px ${config.color}, 0 0 16px ${config.color}`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "var(--wb-gap-sm, 6px)",
                }}
              >
                <label
                  className="wb-laser-label"
                  style={{
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    fontWeight: 600,
                    color: "#334155",
                  }}
                >
                  Độ dày nét laser:
                </label>
                <span
                  style={{
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    fontWeight: 700,
                    color: "#ef4444",
                  }}
                >
                  {config.trailWidth}px
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={16}
                step={1}
                value={config.trailWidth}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    trailWidth: Number(e.target.value),
                  })
                }
                style={{
                  width: "100%",
                  height: 28,
                  accentColor: config.color,
                  cursor: "pointer",
                  boxSizing: "border-box",
                }}
              />
              {/* Live preview */}
              <div className="wb-laser-preview">
                <div
                  style={{
                    width: "min(140px, 60%)",
                    height: config.trailWidth,
                    borderRadius: config.trailWidth / 2,
                    background: config.color,
                    boxShadow: `0 0 8px ${config.color}, 0 0 16px ${config.color}`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Màu sắc Laser */}
          <div>
            <label
              className="wb-laser-label"
              style={{
                display: "block",
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                color: "#334155",
                marginBottom: "var(--wb-gap-sm, 6px)",
              }}
            >
              Màu sắc Laser
            </label>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "var(--wb-gap-md, 10px)",
                alignItems: "center",
              }}
            >
              {PRESET_COLORS.map((c) => {
                const active = config.color === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    className="wb-laser-swatch"
                    title={c.label}
                    aria-label={c.label}
                    onClick={() => onChangeConfig({ ...config, color: c.hex })}
                    style={{
                      width: "var(--wb-btn-h, 32px)",
                      height: "var(--wb-btn-h, 32px)",
                      borderRadius: "50%",
                      background: c.hex,
                      border: active
                        ? "3px solid #0f172a"
                        : "2px solid transparent",
                      cursor: "pointer",
                      boxShadow: active ? `0 0 8px ${c.hex}` : "none",
                      transition: "transform 0.12s ease, box-shadow 0.12s ease",
                      flexShrink: 0,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="wb-laser-footer">
          <button
            type="button"
            className="wb-laser-close-cta"
            onClick={onClose}
            style={{
              height: "var(--wb-btn-h, 32px)",
              padding: "0 18px",
              background: "#ef4444",
              color: "#ffffff",
              border: "none",
              borderRadius: "var(--wb-radius-sm, 8px)",
              fontSize: "var(--wb-font-sm, 12.5px)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
