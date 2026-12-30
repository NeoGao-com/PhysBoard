"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { downloadBlob } from "@/lib/io/export";
import { MANUAL_BOOK_CHAPTERS } from "@/lib/content/manual-catalog";
import { openPdfDocument, type LazyPdfHandle } from "@/lib/io/pdf-import";

export const PDF_MANUAL_RELATIVE_URL = "./docs/PhysBoard-Cam-Nang-Toan-Tap.pdf";
export const PDF_MANUAL_DOWNLOAD_NAME = "PhysBoard-Cam-Nang-Toan-Tap.pdf";

export interface PdfManualViewerModalProps {
  open: boolean;
  onClose: () => void;
}

export const PdfManualViewerModal: React.FC<PdfManualViewerModalProps> = ({
  open,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [zoomPct, setZoomPct] = useState(100);
  const [pageSrc, setPageSrc] = useState<string | null>(null);
  const [renderingPage, setRenderingPage] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);

  const pdfHandleRef = useRef<LazyPdfHandle | null>(null);
  const pdfBlobRef = useRef<Blob | null>(null);
  const cacheRef = useRef<Map<number, string>>(new Map());

  const loadManualPdf = useCallback(async () => {
    setLoading(true);
    setError(null);
    cacheRef.current.clear();
    if (pdfHandleRef.current) {
      await pdfHandleRef.current.destroy().catch(() => {});
      pdfHandleRef.current = null;
    }

    try {
      const resp = await fetch(PDF_MANUAL_RELATIVE_URL);
      if (!resp.ok) {
        throw new Error(`Không tìm thấy file PDF (${resp.status}).`);
      }
      const blob = await resp.blob();
      pdfBlobRef.current = blob;
      const file = new File([blob], PDF_MANUAL_DOWNLOAD_NAME, {
        type: "application/pdf",
      });
      const handle = await openPdfDocument(file);
      pdfHandleRef.current = handle;
      setTotalPages(handle.totalPages);
      setCurrentPage(1);
      setPageInput("1");
    } catch (err) {
      console.error("Failed to open PDF manual:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Không thể tải Cẩm nang PDF. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const pageCache = cacheRef.current;
    void loadManualPdf();
    return () => {
      if (pdfHandleRef.current) {
        void pdfHandleRef.current.destroy().catch(() => {});
        pdfHandleRef.current = null;
      }
      pageCache.clear();
    };
  }, [open, loadManualPdf]);

  useEffect(() => {
    if (!open || !pdfHandleRef.current || totalPages === 0) return;
    const clamped = Math.max(1, Math.min(totalPages, currentPage));
    const cached = cacheRef.current.get(clamped);
    if (cached) {
      setPageSrc(cached);
      return;
    }

    let cancelled = false;
    setRenderingPage(true);
    void pdfHandleRef.current
      .renderPage(clamped, { targetMaxSidePx: 1850 })
      .then((rendered) => {
        if (cancelled) return;
        cacheRef.current.set(clamped, rendered.src);
        setPageSrc(rendered.src);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Error rendering manual PDF page:", err);
        }
      })
      .finally(() => {
        if (!cancelled) setRenderingPage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, currentPage, totalPages]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (tocOpen) {
          setTocOpen(false);
        } else {
          onClose();
        }
      } else if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.stopPropagation();
        setCurrentPage((p) => {
          const next = Math.min(Math.max(1, totalPages), p + 1);
          setPageInput(String(next));
          return next;
        });
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.stopPropagation();
        setCurrentPage((p) => {
          const next = Math.max(1, p - 1);
          setPageInput(String(next));
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, totalPages, onClose, tocOpen]);

  const jumpToPage = useCallback(
    (p: number) => {
      if (totalPages <= 0) return;
      const clamped = Math.max(1, Math.min(totalPages, Math.floor(p)));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      setTocOpen(false);
    },
    [totalPages]
  );

  const handleDownloadPdf = useCallback(async () => {
    try {
      let blob = pdfBlobRef.current;
      if (!blob) {
        const resp = await fetch(PDF_MANUAL_RELATIVE_URL);
        if (!resp.ok) return;
        blob = await resp.blob();
        pdfBlobRef.current = blob;
      }
      downloadBlob(blob, PDF_MANUAL_DOWNLOAD_NAME);
    } catch (err) {
      console.error("Download PDF manual failed:", err);
    }
  }, []);

  const chapterEstimatePages = useMemo(() => {
    if (totalPages <= 2) return MANUAL_BOOK_CHAPTERS.map((c) => ({ ...c, page: 1 }));
    // Cover (1), TOC (2), then 14 chapters distributed cleanly until user jumps
    const bodyPages = Math.max(14, totalPages - 3);
    return MANUAL_BOOK_CHAPTERS.map((c, idx) => ({
      ...c,
      page: Math.min(
        totalPages,
        3 + Math.floor((idx * bodyPages) / MANUAL_BOOK_CHAPTERS.length)
      ),
    }));
  }, [totalPages]);

  const activeChapterId = useMemo(() => {
    if (currentPage <= 2) return "__cover__";
    let matched = chapterEstimatePages[0]?.id ?? "__cover__";
    for (const ch of chapterEstimatePages) {
      if (currentPage >= ch.page) matched = ch.id;
    }
    return matched;
  }, [chapterEstimatePages, currentPage]);

  if (!open) return null;

  const renderTocItems = () => (
    <>
      <button
        type="button"
        onClick={() => jumpToPage(1)}
        style={{
          textAlign: "left",
          padding: "8px 10px",
          borderRadius: "var(--wb-radius-sm, 8px)",
          border: "none",
          background: activeChapterId === "__cover__" ? "#eff6ff" : "transparent",
          color: activeChapterId === "__cover__" ? "#1d4ed8" : "#334155",
          fontWeight: 700,
          fontSize: "var(--wb-font-sm, 12.5px)",
          lineHeight: 1.35,
          cursor: "pointer",
        }}
      >
        📕 Trang Bìa &amp; Mục lục (1–2)
      </button>
      {chapterEstimatePages.map((ch) => {
        const isActive = activeChapterId === ch.id;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => jumpToPage(ch.page)}
            style={{
              textAlign: "left",
              padding: "7px 10px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "none",
              background: isActive ? "#eff6ff" : "transparent",
              color: isActive ? "#1d4ed8" : "#334155",
              fontWeight: isActive ? 700 : 600,
              fontSize: "var(--wb-font-xs, 11px)",
              lineHeight: 1.4,
              cursor: "pointer",
            }}
          >
            {ch.icon} {ch.title}
          </button>
        );
      })}
    </>
  );

  return (
    <div
      data-testid="pdf-manual-viewer-modal"
      data-export-skip="true"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9996,
        background: "rgba(15, 23, 42, 0.72)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding:
          "max(12px, env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px))",
        boxSizing: "border-box",
        fontFamily:
          'var(--font-sans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)',
      }}
    >
      <style>{`
        .wb-pdf-header {
          padding: var(--wb-gap-md, 10px) var(--wb-card-pad, 14px);
          background: #ffffff;
          border-bottom: 1px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px) var(--wb-gap-md, 10px);
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .wb-pdf-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--wb-gap-sm, 6px);
          min-width: 0;
          flex: 1 1 280px;
        }
        .wb-pdf-controls {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
        }
        .wb-pdf-toc-toggle {
          display: none;
        }
        .wb-pdf-close-mobile {
          display: none;
        }
        .wb-pdf-close-desktop {
          display: inline-flex;
        }
        .wb-pdf-sidebar {
          width: 260px;
          flex-shrink: 0;
          background: #ffffff;
          border-right: 1px solid #e2e8f0;
          overflow-y: auto;
          padding: var(--wb-gap-md, 10px);
          display: flex;
          flex-direction: column;
          gap: 3px;
          box-sizing: border-box;
        }
        .wb-pdf-mobile-toc-backdrop {
          display: none;
        }
        @media (max-width: 1024px) {
          .wb-pdf-sidebar {
            width: 228px;
          }
        }
        @media (max-width: 767px) {
          .wb-pdf-subtitle {
            display: none;
          }
          .wb-pdf-title-row {
            flex: 1 1 100%;
          }
          .wb-pdf-controls {
            width: 100%;
            justify-content: space-between;
            gap: 4px;
          }
          .wb-pdf-toc-toggle {
            display: inline-flex;
          }
          .wb-pdf-close-mobile {
            display: inline-flex;
          }
          .wb-pdf-close-desktop {
            display: none;
          }
          .wb-pdf-sidebar {
            display: none;
          }
          .wb-pdf-mobile-toc-backdrop {
            display: flex;
            position: absolute;
            inset: 0;
            z-index: 20;
            background: rgba(15, 23, 42, 0.4);
          }
          .wb-pdf-nav-label {
            display: none;
          }
          .wb-pdf-status-text {
            font-size: var(--wb-font-md, 14px) !important;
          }
          .wb-pdf-retry-btn {
            min-height: var(--wb-btn-h-lg, 44px) !important;
            padding: 0 18px !important;
            font-size: var(--wb-font-md, 14px) !important;
          }
        }
        @media (max-width: 374px) {
          .wb-pdf-header {
            padding: 8px 8px;
          }
          .wb-pdf-ctrl-btn {
            padding: 0 7px !important;
            min-width: 28px !important;
          }
          .wb-pdf-page-input {
            width: 36px !important;
            padding: 0 3px !important;
          }
          .wb-pdf-zoom-pct {
            min-width: 34px !important;
          }
        }
        @media (max-height: 780px) {
          .wb-pdf-header {
            padding: 6px 12px;
          }
          .wb-pdf-subtitle {
            display: none;
          }
        }
      `}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sách PDF Cẩm nang Toàn tập PhysBoard"
        style={{
          width: "100%",
          maxWidth: "min(calc(100vw - 16px), 1240px)",
          height: "min(calc(100dvh - 24px), 880px)",
          maxHeight: "min(calc(100dvh - 24px), 880px)",
          boxSizing: "border-box",
          background: "#f8fafc",
          borderRadius: "var(--wb-radius-lg, 16px)",
          boxShadow: "0 24px 64px rgba(15, 23, 42, 0.42)",
          border: "1px solid #cbd5e1",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Top Toolbar */}
        <div className="wb-pdf-header">
          <div className="wb-pdf-title-row">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--wb-gap-sm, 6px)",
                minWidth: 0,
                flex: 1,
              }}
            >
              <span style={{ fontSize: "var(--wb-icon-lg, 22px)", flexShrink: 0 }}>
                📄
              </span>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: "var(--wb-font-lg, 15.5px)",
                    fontWeight: 800,
                    color: "#0f172a",
                    lineHeight: 1.25,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  Cẩm nang Toàn tập PhysBoard
                </div>
                <div
                  className="wb-pdf-subtitle"
                  style={{
                    fontSize: "var(--wb-font-xs, 11px)",
                    color: "#64748b",
                    lineHeight: 1.35,
                  }}
                >
                  Đọc Offline trực tiếp trên Windows &amp; Android • 14 Chương + Hình minh hoạ ①②③
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                className="wb-pdf-toc-toggle"
                onClick={() => setTocOpen((v) => !v)}
                aria-label="Mở mục lục"
                style={{
                  height: "var(--wb-btn-h, 32px)",
                  padding: "0 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: tocOpen ? "1px solid #2563eb" : "1px solid #cbd5e1",
                  background: tocOpen ? "#eff6ff" : "#ffffff",
                  color: tocOpen ? "#1d4ed8" : "#334155",
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  fontWeight: 600,
                  alignItems: "center",
                  gap: 4,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                📑 Mục lục
              </button>
              <button
                type="button"
                className="wb-pdf-close-mobile"
                onClick={onClose}
                aria-label="Đóng trình đọc PDF"
                style={{
                  width: "var(--wb-btn-h, 32px)",
                  height: "var(--wb-btn-h, 32px)",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontWeight: 700,
                  fontSize: "var(--wb-icon-sm, 15px)",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            </div>
          </div>

          <div className="wb-pdf-controls">
            <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <button
                type="button"
                className="wb-pdf-ctrl-btn"
                disabled={currentPage <= 1}
                onClick={() => jumpToPage(currentPage - 1)}
                aria-label="Trang trước"
                style={{
                  height: "var(--wb-btn-h, 32px)",
                  padding: "0 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: currentPage <= 1 ? "#f1f5f9" : "#ffffff",
                  color: currentPage <= 1 ? "#94a3b8" : "#1e293b",
                  fontWeight: 700,
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  cursor: currentPage <= 1 ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  whiteSpace: "nowrap",
                }}
              >
                <span>◀</span>
                <span className="wb-pdf-nav-label">Trang trước</span>
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseInt(pageInput, 10);
                  if (!Number.isNaN(parsed)) jumpToPage(parsed);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  color: "#334155",
                }}
              >
                <span className="wb-pdf-nav-label">Trang</span>
                <input
                  type="text"
                  className="wb-pdf-page-input"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  onBlur={() => {
                    const parsed = parseInt(pageInput, 10);
                    if (!Number.isNaN(parsed)) jumpToPage(parsed);
                  }}
                  aria-label="Số trang hiện tại"
                  style={{
                    width: 44,
                    height: "var(--wb-btn-h, 32px)",
                    textAlign: "center",
                    padding: "0 6px",
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    border: "1px solid #cbd5e1",
                    fontWeight: 700,
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    boxSizing: "border-box",
                  }}
                />
                <span
                  data-testid="pdf-manual-total-pages"
                  style={{ whiteSpace: "nowrap", fontWeight: 600 }}
                >
                  / {totalPages || "—"}
                </span>
              </form>

              <button
                type="button"
                className="wb-pdf-ctrl-btn"
                disabled={totalPages === 0 || currentPage >= totalPages}
                onClick={() => jumpToPage(currentPage + 1)}
                aria-label="Trang sau"
                style={{
                  height: "var(--wb-btn-h, 32px)",
                  padding: "0 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background:
                    totalPages === 0 || currentPage >= totalPages
                      ? "#f1f5f9"
                      : "#ffffff",
                  color:
                    totalPages === 0 || currentPage >= totalPages
                      ? "#94a3b8"
                      : "#1e293b",
                  fontWeight: 700,
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  cursor:
                    totalPages === 0 || currentPage >= totalPages
                      ? "not-allowed"
                      : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  whiteSpace: "nowrap",
                }}
              >
                <span className="wb-pdf-nav-label">Trang sau</span>
                <span>▶</span>
              </button>
            </div>

            <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <button
                type="button"
                className="wb-pdf-ctrl-btn"
                onClick={() => setZoomPct((z) => Math.max(60, z - 15))}
                aria-label="Thu nhỏ trang"
                style={{
                  width: "var(--wb-btn-h, 32px)",
                  height: "var(--wb-btn-h, 32px)",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "var(--wb-icon-sm, 15px)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                title="Thu nhỏ trang"
              >
                −
              </button>
              <span
                className="wb-pdf-zoom-pct"
                style={{
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  minWidth: 40,
                  textAlign: "center",
                  color: "#334155",
                }}
              >
                {zoomPct}%
              </span>
              <button
                type="button"
                className="wb-pdf-ctrl-btn"
                onClick={() => setZoomPct((z) => Math.min(180, z + 15))}
                aria-label="Phóng to trang"
                style={{
                  width: "var(--wb-btn-h, 32px)",
                  height: "var(--wb-btn-h, 32px)",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "var(--wb-icon-sm, 15px)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                title="Phóng to trang"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="wb-pdf-ctrl-btn"
              data-testid="pdf-manual-download-btn"
              onClick={handleDownloadPdf}
              style={{
                height: "var(--wb-btn-h, 32px)",
                padding: "0 12px",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "none",
                background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "var(--wb-font-sm, 12.5px)",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(37, 99, 235, 0.28)",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                whiteSpace: "nowrap",
              }}
            >
              <span>⬇</span>
              <span className="wb-pdf-nav-label">Tải file PDF về máy</span>
            </button>

            <button
              type="button"
              className="wb-pdf-close-desktop"
              onClick={onClose}
              aria-label="Đóng trình đọc PDF"
              style={{
                width: "var(--wb-btn-h, 32px)",
                height: "var(--wb-btn-h, 32px)",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                fontWeight: 700,
                fontSize: "var(--wb-icon-sm, 15px)",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body: Quick TOC + Page View */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            overflow: "hidden",
            position: "relative",
          }}
        >
          {/* Desktop / Tablet TOC Sidebar */}
          <aside className="wb-pdf-sidebar">{renderTocItems()}</aside>

          {/* Mobile TOC Drawer Overlay */}
          {tocOpen && (
            <div
              className="wb-pdf-mobile-toc-backdrop"
              onClick={() => setTocOpen(false)}
            >
              <aside
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: "min(82vw, 300px)",
                  height: "100%",
                  background: "#ffffff",
                  boxShadow: "8px 0 24px rgba(15, 23, 42, 0.22)",
                  overflowY: "auto",
                  padding: "var(--wb-card-pad, 14px)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  boxSizing: "border-box",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingBottom: "var(--wb-gap-sm, 6px)",
                    marginBottom: 4,
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <span
                    style={{
                      fontSize: "var(--wb-font-md, 13.5px)",
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    📑 Mục lục Cẩm nang
                  </span>
                  <button
                    type="button"
                    onClick={() => setTocOpen(false)}
                    aria-label="Đóng mục lục"
                    style={{
                      width: "var(--wb-btn-h, 32px)",
                      height: "var(--wb-btn-h, 32px)",
                      borderRadius: "var(--wb-radius-sm, 8px)",
                      border: "none",
                      background: "transparent",
                      color: "#64748b",
                      cursor: "pointer",
                      fontSize: "var(--wb-icon-sm, 15px)",
                    }}
                  >
                    ✕
                  </button>
                </div>
                {renderTocItems()}
              </aside>
            </div>
          )}

          {/* Rendered Page Area */}
          <div
            style={{
              flex: 1,
              minWidth: 0,
              overflow: "auto",
              padding: "var(--wb-card-pad, 14px)",
              display: "flex",
              flexDirection: "column",
              alignItems: zoomPct > 100 ? "flex-start" : "center",
              justifyContent: loading || error ? "center" : "flex-start",
              background: "#e2e8f0",
              boxSizing: "border-box",
            }}
          >
            {loading && (
              <div
                className="wb-pdf-status-text"
                style={{
                  padding: "var(--wb-panel-pad, 18px)",
                  background: "#ffffff",
                  borderRadius: "var(--wb-radius-md, 12px)",
                  fontWeight: 600,
                  fontSize: "var(--wb-font-md, 13.5px)",
                  color: "#334155",
                  boxSizing: "border-box",
                }}
              >
                ⏳ Đang mở Sách Cẩm nang PDF...
              </div>
            )}

            {!loading && error && (
              <div
                style={{
                  padding: "var(--wb-panel-pad, 18px)",
                  background: "#ffffff",
                  borderRadius: "var(--wb-radius-md, 12px)",
                  maxWidth: "min(100%, 460px)",
                  textAlign: "center",
                  boxSizing: "border-box",
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "var(--wb-font-lg, 15.5px)",
                    color: "#b91c1c",
                    marginBottom: 6,
                  }}
                >
                  Không thể tải file PDF
                </div>
                <div
                  className="wb-pdf-status-text"
                  style={{
                    fontSize: "var(--wb-font-sm, 12.5px)",
                    lineHeight: 1.5,
                    color: "#475569",
                    marginBottom: 14,
                  }}
                >
                  {error}
                </div>
                <button
                  type="button"
                  className="wb-pdf-retry-btn"
                  onClick={() => void loadManualPdf()}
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
                  }}
                >
                  Thử lại
                </button>
              </div>
            )}

            {!loading && !error && pageSrc && (
              <div
                style={{
                  position: "relative",
                  width: `${Math.round((720 * zoomPct) / 100)}px`,
                  maxWidth: zoomPct <= 100 ? "100%" : "none",
                  flexShrink: 0,
                  margin: zoomPct > 100 ? "0 auto" : undefined,
                  background: "#ffffff",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  boxShadow: "0 10px 30px rgba(15, 23, 42, 0.25)",
                  overflow: "hidden",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pageSrc}
                  alt={`Trang ${currentPage} - Cẩm nang PhysBoard`}
                  data-testid="pdf-manual-page-img"
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
                {renderingPage && (
                  <div
                    style={{
                      position: "absolute",
                      top: 10,
                      right: 10,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: "rgba(15, 23, 42, 0.78)",
                      color: "#ffffff",
                      fontSize: "var(--wb-font-xs, 11px)",
                      fontWeight: 600,
                    }}
                  >
                    Đang hiển thị trang {currentPage}...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
