"use client";

import React, { useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { Files, GripVertical, Minus, Plus, X } from "lucide-react";
import { IconTrash } from "../toolbar/ToolbarIcons";
import { IconDuplicate } from "../toolbar/CommandIcons";
import {
  addYjsPage,
  buildPageReorderMap,
  deleteYjsPages,
  reorderYjsPage,
  setYjsCurrentPage,
} from "@/lib/board/yjs-pages";
import { readPageBoardConfig, writePageBoardConfig } from "@/lib/board/board-themes";

export interface PageManagerModalProps {
  open: boolean;
  onClose: () => void;
  doc: Y.Doc;
  currentPage: number;
  totalPages: number;
}

export const PageManagerModal: React.FC<PageManagerModalProps> = ({
  open,
  onClose,
  doc,
  currentPage,
  totalPages,
}) => {
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [isMinimized, setIsMinimized] = useState(false);
  const [draggingPage, setDraggingPage] = useState<number | null>(null);
  const [dragOverPage, setDragOverPage] = useState<number | null>(null);
  const touchDragFromRef = useRef<number | null>(null);
  const suppressCardClickRef = useRef(false);

  const handleReorderPage = (fromPage: number, toPage: number) => {
    const map = buildPageReorderMap(totalPages, fromPage, toPage);
    if (!map) return;
    reorderYjsPage(doc, fromPage, toPage);
    setSelectedPages((prev) => prev.map((sp) => map.get(sp) ?? sp));
  };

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

  if (!open) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const toggleSelectPage = (p: number) => {
    setSelectedPages((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const selectAll = () => {
    setSelectedPages(pages);
  };

  const deselectAll = () => {
    setSelectedPages([]);
  };

  const handleDeleteSelected = () => {
    if (selectedPages.length === 0) return;
    if (selectedPages.length >= totalPages) {
      window.alert("Không thể xóa toàn bộ trang. Phải giữ lại ít nhất 1 trang!");
      return;
    }
    if (
      window.confirm(
        `Bạn có chắc chắn muốn xóa ${selectedPages.length} trang đã chọn? Các đối tượng trên những trang này sẽ bị xóa.`
      )
    ) {
      deleteYjsPages(doc, selectedPages);
      setSelectedPages([]);
    }
  };

  const handleDuplicateSelected = () => {
    if (selectedPages.length === 0) return;
    // Duplicate pages by adding new pages and cloning elements
    const arr = doc.getArray<Y.Map<unknown>>("objects");
    doc.transact(() => {
      for (const p of selectedPages) {
        const added = addYjsPage(doc);
        const newPageNum = added.count;
        const cfg = readPageBoardConfig(doc, p);
        writePageBoardConfig(doc, newPageNum, cfg);
        // Clone elements
        for (let i = 0; i < arr.length; i++) {
          const elMap = arr.get(i);
          const metaMap = elMap.get("meta");
          let pNum = 1;
          if (metaMap instanceof Y.Map) {
            pNum = (metaMap.get("page") as number) || 1;
          } else if (metaMap && typeof metaMap === "object") {
            pNum = ((metaMap as Record<string, unknown>).page as number) || 1;
          }
          if (pNum === p) {
            const clone = elMap.clone();
            const cloneMeta = clone.get("meta");
            const newId = `${clone.get("id")}_dup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            clone.set("id", newId);
            if (cloneMeta instanceof Y.Map) {
              cloneMeta.set("page", newPageNum);
            }
            arr.push([clone]);
          }
        }
      }
    });
    setSelectedPages([]);
  };

  if (isMinimized) {
    return (
      <div
        data-export-skip="true"
        style={{
          position: "fixed",
          bottom: "max(16px, env(safe-area-inset-bottom, 0px))",
          left: "max(12px, env(safe-area-inset-left, 0px))",
          maxWidth: "calc(100vw - 24px)",
          minHeight: "var(--wb-btn-h-lg, 38px)",
          boxSizing: "border-box",
          zIndex: 100,
          background: "#0f172a",
          color: "#ffffff",
          borderRadius: 30,
          padding: "6px 14px",
          display: "flex",
          alignItems: "center",
          gap: "var(--wb-gap-md, 10px)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
          cursor: "pointer",
          fontFamily:
            'var(--font-sans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)',
        }}
        onClick={() => setIsMinimized(false)}
      >
        <span
          style={{
            fontSize: "var(--wb-font-sm, 12.5px)",
            fontWeight: 600,
            whiteSpace: "nowrap",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Files size={14} strokeWidth={2} color="#60a5fa" />
          <span>Quản lý trang ({totalPages})</span>
        </span>
        <button
          type="button"
          aria-label="Mở lại trình quản lý trang"
          onClick={(e) => {
            e.stopPropagation();
            setIsMinimized(false);
          }}
          style={{
            background: "rgba(255,255,255,0.2)",
            border: "none",
            color: "#fff",
            borderRadius: "50%",
            width: "var(--wb-btn-h-sm, 26px)",
            height: "var(--wb-btn-h-sm, 26px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            fontSize: "var(--wb-font-xs, 11px)",
            flexShrink: 0,
          }}
        >
          ▲
        </button>
      </div>
    );
  }

  return (
    <div
      data-export-skip="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 95,
        background: "rgba(15,23,42,0.45)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding:
          "max(12px, env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px))",
        boxSizing: "border-box",
      }}
      onClick={onClose}
    >
      <style>{`
        .wb-pm-header {
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          border-bottom: 1px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
          background: #f8fafc;
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .wb-pm-grid {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: var(--wb-gap-lg, 14px);
          padding: var(--wb-panel-pad, 18px);
          background: #f1f5f9;
          box-sizing: border-box;
          align-content: start;
        }
        .wb-pm-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
          padding: var(--wb-gap-md, 10px) var(--wb-panel-pad, 18px);
          border-bottom: 1px solid #e2e8f0;
          background: #ffffff;
          box-sizing: border-box;
          flex-shrink: 0;
        }
        .wb-pm-toolbar-group {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
        }
        .wb-pm-footer {
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px);
          border-top: 1px solid #e2e8f0;
          background: #f8fafc;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
          flex-shrink: 0;
          box-sizing: border-box;
        }
        @media (max-width: 639px) {
          .wb-pm-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
            padding: 12px;
          }
          .wb-pm-toolbar-group {
            width: 100%;
          }
          .wb-pm-primary-btn {
            min-height: var(--wb-btn-h-lg, 44px) !important;
            height: auto !important;
            padding: 8px 14px !important;
          }
          .wb-pm-footer-tip {
            font-size: var(--wb-font-md, 14px) !important;
          }
        }
        @media (max-width: 374px) {
          .wb-pm-header {
            padding: 10px 10px;
          }
          .wb-pm-toolbar {
            padding: 8px 10px;
          }
          .wb-pm-grid {
            gap: 8px;
            padding: 10px;
          }
          .wb-pm-card {
            padding: 6px 6px 8px !important;
          }
          .wb-pm-footer {
            padding: 10px 10px;
          }
        }
        @media (min-width: 640px) and (max-width: 1024px) {
          .wb-pm-grid {
            grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
            gap: 12px;
            padding: 16px;
          }
        }
        @media (max-height: 780px) {
          .wb-pm-header {
            padding: 8px 14px;
          }
          .wb-pm-toolbar {
            padding: 6px 14px;
          }
          .wb-pm-footer {
            padding: 7px 14px;
          }
        }
      `}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Trình quản lý trang sổ tay"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#ffffff",
          borderRadius: "var(--wb-radius-lg, 16px)",
          boxShadow: "0 20px 45px rgba(15,23,42,0.22)",
          width: "100%",
          maxWidth: "min(calc(100vw - 16px), 1080px)",
          maxHeight: "min(calc(100dvh - 24px), 860px)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          border: "1px solid #cbd5e1",
          fontFamily:
            'var(--font-sans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)',
        }}
      >
        {/* Header */}
        <div className="wb-pm-header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--wb-gap-sm, 6px)",
              minWidth: 0,
              flexWrap: "wrap",
            }}
          >
            <Files size={17} strokeWidth={2} color="#2563eb" style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: "var(--wb-font-lg, 15.5px)",
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: 1.3,
              }}
            >
              Trình quản lý trang sổ tay
            </span>
            <span
              style={{
                fontSize: "var(--wb-font-xs, 11px)",
                color: "#475569",
                background: "#e2e8f0",
                padding: "3px 9px",
                borderRadius: 999,
                fontWeight: 600,
                whiteSpace: "nowrap",
              }}
            >
              {totalPages} trang
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              title="Thu nhỏ cửa sổ"
              aria-label="Thu nhỏ cửa sổ"
              style={{
                background: "transparent",
                border: "none",
                fontSize: "var(--wb-icon-sm, 15px)",
                color: "#64748b",
                cursor: "pointer",
                width: "var(--wb-btn-h, 32px)",
                height: "var(--wb-btn-h, 32px)",
                borderRadius: "var(--wb-radius-sm, 8px)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Minus size={15} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Đóng"
              aria-label="Đóng"
              style={{
                background: "transparent",
                border: "none",
                color: "#64748b",
                cursor: "pointer",
                width: "var(--wb-btn-h, 32px)",
                height: "var(--wb-btn-h, 32px)",
                borderRadius: "var(--wb-radius-sm, 8px)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Toolbar Bar */}
        <div className="wb-pm-toolbar">
          <div className="wb-pm-toolbar-group">
            <button
              type="button"
              onClick={selectAll}
              style={{
                height: "var(--wb-btn-h, 32px)",
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                borderRadius: "var(--wb-radius-sm, 8px)",
                padding: "0 11px",
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                color: "#334155",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Chọn tất cả
            </button>
            <button
              type="button"
              onClick={deselectAll}
              disabled={selectedPages.length === 0}
              style={{
                height: "var(--wb-btn-h, 32px)",
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                borderRadius: "var(--wb-radius-sm, 8px)",
                padding: "0 11px",
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                color: selectedPages.length === 0 ? "#94a3b8" : "#334155",
                cursor: selectedPages.length === 0 ? "not-allowed" : "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Bỏ chọn
            </button>
            {selectedPages.length > 0 && (
              <span
                style={{
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  color: "#2563eb",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                Đã chọn: {selectedPages.length} trang
              </span>
            )}
          </div>

          <div className="wb-pm-toolbar-group">
            <button
              type="button"
              onClick={handleDuplicateSelected}
              disabled={selectedPages.length === 0}
              style={{
                height: "var(--wb-btn-h, 32px)",
                background: selectedPages.length === 0 ? "#f1f5f9" : "#0284c7",
                border: "none",
                color: selectedPages.length === 0 ? "#94a3b8" : "#ffffff",
                borderRadius: "var(--wb-radius-sm, 8px)",
                padding: "0 12px",
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                cursor: selectedPages.length === 0 ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                whiteSpace: "nowrap",
              }}
            >
              <IconDuplicate size={14} />
              <span>Nhân đôi ({selectedPages.length})</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={selectedPages.length === 0}
              style={{
                height: "var(--wb-btn-h, 32px)",
                background: selectedPages.length === 0 ? "#f1f5f9" : "#ef4444",
                border: "none",
                color: selectedPages.length === 0 ? "#94a3b8" : "#ffffff",
                borderRadius: "var(--wb-radius-sm, 8px)",
                padding: "0 12px",
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                cursor: selectedPages.length === 0 ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                whiteSpace: "nowrap",
              }}
            >
              <IconTrash size={14} />
              <span>Xóa ({selectedPages.length})</span>
            </button>

            <button
              type="button"
              className="wb-pm-primary-btn"
              onClick={() => addYjsPage(doc)}
              style={{
                height: "var(--wb-btn-h, 32px)",
                background: "#2563eb",
                border: "none",
                color: "#ffffff",
                borderRadius: "var(--wb-radius-sm, 8px)",
                padding: "0 12px",
                fontSize: "var(--wb-font-sm, 12.5px)",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                whiteSpace: "nowrap",
              }}
            >
              <Plus size={14} strokeWidth={2.4} />
              <span>Thêm trang mới</span>
            </button>
          </div>
        </div>

        {/* Pages Grid */}
        <div className="wb-pm-grid">
          {pages.map((p) => {
            const isCur = p === currentPage;
            const isSel = selectedPages.includes(p);
            const isDragging = draggingPage === p;
            const isDropTarget =
              draggingPage !== null && dragOverPage === p && draggingPage !== p;
            const insertBefore = isDropTarget && draggingPage > p;
            const insertAfter = isDropTarget && draggingPage < p;
            return (
              <div
                key={p}
                data-pm-page-card={p}
                data-dragging={isDragging ? "true" : "false"}
                data-drag-over={isDropTarget ? "true" : "false"}
                className="wb-pm-card"
                draggable={totalPages > 1}
                onDragStart={(e) => {
                  if (totalPages <= 1) {
                    e.preventDefault();
                    return;
                  }
                  suppressCardClickRef.current = true;
                  setDraggingPage(p);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(p));
                }}
                onDragOver={(e) => {
                  if (totalPages <= 1) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverPage !== p) {
                    setDragOverPage(p);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setDragOverPage((prev) => (prev === p ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromRaw =
                    draggingPage ?? Number(e.dataTransfer.getData("text/plain"));
                  if (Number.isFinite(fromRaw) && fromRaw >= 1 && fromRaw !== p) {
                    handleReorderPage(fromRaw, p);
                  }
                  setDraggingPage(null);
                  setDragOverPage(null);
                  window.setTimeout(() => {
                    suppressCardClickRef.current = false;
                  }, 0);
                }}
                onDragEnd={() => {
                  setDraggingPage(null);
                  setDragOverPage(null);
                  window.setTimeout(() => {
                    suppressCardClickRef.current = false;
                  }, 0);
                }}
                onClick={() => {
                  if (suppressCardClickRef.current) return;
                  toggleSelectPage(p);
                }}
                style={{
                  background: isDropTarget ? "#eff6ff" : "#ffffff",
                  borderRadius: "var(--wb-radius-md, 12px)",
                  border: isDragging
                    ? "2px dashed #94a3b8"
                    : isDropTarget
                      ? "2.5px solid #2563eb"
                      : isSel
                        ? "2.5px solid #2563eb"
                        : isCur
                          ? "2px solid #0284c7"
                          : "1px solid #cbd5e1",
                  opacity: isDragging ? 0.45 : 1,
                  padding: "var(--wb-gap-sm, 6px) var(--wb-gap-md, 10px) var(--wb-gap-md, 10px)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  cursor: totalPages > 1 ? "grab" : "pointer",
                  position: "relative",
                  boxSizing: "border-box",
                  minWidth: 0,
                  boxShadow: isSel
                    ? "0 0 0 3px rgba(37,99,235,0.2), 0 4px 12px rgba(15,23,42,0.12)"
                    : "0 2px 6px rgba(15,23,42,0.06)",
                  transition: "all 140ms ease",
                }}
              >
                {insertBefore && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 6,
                      bottom: 6,
                      left: -8,
                      width: 4,
                      borderRadius: 4,
                      background: "#2563eb",
                      pointerEvents: "none",
                      zIndex: 5,
                    }}
                  />
                )}
                {insertAfter && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: 6,
                      bottom: 6,
                      right: -8,
                      width: 4,
                      borderRadius: 4,
                      background: "#2563eb",
                      pointerEvents: "none",
                      zIndex: 5,
                    }}
                  />
                )}
                {/* Top bar on card: Drag grip, Checkbox, Page Number & Delete button */}
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 4,
                    marginBottom: "var(--wb-gap-sm, 6px)",
                    minHeight: 24,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    {totalPages > 1 && (
                      <span
                        data-pm-drag-handle={p}
                        title="Kéo để đổi thứ tự trang"
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => {
                          if (e.pointerType === "mouse") return;
                          e.stopPropagation();
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // ignore
                          }
                          touchDragFromRef.current = p;
                          suppressCardClickRef.current = true;
                          setDraggingPage(p);
                          setDragOverPage(p);
                        }}
                        onPointerMove={(e) => {
                          if (touchDragFromRef.current === null) return;
                          const hit = document
                            .elementFromPoint(e.clientX, e.clientY)
                            ?.closest("[data-pm-page-card]");
                          const raw = hit?.getAttribute("data-pm-page-card");
                          const targetPage = raw ? Number(raw) : NaN;
                          if (Number.isFinite(targetPage) && targetPage >= 1) {
                            setDragOverPage(targetPage);
                          }
                        }}
                        onPointerUp={(e) => {
                          if (touchDragFromRef.current === null) return;
                          const from = touchDragFromRef.current;
                          touchDragFromRef.current = null;
                          try {
                            e.currentTarget.releasePointerCapture(e.pointerId);
                          } catch {
                            // ignore
                          }
                          const hit = document
                            .elementFromPoint(e.clientX, e.clientY)
                            ?.closest("[data-pm-page-card]");
                          const raw = hit?.getAttribute("data-pm-page-card");
                          const target =
                            raw && Number.isFinite(Number(raw))
                              ? Number(raw)
                              : dragOverPage;
                          if (target && target !== from) {
                            handleReorderPage(from, target);
                          }
                          setDraggingPage(null);
                          setDragOverPage(null);
                          window.setTimeout(() => {
                            suppressCardClickRef.current = false;
                          }, 0);
                        }}
                        onPointerCancel={(e) => {
                          if (touchDragFromRef.current === null) return;
                          touchDragFromRef.current = null;
                          try {
                            e.currentTarget.releasePointerCapture(e.pointerId);
                          } catch {
                            // ignore
                          }
                          setDraggingPage(null);
                          setDragOverPage(null);
                          window.setTimeout(() => {
                            suppressCardClickRef.current = false;
                          }, 0);
                        }}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#94a3b8",
                          cursor: "grab",
                          touchAction: "none",
                          flexShrink: 0,
                          marginLeft: -2,
                        }}
                      >
                        <GripVertical size={13} strokeWidth={2.2} />
                      </span>
                    )}
                    <input
                      type="checkbox"
                      checked={isSel}
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleSelectPage(p);
                      }}
                      aria-label={`Chọn trang ${p}`}
                      style={{
                        cursor: "pointer",
                        width: 16,
                        height: 16,
                        flexShrink: 0,
                        accentColor: "#2563eb",
                      }}
                    />
                    <span
                      style={{
                        fontSize: "var(--wb-font-xs, 11px)",
                        fontWeight: 700,
                        color: isCur ? "#0284c7" : "#475569",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      Trang {p} {isCur ? "★" : ""}
                    </span>
                  </div>

                  {totalPages > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Xoá trang ${p}?`)) {
                          deleteYjsPages(doc, [p]);
                        }
                      }}
                      title={`Xóa trang ${p}`}
                      aria-label={`Xóa trang ${p}`}
                      style={{
                        background: "rgba(239,68,68,0.14)",
                        color: "#dc2626",
                        border: "none",
                        borderRadius: 999,
                        width: 22,
                        height: 22,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 10,
                        fontWeight: 700,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Sheet preview representation */}
                <div
                  style={{
                    width: "100%",
                    height: 116,
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    position: "relative",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    boxSizing: "border-box",
                  }}
                >
                  <div
                    style={{
                      height: 12,
                      borderBottom: "1px dashed #bfdbfe",
                      margin: "4px 6px 0",
                    }}
                  />
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      style={{
                        height: 1,
                        background: "#f1f5f9",
                        marginTop: 12,
                        marginLeft: 12,
                        marginRight: 6,
                      }}
                    />
                  ))}
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: 10,
                      width: 1,
                      background: "rgba(239,68,68,0.3)",
                    }}
                  />

                  {/* Open Page Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setYjsCurrentPage(doc, p);
                      onClose();
                    }}
                    title="Chuyển đến trang này"
                    style={{
                      position: "absolute",
                      bottom: 5,
                      left: 5,
                      right: 5,
                      minHeight: "var(--wb-btn-h-sm, 26px)",
                      background: isCur ? "#0284c7" : "rgba(15,23,42,0.86)",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 6,
                      padding: "0 4px",
                      fontSize: "var(--wb-font-xs, 11px)",
                      fontWeight: 600,
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    {isCur ? "Đang mở" : "Mở trang"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="wb-pm-footer">
          <span
            className="wb-pm-footer-tip"
            style={{
              fontSize: "var(--wb-font-sm, 12.5px)",
              lineHeight: 1.4,
              color: "#64748b",
            }}
          >
            Mẹo: Kéo thả thẻ trang để đổi thứ tự, hoặc chọn nhiều trang để xóa / nhân đôi.
          </span>
          <button
            type="button"
            className="wb-pm-primary-btn"
            onClick={onClose}
            style={{
              height: "var(--wb-btn-h, 32px)",
              padding: "0 16px",
              borderRadius: "var(--wb-radius-sm, 8px)",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: "var(--wb-font-sm, 12.5px)",
              fontWeight: 600,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
