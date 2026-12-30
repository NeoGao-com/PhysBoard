"use client";

import React, { useEffect, useState } from "react";
import type { EquationSolution } from "@/lib/math/equation-solver";

export interface EquationSolverModalProps {
  isOpen: boolean;
  onClose: () => void;
  solution: EquationSolution | null;
  onInsertToCanvas?: (latex: string) => void;
}

export const EquationSolverModal: React.FC<EquationSolverModalProps> = ({
  isOpen,
  onClose,
  solution,
  onInsertToCanvas,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !solution) return null;

  const handleCopy = () => {
    if (solution.latexSummary) {
      navigator.clipboard?.writeText(solution.latexSummary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleInsert = () => {
    if (solution.latexSummary && onInsertToCanvas) {
      onInsertToCanvas(solution.latexSummary);
      onClose();
    }
  };

  return (
    <div
      data-export-skip="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 11000,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding:
          "max(12px, env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px))",
        boxSizing: "border-box",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        .wb-eq-header {
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--wb-gap-sm, 6px);
          background: #f8fafc;
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .wb-eq-body {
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
        .wb-eq-sol-value {
          font-family: math, serif;
          font-size: clamp(15px, 4vw, 17px);
          font-weight: 700;
          color: #2563eb;
          background: #eff6ff;
          padding: 4px 10px;
          border-radius: var(--wb-radius-sm, 8px);
          max-width: 100%;
          overflow-x: auto;
          white-space: nowrap;
          -webkit-overflow-scrolling: touch;
          box-sizing: border-box;
        }
        .wb-eq-footer {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          border-top: 1px solid #f1f5f9;
          background: #fafafa;
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .wb-eq-steps {
          padding: var(--wb-card-pad, 14px);
          border-radius: var(--wb-radius-md, 12px);
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          font-size: var(--wb-font-sm, 12.5px);
          line-height: 1.55;
          color: #475569;
          box-sizing: border-box;
          overflow-x: auto;
        }
        @media (max-width: 639px) {
          .wb-eq-steps {
            font-size: var(--wb-font-md, 14px);
          }
          .wb-eq-footer > button {
            flex: 1 1 auto;
            min-height: var(--wb-btn-h-lg, 44px) !important;
            height: auto !important;
            padding: 8px 12px !important;
            justify-content: center;
            white-space: normal !important;
            text-align: center;
          }
        }
        @media (max-width: 374px) {
          .wb-eq-header {
            padding: 10px 12px;
          }
          .wb-eq-body {
            padding: 12px;
          }
          .wb-eq-footer {
            padding: 10px 12px;
          }
        }
        @media (max-height: 780px) {
          .wb-eq-header {
            padding: 9px 14px;
          }
          .wb-eq-body {
            padding: 12px 14px;
            gap: 10px;
          }
          .wb-eq-footer {
            padding: 8px 14px;
          }
        }
      `}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={solution.title || "Kết quả giải phương trình"}
        style={{
          background: "#ffffff",
          borderRadius: "var(--wb-radius-lg, 16px)",
          boxShadow:
            "0 20px 40px -15px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.08)",
          width: "100%",
          maxWidth: "min(calc(100vw - 16px), 520px)",
          maxHeight: "min(calc(100dvh - 24px), 740px)",
          boxSizing: "border-box",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          fontFamily:
            'var(--font-sans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)',
          animation: "scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* Header */}
        <div className="wb-eq-header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--wb-gap-md, 10px)",
              minWidth: 0,
              flex: 1,
            }}
          >
            <span
              style={{
                fontSize: "var(--wb-icon-lg, 22px)",
                width: "var(--wb-btn-h-lg, 38px)",
                height: "var(--wb-btn-h-lg, 38px)",
                borderRadius: "var(--wb-radius-md, 12px)",
                background: "#e0f2fe",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              ⚡
            </span>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: "var(--wb-font-lg, 15.5px)",
                  fontWeight: 700,
                  color: "#0f172a",
                  lineHeight: 1.3,
                  overflowWrap: "anywhere",
                }}
              >
                {solution.title || "Kết quả giải phương trình"}
              </h3>
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: "var(--wb-font-xs, 11px)",
                  color: "#64748b",
                  lineHeight: 1.35,
                }}
              >
                Nghiệm chính xác &amp; xấp xỉ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            style={{
              border: "none",
              background: "transparent",
              color: "#64748b",
              cursor: "pointer",
              fontSize: "var(--wb-icon-md, 18px)",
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

        {/* Content Body */}
        <div className="wb-eq-body">
          {solution.type === "none" ? (
            <div
              style={{
                padding: "var(--wb-card-pad, 14px)",
                borderRadius: "var(--wb-radius-md, 12px)",
                background: "#fef2f2",
                border: "1px solid #fee2e2",
                color: "#991b1b",
                fontSize: "var(--wb-font-md, 13.5px)",
                lineHeight: 1.5,
                textAlign: "center",
                fontWeight: 600,
              }}
            >
              ❌ Phương trình vô nghiệm hoặc không tìm thấy nghiệm trong miền khảo sát!
            </div>
          ) : solution.type === "infinite" ? (
            <div
              style={{
                padding: "var(--wb-card-pad, 14px)",
                borderRadius: "var(--wb-radius-md, 12px)",
                background: "#f0fdf4",
                border: "1px solid #dcfce7",
                color: "#166534",
                fontSize: "var(--wb-font-md, 13.5px)",
                lineHeight: 1.5,
                textAlign: "center",
                fontWeight: 600,
              }}
            >
              ♾️ Hệ phương trình có vô số nghiệm!
            </div>
          ) : solution.type === "error" ? (
            <div
              style={{
                padding: "var(--wb-card-pad, 14px)",
                borderRadius: "var(--wb-radius-md, 12px)",
                background: "#fffbeb",
                border: "1px solid #fef3c7",
                color: "#92400e",
                fontSize: "var(--wb-font-md, 13.5px)",
                lineHeight: 1.5,
                textAlign: "center",
                fontWeight: 500,
              }}
            >
              ⚠️ Không thể phân tích công thức này dưới dạng phương trình / hệ phương trình hợp lệ. Hãy kiểm tra lại cú pháp!
            </div>
          ) : (
            <div>
              <div
                style={{
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  marginBottom: "var(--wb-gap-sm, 6px)",
                }}
              >
                Các nghiệm tìm được:
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--wb-gap-sm, 6px)",
                }}
              >
                {solution.solutions.map((sol, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "var(--wb-gap-sm, 6px)",
                      padding: "var(--wb-gap-md, 10px) var(--wb-card-pad, 14px)",
                      borderRadius: "var(--wb-radius-md, 12px)",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      boxSizing: "border-box",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "math, serif",
                        fontSize: "clamp(15px, 4vw, 17px)",
                        fontWeight: 700,
                        color: "#1e293b",
                      }}
                    >
                      {sol.variable}
                    </span>
                    <span className="wb-eq-sol-value">
                      = {sol.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {solution.steps && solution.steps.length > 0 && (
            <div className="wb-eq-steps">
              <div
                style={{
                  fontWeight: 700,
                  marginBottom: "var(--wb-gap-sm, 6px)",
                  color: "#1e293b",
                }}
              >
                Các bước:
              </div>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {solution.steps.map((st, i) => (
                  <li key={i} style={{ marginBottom: 4, overflowWrap: "anywhere" }}>
                    {st}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="wb-eq-footer">
          {solution.latexSummary && (
            <>
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  height: "var(--wb-btn-h, 32px)",
                  padding: "0 14px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#334155",
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  whiteSpace: "nowrap",
                }}
              >
                {copied ? "✓ Đã chép" : "📋 Chép LaTeX"}
              </button>
              {onInsertToCanvas && (
                <button
                  type="button"
                  onClick={handleInsert}
                  style={{
                    height: "var(--wb-btn-h, 32px)",
                    padding: "0 16px",
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    border: "none",
                    background: "#2563eb",
                    color: "#ffffff",
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    fontWeight: 600,
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(37,99,235,0.25)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    whiteSpace: "nowrap",
                  }}
                >
                  ➕ Chèn nghiệm lên bảng
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            style={{
              height: "var(--wb-btn-h, 32px)",
              padding: "0 14px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "1px solid #e2e8f0",
              background: "#ffffff",
              color: "#64748b",
              fontSize: "var(--wb-font-sm, 12.5px)",
              fontWeight: 500,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              whiteSpace: "nowrap",
            }}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
