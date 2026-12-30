"use client";

import React, { useRef, useState } from "react";
import { PageBoardConfig } from "@/lib/board/board-themes";
import { importPdfPages, ImportedPdfPage } from "@/lib/io/pdf-import";
import { IconPdf, IconTrash, IconUndo, IconRedo, IconSettings, IconCommand } from "./ToolbarIcons";
import { IconBugReport, IconClassroomTimer, IconCrop, IconGuide } from "./CommandIcons";
import { Folder, Files, ChevronRight, ChevronLeft, GripVertical } from "lucide-react";

export interface PageSidebarProps {
  currentPage: number;
  totalPages: number;
  onSelectPage: (page: number) => void;
  onAddPage: () => void;
  onDeletePage?: (page: number) => void;
  onReorderPage?: (fromPage: number, toPage: number) => void;
  onOpenPageManager?: () => void;
  onInsertPdfPages?: (pages: ImportedPdfPage[]) => void;
  onOpenQuestionCrop?: () => void;
  onOpenClassroomTools?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  selectedCount?: number;
  onDeleteSelected?: () => void;
  onOpenSettings?: () => void;
  onOpenFeedback?: () => void;
  onOpenFeatureGuide?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenBoardManager?: () => void;
  boardConfig?: PageBoardConfig;
  pagePdfStatus?: Record<number, { hasPdf: boolean; locked: boolean; elementId?: string }>;
  onTogglePagePdfLock?: (page: number) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  isPortrait?: boolean;
  isToolbarCollapsed?: boolean;
}

export const PageSidebar: React.FC<PageSidebarProps> = ({
  currentPage,
  totalPages,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onReorderPage,
  onOpenPageManager,
  onInsertPdfPages,
  onOpenQuestionCrop,
  onOpenClassroomTools,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  selectedCount = 0,
  onDeleteSelected,
  onOpenSettings,
  onOpenFeedback,
  onOpenFeatureGuide,
  onOpenCommandPalette,
  onOpenBoardManager,
  pagePdfStatus,
  onTogglePagePdfLock,
  isOpen,
  onToggleOpen,
  isPortrait = false,
  isToolbarCollapsed = false,
}) => {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [pdfImporting, setPdfImporting] = useState(false);
  const [draggingPage, setDraggingPage] = useState<number | null>(null);
  const [dragOverPage, setDragOverPage] = useState<number | null>(null);
  const touchDragFromRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const canReorder = Boolean(onReorderPage && totalPages > 1);

  if (!isOpen) {
    return (
      <aside
        data-export-skip="true"
        data-wb-page-sidebar-collapsed="true"
        style={{
          position: "fixed",
          top: isToolbarCollapsed ? 0 : "calc(var(--wb-btn-h, 32px) + 10px)",
          left: 0,
          bottom: 0,
          width: "var(--wb-sidebar-collapsed-w, 28px)",
          boxSizing: "border-box",
          transition: "top 0.15s ease",
          background: "#f8fafc",
          borderRight: "1px solid #e2e8f0",
          zIndex: 80,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 6,
          paddingBottom: 6,
          gap: 8,
          overflow: "hidden",
          userSelect: "none",
          fontFamily: '"Be Vietnam Pro", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <button
          type="button"
          onClick={onToggleOpen}
          title="Mở sổ tay trang"
          style={{
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "var(--wb-radius-sm, 6px)",
            width: "calc(100% - 4px)",
            maxWidth: 24,
            minWidth: 20,
            height: "var(--wb-btn-h-sm, 28px)",
            fontSize: 10,
            color: "#475569",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 0,
            flexShrink: 0,
            boxSizing: "border-box",
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }}
        >
          <ChevronRight size={14} strokeWidth={2.2} />
        </button>

        <div
          onClick={onToggleOpen}
          title="Mở sổ tay trang"
          style={{
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            paddingTop: 4,
            flex: "1 1 auto",
            minHeight: 0,
            width: "100%",
            overflowY: "auto",
            overflowX: "hidden",
            scrollbarWidth: "none",
          }}
        >
          <Files size={14} strokeWidth={1.85} color="#475569" style={{ flexShrink: 0 }} />
          <span
            style={{
              display: "block",
              writingMode: "vertical-rl",
              textOrientation: "mixed",
              whiteSpace: "nowrap",
              fontFamily: "inherit",
              fontSize: "var(--wb-font-xs, 11px)",
              fontWeight: 700,
              letterSpacing: "0.06em",
              color: "#475569",
              lineHeight: 1,
              WebkitFontSmoothing: "antialiased",
              textRendering: "geometricPrecision",
              flexShrink: 0,
            }}
          >
            SỔ TAY ({currentPage}/{totalPages})
          </span>
        </div>

        {onOpenBoardManager && (
          <button
            type="button"
            data-action="open-board-manager"
            onClick={onOpenBoardManager}
            title="Quản lý các bảng vẽ & thư mục"
            aria-label="Quản lý bảng"
            style={{
              marginTop: "auto",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "var(--wb-radius-sm, 6px)",
              width: "calc(100% - 4px)",
              maxWidth: 24,
              minWidth: 20,
              height: "var(--wb-btn-h-sm, 28px)",
              color: "#0f172a",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
              flexShrink: 0,
              boxSizing: "border-box",
            }}
          >
            <Folder size={13} strokeWidth={1.75} color="#0284c7" />
          </button>
        )}

        {onOpenSettings && (
          <button
            type="button"
            data-action="more"
            data-action-open-settings="true"
            data-tool="settings"
            onClick={onOpenSettings}
            title="Cài đặt hệ thống & thanh công cụ"
            aria-label="Cài đặt"
            style={{
              marginTop: onOpenBoardManager ? 0 : "auto",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "var(--wb-radius-sm, 6px)",
              width: "calc(100% - 4px)",
              maxWidth: 24,
              minWidth: 20,
              height: "var(--wb-btn-h-sm, 28px)",
              fontSize: 11,
              color: "#2563eb",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
              flexShrink: 0,
              boxSizing: "border-box",
            }}
          >
            <IconSettings size={13} />
          </button>
        )}
      </aside>
    );
  }

  return (
    <aside
      data-export-skip="true"
      data-wb-page-sidebar="true"
      className="wb-page-sidebar"
      style={{
        position: "fixed",
        top: isToolbarCollapsed ? 0 : "calc(var(--wb-btn-h, 32px) + 10px)",
        left: 0,
        bottom: 0,
        width: "var(--wb-sidebar-w, 144px)",
        boxSizing: "border-box",
        transition: "top 0.15s ease",
        background: "#f8fafc",
        borderRight: "1px solid #e2e8f0",
        zIndex: 80,
        display: "flex",
        flexDirection: "column",
        boxShadow: isPortrait ? "4px 0 24px rgba(15,23,42,0.16)" : "none",
        fontFamily: '"Be Vietnam Pro", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <style>{`
        @media (max-width: 374px) {
          .wb-page-sidebar .wb-sidebar-header { padding: 0 3px 0 5px !important; gap: 1px !important; }
          .wb-page-sidebar .wb-sidebar-page-count { display: none !important; }
          .wb-page-sidebar .wb-sidebar-hdr-btn { min-width: 20px !important; min-height: 22px !important; padding: 0 !important; }
          .wb-page-sidebar .wb-sidebar-footer { padding: 4px !important; gap: 4px !important; }
          .wb-page-sidebar .wb-sidebar-sys-tools button { height: 26px !important; }
        }
        @media (max-height: 780px) {
          .wb-page-sidebar .wb-sidebar-header { min-height: 34px !important; }
          .wb-page-sidebar .wb-sidebar-footer { max-height: 62dvh !important; gap: 4px !important; padding: 5px !important; }
        }
      `}</style>
      {/* Sidebar Header */}
      <div
        className="wb-sidebar-header"
        style={{
          minHeight: 38,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 4px 0 6px",
          borderBottom: "1px solid #e2e8f0",
          background: "#f8fafc",
          color: "#475569",
          flexShrink: 0,
          gap: 2,
        }}
      >
        <span
          style={{
            fontSize: "var(--wb-font-xs, 11px)",
            fontWeight: 700,
            letterSpacing: "0.01em",
            color: "#0f172a",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            minWidth: 0,
          }}
        >
          SỔ TAY<span className="wb-sidebar-page-count"> ({totalPages})</span>
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
          {onOpenPageManager && (
            <button
              type="button"
              className="wb-sidebar-hdr-btn"
              onClick={onOpenPageManager}
              title="Mở trình quản lý trang (chọn nhiều trang, xóa hàng loạt)"
              style={{
                background: "transparent",
                border: "none",
                color: "#2563eb",
                fontSize: 13,
                cursor: "pointer",
                minWidth: 22,
                minHeight: 24,
                padding: 1,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 6,
              }}
            >
              <Files size={13} strokeWidth={1.85} />
            </button>
          )}
          <button
            type="button"
            className="wb-sidebar-hdr-btn"
            onClick={onToggleOpen}
            title="Thu gọn thanh trang"
            style={{
              background: "transparent",
              border: "none",
              color: "#64748b",
              fontSize: 14,
              cursor: "pointer",
              minWidth: 22,
              minHeight: 24,
              padding: 1,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 6,
            }}
          >
            <ChevronLeft size={14} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* Pages Vertical Thumbnails List */}
      <div
        style={{
          flex: "1 1 auto",
          minHeight: 72,
          overflowY: "auto",
          padding: "10px 8px",
          display: "flex",
          flexDirection: "column",
          gap: "var(--wb-gap-md, 10px)",
        }}
      >
        {pages.map((p) => {
          const isCur = p === currentPage;
          const isDragging = draggingPage === p;
          const isDropTarget =
            draggingPage !== null && dragOverPage === p && draggingPage !== p;
          const insertBefore = isDropTarget && draggingPage > p;
          const insertAfter = isDropTarget && draggingPage < p;
          return (
            <div
              key={p}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelectPage(p);
              }}
              data-page-index={p}
              data-sidebar-page-card={p}
              data-active={isCur ? "true" : "false"}
              data-dragging={isDragging ? "true" : "false"}
              data-drag-over={isDropTarget ? "true" : "false"}
              draggable={canReorder}
              onDragStart={(e) => {
                if (!canReorder) {
                  e.preventDefault();
                  return;
                }
                suppressClickRef.current = true;
                setDraggingPage(p);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(p));
              }}
              onDragOver={(e) => {
                if (!canReorder) return;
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
                if (
                  onReorderPage &&
                  Number.isFinite(fromRaw) &&
                  fromRaw >= 1 &&
                  fromRaw !== p
                ) {
                  onReorderPage(fromRaw, p);
                }
                setDraggingPage(null);
                setDragOverPage(null);
                window.setTimeout(() => {
                  suppressClickRef.current = false;
                }, 0);
              }}
              onDragEnd={() => {
                setDraggingPage(null);
                setDragOverPage(null);
                window.setTimeout(() => {
                  suppressClickRef.current = false;
                }, 0);
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                cursor: canReorder ? "grab" : "pointer",
                position: "relative",
                width: "100%",
                opacity: isDragging ? 0.45 : 1,
                transition: "opacity 120ms ease",
              }}
            >
              {insertBefore && (
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: 4,
                    right: 4,
                    top: -6,
                    height: 3,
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
                    left: 4,
                    right: 4,
                    bottom: -6,
                    height: 3,
                    borderRadius: 4,
                    background: "#2563eb",
                    pointerEvents: "none",
                    zIndex: 5,
                  }}
                />
              )}
              {/* Page Number Badge + Drag Handle */}
              <div
                style={{
                  alignSelf: "flex-start",
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  color: isCur ? "#0284c7" : "#64748b",
                  marginBottom: 3,
                  marginLeft: 2,
                }}
              >
                {canReorder && (
                  <span
                    data-sidebar-drag-handle={p}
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
                      suppressClickRef.current = true;
                      setDraggingPage(p);
                      setDragOverPage(p);
                    }}
                    onPointerMove={(e) => {
                      if (touchDragFromRef.current === null) return;
                      const hit = document
                        .elementFromPoint(e.clientX, e.clientY)
                        ?.closest("[data-sidebar-page-card]");
                      const raw = hit?.getAttribute("data-sidebar-page-card");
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
                        ?.closest("[data-sidebar-page-card]");
                      const raw = hit?.getAttribute("data-sidebar-page-card");
                      const target =
                        raw && Number.isFinite(Number(raw))
                          ? Number(raw)
                          : dragOverPage;
                      if (onReorderPage && target && target !== from) {
                        onReorderPage(from, target);
                      }
                      setDraggingPage(null);
                      setDragOverPage(null);
                      window.setTimeout(() => {
                        suppressClickRef.current = false;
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
                        suppressClickRef.current = false;
                      }, 0);
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      color: "#94a3b8",
                      cursor: "grab",
                      touchAction: "none",
                      marginLeft: -2,
                    }}
                  >
                    <GripVertical size={12} strokeWidth={2.2} />
                  </span>
                )}
                <span>{p}</span>
              </div>

              {/* Thumbnail Card (Scribble Ink styled sheet) */}
              <div
                style={{
                  width: "100%",
                  maxWidth: 108,
                  aspectRatio: "104 / 136",
                  borderRadius: "var(--wb-radius-sm, 6px)",
                  background: "#ffffff",
                  border: isCur ? "2.5px solid #0284c7" : "1px solid #cbd5e1",
                  boxShadow: isCur
                    ? "0 0 0 2px rgba(14,165,233,0.25), 0 4px 12px rgba(15,23,42,0.12)"
                    : "0 1px 4px rgba(15,23,42,0.06)",
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  transition: "all 140ms ease",
                  boxSizing: "border-box",
                }}
              >
                {/* Header box simulating note title */}
                <div
                  style={{
                    height: 14,
                    borderBottom: "1px dashed #93c5fd",
                    margin: "4px 6px 0",
                  }}
                />
                {/* Ruled lines */}
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      height: 1,
                      background: "#e0f2fe",
                      marginTop: 14,
                      marginLeft: 14,
                      marginRight: 6,
                    }}
                  />
                ))}
                {/* Red margin line on left */}
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: 12,
                    width: 1,
                    background: "rgba(239,68,68,0.45)",
                  }}
                />

                {/* Center badge or mini indicator */}
                {isCur && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: 4,
                      right: 4,
                      background: "#0284c7",
                      color: "#fff",
                      fontSize: 9,
                      fontWeight: 700,
                      borderRadius: 3,
                      padding: "1px 4px",
                    }}
                  >
                    Hiện tại
                  </div>
                )}
              </div>

              {/* PDF Lock/Unlock button in SỔ TAY */}
              {pagePdfStatus?.[p]?.hasPdf && (
                <button
                  type="button"
                  data-action="sidebar-toggle-pdf-lock"
                  data-page={p}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePagePdfLock?.(p);
                  }}
                  title={
                    pagePdfStatus[p].locked
                      ? `Trang ${p} đã khóa PDF vào giấy (Bấm để mở khóa di chuyển)`
                      : `Trang ${p} đang mở khóa PDF (Bấm để khóa cố định vào giấy)`
                  }
                  style={{
                    marginTop: 5,
                    width: "100%",
                    maxWidth: 108,
                    minHeight: "var(--wb-btn-h-sm, 26px)",
                    padding: "4px 6px",
                    borderRadius: "var(--wb-radius-sm, 6px)",
                    fontSize: "var(--wb-font-xs, 11px)",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    cursor: "pointer",
                    background: pagePdfStatus[p].locked ? "#ffffff" : "#fef3c7",
                    color: pagePdfStatus[p].locked ? "#1e293b" : "#b45309",
                    border: pagePdfStatus[p].locked
                      ? "1px solid #cbd5e1"
                      : "1px solid #f59e0b",
                    boxShadow: "0 1px 3px rgba(15,23,42,0.08)",
                    transition: "all 0.15s ease",
                    userSelect: "none",
                    boxSizing: "border-box",
                  }}
                >
                  <span>
                    {pagePdfStatus[p].locked
                      ? "🔒 Đã khóa PDF"
                      : "🔓 Mở khóa PDF"}
                  </span>
                </button>
              )}

              {/* Delete button (if totalPages > 1) */}
              {totalPages > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm(`Xoá trang ${p}?`)) {
                      onDeletePage?.(p);
                    }
                  }}
                  title={`Xoá trang ${p}`}
                  style={{
                    position: "absolute",
                    top: 18,
                    right: 2,
                    background: "rgba(15,23,42,0.7)",
                    color: "#f87171",
                    border: "none",
                    borderRadius: 999,
                    width: 24,
                    height: 24,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer: Add Page & Page Manager Buttons */}
      <div
        className="wb-sidebar-footer"
        style={{
          padding: 6,
          borderTop: "1px solid #e2e8f0",
          background: "#ffffff",
          display: "flex",
          flexDirection: "column",
          gap: "var(--wb-gap-sm, 6px)",
          maxHeight: "58dvh",
          overflowY: "auto",
          flexShrink: 0,
          boxSizing: "border-box",
        }}
      >
        {/* Hidden PDF Input */}
        <input
          ref={pdfInputRef}
          type="file"
          accept="application/pdf"
          style={{ display: "none" }}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setPdfImporting(true);
            try {
              const result = await importPdfPages(file);
              onInsertPdfPages?.(result.pages);
            } catch (err) {
              console.error("Lỗi chèn file PDF:", err);
            } finally {
              setPdfImporting(false);
            }
          }}
        />

        {/* System Tools: Delete, Undo, Redo, Settings */}
        <div
          className="wb-sidebar-sys-tools"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
            gap: 2,
            padding: "4px 0",
            borderBottom: "1px solid #f1f5f9",
            marginBottom: 2,
          }}
        >
          {onDeleteSelected && (
            <button
              type="button"
              onClick={onDeleteSelected}
              disabled={selectedCount === 0}
              title="Xoá đối tượng chọn (Delete)"
              style={{
                width: "100%",
                height: "var(--wb-btn-h-sm, 28px)",
                background: selectedCount > 0 ? "#fef2f2" : "#f8fafc",
                color: selectedCount > 0 ? "#dc2626" : "#cbd5e1",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                cursor: selectedCount > 0 ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
              }}
            >
              <IconTrash size={13} />
            </button>
          )}

          {onUndo && (
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Hoàn tác (Ctrl+Z)"
              style={{
                width: "100%",
                height: "var(--wb-btn-h-sm, 28px)",
                background: "#f8fafc",
                color: canUndo ? "#334155" : "#cbd5e1",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                cursor: canUndo ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
              }}
            >
              <IconUndo size={13} />
            </button>
          )}

          {onRedo && (
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Làm lại (Ctrl+Shift+Z)"
              style={{
                width: "100%",
                height: "var(--wb-btn-h-sm, 28px)",
                background: "#f8fafc",
                color: canRedo ? "#334155" : "#cbd5e1",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                cursor: canRedo ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
              }}
            >
              <IconRedo size={13} />
            </button>
          )}

          {onOpenBoardManager && (
            <button
              type="button"
              data-action="open-board-manager"
              onClick={onOpenBoardManager}
              title="Quản lý các bảng vẽ & thư mục (kiểu Samsung Notes)"
              aria-label="Quản lý bảng"
              style={{
                width: "100%",
                height: "var(--wb-btn-h-sm, 28px)",
                background: "#f8fafc",
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
              }}
            >
              <Folder size={13} strokeWidth={1.75} color="#0284c7" />
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              data-action="more"
              data-action-open-settings="true"
              data-tool="settings"
              onClick={onOpenSettings}
              title="Cài đặt hệ thống & thanh công cụ"
              aria-label="Cài đặt"
              style={{
                width: "100%",
                height: "var(--wb-btn-h-sm, 28px)",
                background: "#eff6ff",
                color: "#2563eb",
                border: "1px solid #bfdbfe",
                borderRadius: 6,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
              }}
            >
              <IconSettings size={13} />
            </button>
          )}
        </div>

        {/* Command Palette Button */}
        {onOpenCommandPalette && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "4px 0",
              borderBottom: "1px solid #f1f5f9",
              marginBottom: 4,
            }}
          >
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Cửa sổ lệnh & Phím tắt"
              style={{
                width: "100%",
                minHeight: "var(--wb-btn-h-sm, 28px)",
                background: "#f8fafc",
                color: "#334155",
                border: "1px solid #e2e8f0",
                borderRadius: "var(--wb-radius-sm, 6px)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
                padding: "4px 6px",
                fontSize: "var(--wb-font-xs, 11px)",
                fontWeight: 600,
                boxSizing: "border-box",
              }}
            >
              <IconCommand size={14} style={{ flexShrink: 0 }} />
              <span style={{ whiteSpace: "nowrap" }}>Phím tắt</span>
            </button>
          </div>
        )}

        {(onOpenFeedback || onOpenFeatureGuide) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, width: "100%" }}>
            {onOpenFeatureGuide && (
              <button
                type="button"
                onClick={onOpenFeatureGuide}
                data-action="open-feature-guide"
                title="Xem mẫu giới thiệu tính năng (Cách 1 & Cách 2)"
                style={{
                  flex: "1 1 48px",
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  background: "#f0fdf4",
                  color: "#15803d",
                  border: "1px solid #bbf7d0",
                  borderRadius: "var(--wb-radius-sm, 6px)",
                  padding: "4px 4px",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  whiteSpace: "nowrap",
                  boxSizing: "border-box",
                }}
              >
                <IconGuide size={13} />
                <span>HD</span>
              </button>
            )}
            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                data-action="open-feedback"
                title="Báo lỗi hoặc góp ý cho tác giả"
                style={{
                  flex: "1 1 48px",
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  background: "#fff7ed",
                  color: "#c2410c",
                  border: "1px solid #fed7aa",
                  borderRadius: "var(--wb-radius-sm, 6px)",
                  padding: "4px 4px",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  whiteSpace: "nowrap",
                  boxSizing: "border-box",
                }}
              >
                <IconBugReport size={13} />
                <span>Báo lỗi</span>
              </button>
            )}
          </div>
        )}

        {/* Chèn PDF */}
        <button
          type="button"
          disabled={pdfImporting}
          onClick={() => pdfInputRef.current?.click()}
          title="Chèn file PDF thành các trang sổ tay"
          style={{
            width: "100%",
            minHeight: "var(--wb-btn-h-sm, 28px)",
            background: "#fff1f2",
            color: "#e11d48",
            border: "1px solid #fecdd3",
            borderRadius: "var(--wb-radius-sm, 6px)",
            padding: "5px 6px",
            fontSize: "var(--wb-font-xs, 11px)",
            fontWeight: 600,
            cursor: pdfImporting ? "wait" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            opacity: pdfImporting ? 0.6 : 1,
            boxSizing: "border-box",
          }}
        >
          <IconPdf size={14} color="#e11d48" />
          <span>{pdfImporting ? "Đang nạp..." : "Chèn PDF"}</span>
        </button>

        {(onOpenQuestionCrop || onOpenClassroomTools) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, width: "100%" }}>
            {onOpenQuestionCrop && (
              <button
                type="button"
                onClick={onOpenQuestionCrop}
                data-action="open-question-crop"
                title="Cắt câu hỏi từ PDF hoặc ảnh chụp ghim lên bảng"
                style={{
                  flex: "1 1 50px",
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  background: "#eef2ff",
                  color: "#4338ca",
                  border: "1px solid #c7d2fe",
                  borderRadius: "var(--wb-radius-sm, 6px)",
                  padding: "4px 4px",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  whiteSpace: "nowrap",
                  boxSizing: "border-box",
                }}
              >
                <IconCrop size={13} />
                <span>Cắt đề</span>
              </button>
            )}
            {onOpenClassroomTools && (
              <button
                type="button"
                onClick={onOpenClassroomTools}
                data-action="open-classroom-tools"
                title="Đồng hồ đếm ngược & Gọi tên học sinh ngẫu nhiên"
                style={{
                  flex: "1 1 50px",
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  background: "#fdf2f8",
                  color: "#be185d",
                  border: "1px solid #fbcfe8",
                  borderRadius: "var(--wb-radius-sm, 6px)",
                  padding: "4px 4px",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  whiteSpace: "nowrap",
                  boxSizing: "border-box",
                }}
              >
                <IconClassroomTimer size={13} />
                <span>Lớp học</span>
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onAddPage}
          data-wb-add-page="true"
          data-action="add-page"
          style={{
            width: "100%",
            minHeight: "var(--wb-btn-h, 32px)",
            background: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "var(--wb-radius-sm, 8px)",
            padding: "6px 8px",
            fontSize: "var(--wb-font-sm, 12px)",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            boxShadow: "0 2px 6px rgba(37,99,235,0.25)",
            boxSizing: "border-box",
          }}
        >
          <span>+</span>
          <span>Thêm trang</span>
        </button>

        {onOpenPageManager && (
          <button
            type="button"
            onClick={onOpenPageManager}
            data-wb-open-page-manager="true"
            style={{
              width: "100%",
              minHeight: "var(--wb-btn-h-sm, 28px)",
              background: "#f1f5f9",
              color: "#334155",
              border: "1px solid #cbd5e1",
              borderRadius: "var(--wb-radius-sm, 6px)",
              padding: "5px 6px",
              fontSize: "var(--wb-font-xs, 11px)",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              boxSizing: "border-box",
            }}
          >
            <Files size={13} strokeWidth={1.85} style={{ flexShrink: 0 }} />
            <span style={{ whiteSpace: "nowrap" }}>Quản lý trang</span>
          </button>
        )}
      </div>
    </aside>
  );
};
