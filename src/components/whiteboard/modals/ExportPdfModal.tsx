"use client";

import React, { useEffect, useState } from "react";
import * as Y from "yjs";
import { exportMultiPagePDF, saveBlobWithNotification } from "@/lib/io/export";
import { readPageBoardConfig } from "@/lib/board/board-themes";

export interface ExportPdfModalProps {
  open: boolean;
  doc: Y.Doc | null;
  currentPage: number;
  totalPages: number;
  getBoardElement?: () => SVGSVGElement | HTMLElement | null;
  onClose: () => void;
}

export const ExportPdfModal: React.FC<ExportPdfModalProps> = ({
  open,
  doc,
  currentPage,
  totalPages,
  getBoardElement,
  onClose,
}) => {
  const [fileName, setFileName] = useState("physboard-bang-ve");
  const [pageMode, setPageMode] = useState<"current" | "all" | "custom">("current");
  const [customPagesText, setCustomPagesText] = useState(`${currentPage}`);
  const [whitePaper, setWhitePaper] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setCustomPagesText(`${currentPage}`);
      setErrorMsg(null);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isExporting) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, currentPage, isExporting, onClose]);

  const currentConfig = doc ? readPageBoardConfig(doc, currentPage) : null;
  const boardFormat = currentConfig?.format ?? "infinite";

  if (!open) return null;

  const parseCustomPages = (): number[] => {
    const pagesSet = new Set<number>();
    const parts = customPagesText.split(/[,;\s]+/).filter(Boolean);
    for (const part of parts) {
      if (part.includes("-")) {
        const [startStr, endStr] = part.split("-");
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end)) {
          const from = Math.min(start, end);
          const to = Math.max(start, end);
          for (let i = from; i <= to; i++) {
            if (i >= 1 && i <= totalPages) pagesSet.add(i);
          }
        }
      } else {
        const p = parseInt(part, 10);
        if (!isNaN(p) && p >= 1 && p <= totalPages) {
          pagesSet.add(p);
        }
      }
    }
    return Array.from(pagesSet).sort((a, b) => a - b);
  };

  const getTargetPages = (): number[] => {
    if (pageMode === "current") return [currentPage];
    if (pageMode === "all") {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    return parseCustomPages();
  };

  const handleExport = async () => {
    if (!doc) return;
    const targetPages = getTargetPages();
    if (targetPages.length === 0) {
      setErrorMsg("Vui lòng chọn hoặc nhập ít nhất một trang hợp lệ.");
      return;
    }

    setErrorMsg(null);
    setIsExporting(true);

    try {
      const el = getBoardElement?.() ?? document.querySelector<SVGSVGElement>('svg[data-wb-canvas="true"]');
      const blob = await exportMultiPagePDF(el, doc, targetPages, {
        whitePaper,
        title: fileName.trim() || "physboard-bang-ve",
      });

      const finalName = (fileName.trim() || "physboard-bang-ve").replace(/\.pdf$/i, "") + ".pdf";
      await saveBlobWithNotification(blob, finalName);
      onClose();
    } catch (err) {
      console.error("Lỗi xuất PDF:", err);
      setErrorMsg("Có lỗi xảy ra trong quá trình xuất PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  const targetPagesList = getTargetPages();

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding:
          "max(12px, env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px))",
        boxSizing: "border-box",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExporting) onClose();
      }}
    >
      <style>{`
        .wb-exp-header {
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          border-bottom: 1px solid #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--wb-gap-sm, 6px);
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .wb-exp-body {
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
        .wb-exp-footer {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          background: #f8fafc;
          border-top: 1px solid #f1f5f9;
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .wb-exp-input {
          height: var(--wb-btn-h-lg, 38px);
          font-size: var(--wb-font-md, 13.5px);
        }
        @media (max-width: 639px) {
          .wb-exp-input {
            height: var(--wb-btn-h-lg, 44px);
            font-size: var(--wb-font-md, 14px);
          }
          .wb-exp-suffix {
            height: var(--wb-btn-h-lg, 44px) !important;
          }
          .wb-exp-footer > button {
            min-height: var(--wb-btn-h-lg, 44px) !important;
            height: auto !important;
            padding: 8px 14px !important;
            justify-content: center;
          }
          .wb-exp-footer > button[data-action="confirm-export-pdf"] {
            flex: 1 1 auto;
            white-space: normal !important;
            text-align: center;
          }
        }
        @media (max-width: 374px) {
          .wb-exp-header {
            padding: 10px 12px;
          }
          .wb-exp-body {
            padding: 12px;
            gap: 10px;
          }
          .wb-exp-footer {
            padding: 10px 12px;
          }
          .wb-exp-custom-wrap {
            padding-left: 16px !important;
          }
        }
        @media (max-height: 780px) {
          .wb-exp-header {
            padding: 9px 14px;
          }
          .wb-exp-body {
            padding: 12px 14px;
            gap: 10px;
          }
          .wb-exp-footer {
            padding: 8px 14px;
          }
        }
      `}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Xuất tài liệu PDF"
        style={{
          width: "100%",
          maxWidth: "min(calc(100vw - 16px), 460px)",
          maxHeight: "min(calc(100dvh - 24px), 760px)",
          boxSizing: "border-box",
          background: "#ffffff",
          borderRadius: "var(--wb-radius-lg, 16px)",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          fontFamily:
            'var(--font-sans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)',
        }}
      >
        {/* Header */}
        <div className="wb-exp-header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--wb-gap-sm, 6px)",
              minWidth: 0,
            }}
          >
            <span style={{ fontSize: "var(--wb-icon-lg, 22px)", flexShrink: 0 }}>
              📄
            </span>
            <span
              style={{
                fontWeight: 700,
                fontSize: "var(--wb-font-lg, 15.5px)",
                color: "#1e293b",
                lineHeight: 1.3,
              }}
            >
              Xuất tài liệu PDF
            </span>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            aria-label="Đóng"
            style={{
              background: "transparent",
              border: "none",
              fontSize: "var(--wb-icon-md, 18px)",
              color: "#64748b",
              cursor: isExporting ? "not-allowed" : "pointer",
              width: "var(--wb-btn-h, 32px)",
              height: "var(--wb-btn-h, 32px)",
              borderRadius: "var(--wb-radius-sm, 8px)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 1,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="wb-exp-body">
          {/* Format Indicator Badge */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--wb-gap-md, 10px)",
              padding: "var(--wb-card-pad, 14px)",
              borderRadius: "var(--wb-radius-md, 12px)",
              background:
                boardFormat === "a4_portrait" || boardFormat === "a4_landscape"
                  ? "#f0fdf4"
                  : "#f8fafc",
              border:
                boardFormat === "a4_portrait" || boardFormat === "a4_landscape"
                  ? "1px solid #bbf7d0"
                  : "1px solid #e2e8f0",
              fontSize: "var(--wb-font-sm, 12.5px)",
              lineHeight: 1.45,
              color:
                boardFormat === "a4_portrait" || boardFormat === "a4_landscape"
                  ? "#166534"
                  : "#334155",
              boxSizing: "border-box",
            }}
          >
            <span style={{ fontSize: "var(--wb-icon-lg, 22px)", flexShrink: 0 }}>
              {boardFormat === "a4_portrait"
                ? "📄"
                : boardFormat === "a4_landscape"
                  ? "📑"
                  : "🌐"}
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              <span style={{ fontWeight: 700, fontSize: "var(--wb-font-md, 13.5px)" }}>
                {boardFormat === "a4_portrait"
                  ? "Khổ A4 Dọc (210 × 297mm)"
                  : boardFormat === "a4_landscape"
                    ? "Khổ A4 Ngang (297 × 210mm)"
                    : "Khổ Vô tận"}
              </span>
              <span
                style={{
                  fontSize: "var(--wb-font-xs, 11px)",
                  color:
                    boardFormat === "a4_portrait" || boardFormat === "a4_landscape"
                      ? "#15803d"
                      : "#64748b",
                  lineHeight: 1.4,
                }}
              >
                {boardFormat === "a4_portrait"
                  ? "Xuất file chuẩn A4 Portrait, độ nét 300 DPI, vừa khít tỉ lệ trang."
                  : boardFormat === "a4_landscape"
                    ? "Xuất file chuẩn A4 Landscape, độ nét 300 DPI, vừa khít tỉ lệ trang."
                    : "Tự động căn chỉnh kích thước trang theo vùng nội dung vẽ."}
              </span>
            </div>
          </div>

          {/* File Name */}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)" }}>
            <label
              style={{
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                color: "#475569",
              }}
            >
              Tên file xuất:
            </label>
            <div style={{ display: "flex", alignItems: "stretch", width: "100%" }}>
              <input
                type="text"
                className="wb-exp-input"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="physboard-bang-ve"
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: "0 12px",
                  borderRadius:
                    "var(--wb-radius-sm, 8px) 0 0 var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  borderRight: "none",
                  outline: "none",
                  boxSizing: "border-box",
                  color: "#0f172a",
                }}
              />
              <span
                className="wb-exp-suffix"
                style={{
                  height: "var(--wb-btn-h-lg, 38px)",
                  padding: "0 12px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius:
                    "0 var(--wb-radius-sm, 8px) var(--wb-radius-sm, 8px) 0",
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  color: "#64748b",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  boxSizing: "border-box",
                  flexShrink: 0,
                }}
              >
                .pdf
              </span>
            </div>
          </div>

          {/* Page Range Selection */}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)" }}>
            <label
              style={{
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                color: "#475569",
              }}
            >
              Chọn trang xuất:
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--wb-gap-sm, 6px)",
                  minHeight: "var(--wb-btn-h, 32px)",
                  fontSize: "var(--wb-font-md, 13.5px)",
                  lineHeight: 1.4,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="pageMode"
                  checked={pageMode === "current"}
                  onChange={() => setPageMode("current")}
                  style={{
                    accentColor: "#2563eb",
                    width: 16,
                    height: 16,
                    flexShrink: 0,
                  }}
                />
                <span>Chỉ trang hiện tại (Trang {currentPage})</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--wb-gap-sm, 6px)",
                  minHeight: "var(--wb-btn-h, 32px)",
                  fontSize: "var(--wb-font-md, 13.5px)",
                  lineHeight: 1.4,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="pageMode"
                  checked={pageMode === "all"}
                  onChange={() => setPageMode("all")}
                  style={{
                    accentColor: "#2563eb",
                    width: 16,
                    height: 16,
                    flexShrink: 0,
                  }}
                />
                <span>Tất cả các trang (1 đến {totalPages})</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--wb-gap-sm, 6px)",
                  minHeight: "var(--wb-btn-h, 32px)",
                  fontSize: "var(--wb-font-md, 13.5px)",
                  lineHeight: 1.4,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="pageMode"
                  checked={pageMode === "custom"}
                  onChange={() => setPageMode("custom")}
                  style={{
                    accentColor: "#2563eb",
                    width: 16,
                    height: 16,
                    flexShrink: 0,
                  }}
                />
                <span>Tuỳ chọn trang (VD: 1, 3, 5-7):</span>
              </label>

              {pageMode === "custom" && (
                <div className="wb-exp-custom-wrap" style={{ paddingLeft: 24, marginTop: 2 }}>
                  <input
                    type="text"
                    className="wb-exp-input"
                    value={customPagesText}
                    onChange={(e) => setCustomPagesText(e.target.value)}
                    placeholder="VD: 1, 2, 4-6"
                    style={{
                      width: "100%",
                      padding: "0 12px",
                      borderRadius: "var(--wb-radius-sm, 8px)",
                      border: "1px solid #cbd5e1",
                      outline: "none",
                      boxSizing: "border-box",
                      color: "#0f172a",
                    }}
                  />
                  <div
                    style={{
                      fontSize: "var(--wb-font-xs, 11px)",
                      lineHeight: 1.45,
                      color: "#64748b",
                      marginTop: 4,
                    }}
                  >
                    Các trang hợp lệ:{" "}
                    {targetPagesList.length > 0
                      ? targetPagesList.join(", ")
                      : "Chưa có trang nào"}{" "}
                    (Tổng: {targetPagesList.length} trang)
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Paper Style Option */}
          <div
            style={{
              paddingTop: "var(--wb-gap-md, 10px)",
              borderTop: "1px solid #f1f5f9",
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--wb-gap-sm, 6px)",
                minHeight: "var(--wb-btn-h, 32px)",
                fontSize: "var(--wb-font-md, 13.5px)",
                lineHeight: 1.4,
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={whitePaper}
                onChange={(e) => setWhitePaper(e.target.checked)}
                style={{
                  accentColor: "#2563eb",
                  width: 16,
                  height: 16,
                  flexShrink: 0,
                }}
              />
              <span>Xuất nền giấy trắng (tiết kiệm mực in)</span>
            </label>
          </div>

          {errorMsg && (
            <div
              style={{
                padding: "var(--wb-gap-sm, 6px) var(--wb-gap-md, 10px)",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "var(--wb-radius-sm, 8px)",
                color: "#dc2626",
                fontSize: "var(--wb-font-sm, 12.5px)",
                lineHeight: 1.45,
              }}
            >
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="wb-exp-footer">
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            style={{
              height: "var(--wb-btn-h, 32px)",
              padding: "0 14px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#475569",
              fontSize: "var(--wb-font-sm, 12.5px)",
              fontWeight: 500,
              cursor: isExporting ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              whiteSpace: "nowrap",
            }}
          >
            Huỷ
          </button>
          <button
            type="button"
            data-action="confirm-export-pdf"
            disabled={isExporting || targetPagesList.length === 0}
            onClick={handleExport}
            style={{
              height: "var(--wb-btn-h, 32px)",
              padding: "0 18px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "none",
              background: "#2563eb",
              color: "#ffffff",
              fontSize: "var(--wb-font-sm, 12.5px)",
              fontWeight: 600,
              cursor: isExporting ? "wait" : "pointer",
              opacity: isExporting || targetPagesList.length === 0 ? 0.7 : 1,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              whiteSpace: "nowrap",
            }}
          >
            {isExporting ? (
              <>
                <span>⏳</span>
                <span>Đang xuất ({targetPagesList.length} trang)...</span>
              </>
            ) : (
              <>
                <span>⬇</span>
                <span>Xuất PDF ({targetPagesList.length} trang)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
