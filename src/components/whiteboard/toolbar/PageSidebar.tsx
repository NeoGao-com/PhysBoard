"use client";

import React, { useRef, useState } from "react";
import { PageBoardConfig } from "@/lib/board/board-themes";
import { importPdfPages, ImportedPdfPage } from "@/lib/io/pdf-import";
import { IconPdf, IconTrash, IconUndo, IconRedo, IconSettings, IconCommand, IconSimLab } from "./ToolbarIcons";
import { Folder, Files, ChevronRight, ChevronLeft } from "lucide-react";

export interface PageSidebarProps {
  currentPage: number;
  totalPages: number;
  onSelectPage: (page: number) => void;
  onAddPage: () => void;
  onDeletePage?: (page: number) => void;
  onOpenPageManager?: () => void;
  onInsertPdfPages?: (pages: ImportedPdfPage[]) => void;
  onOpenSimLauncher?: () => void;
  onOpenQuestionCrop?: () => void;
  onOpenClassroomTools?: () => void;
  hasActiveSim?: boolean;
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
  onOpenPageManager,
  onInsertPdfPages,
  onOpenSimLauncher,
  onOpenQuestionCrop,
  onOpenClassroomTools,
  hasActiveSim = false,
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

  if (!isOpen) {
    return (
      <aside
        data-export-skip="true"
        data-wb-page-sidebar-collapsed="true"
        style={{
          position: "fixed",
          top: isToolbarCollapsed ? 0 : 42,
          left: 0,
          bottom: 0,
          width: 32,
          transition: "top 0.15s ease",
          background: "#f8fafc",
          borderRight: "1px solid #e2e8f0",
          zIndex: 80,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: 8,
          gap: 12,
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
            borderRadius: 4,
            width: 26,
            height: 30,
            fontSize: 10,
            color: "#475569",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 0,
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
            paddingTop: 2,
          }}
        >
          <Files size={14} strokeWidth={1.85} color="#475569" />
          <div
            style={{
              width: 18,
              height: 116,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "visible",
            }}
          >
            <span
              style={{
                display: "inline-block",
                transform: "rotate(90deg)",
                transformOrigin: "center",
                whiteSpace: "nowrap",
                fontFamily: "inherit",
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: "0.05em",
                color: "#475569",
                lineHeight: 1,
              }}
            >
              SỔ TAY ({currentPage}/{totalPages})
            </span>
          </div>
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
              marginBottom: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 6,
              width: 26,
              height: 30,
              color: "#0f172a",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
            }}
          >
            <Folder size={14} strokeWidth={1.75} color="#0284c7" />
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
              marginBottom: 8,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 4,
              width: 26,
              height: 30,
              fontSize: 11,
              color: "#2563eb",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
            }}
          >
            <IconSettings size={12} />
          </button>
        )}
      </aside>
    );
  }

  return (
    <aside
      data-export-skip="true"
      data-wb-page-sidebar="true"
      style={{
        position: "fixed",
        top: isToolbarCollapsed ? 0 : 42,
        left: 0,
        bottom: 0,
        width: 140,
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
      {/* Sidebar Header */}
      <div
        style={{
          height: 36,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 10px",
          borderBottom: "1px solid #e2e8f0",
          background: "#f8fafc",
          color: "#475569",
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.05em",
            color: "#0f172a",
            whiteSpace: "nowrap",
          }}
        >
          SỔ TAY ({totalPages})
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {onOpenPageManager && (
            <button
              type="button"
              onClick={onOpenPageManager}
              title="Mở trình quản lý trang (chọn nhiều trang, xóa hàng loạt)"
              style={{
                background: "transparent",
                border: "none",
                color: "#2563eb",
                fontSize: 14,
                cursor: "pointer",
                padding: 2,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Files size={14} strokeWidth={1.85} />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOpen}
            title="Thu gọn thanh trang"
            style={{
              background: "transparent",
              border: "none",
              color: "#64748b",
              fontSize: 15,
              cursor: "pointer",
              padding: 2,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ChevronLeft size={15} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* Pages Vertical Thumbnails List */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "10px 8px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {pages.map((p) => {
          const isCur = p === currentPage;
          return (
            <div
              key={p}
              onClick={() => onSelectPage(p)}
              data-page-index={p}
              data-active={isCur ? "true" : "false"}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                cursor: "pointer",
                position: "relative",
              }}
            >
              {/* Page Number Badge */}
              <div
                style={{
                  alignSelf: "flex-start",
                  fontSize: 11,
                  fontWeight: 700,
                  color: isCur ? "#0284c7" : "#64748b",
                  marginBottom: 3,
                  marginLeft: 4,
                }}
              >
                {p}
              </div>

              {/* Thumbnail Card (Scribble Ink styled sheet) */}
              <div
                style={{
                  width: 104,
                  height: 136,
                  borderRadius: 4,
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
                    width: 104,
                    padding: "4px 6px",
                    borderRadius: 6,
                    fontSize: 11,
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
                    right: 4,
                    background: "rgba(15,23,42,0.65)",
                    color: "#f87171",
                    border: "none",
                    borderRadius: 999,
                    width: 22,
                    height: 22,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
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
        style={{
          padding: 8,
          borderTop: "1px solid #e2e8f0",
          background: "#ffffff",
          display: "flex",
          flexDirection: "column",
          gap: 6,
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
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 4,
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
                flex: 1,
                height: 28,
                background: selectedCount > 0 ? "#fef2f2" : "#f8fafc",
                color: selectedCount > 0 ? "#dc2626" : "#cbd5e1",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                cursor: selectedCount > 0 ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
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
                flex: 1,
                height: 28,
                background: "#f8fafc",
                color: canUndo ? "#334155" : "#cbd5e1",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                cursor: canUndo ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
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
                flex: 1,
                height: 28,
                background: "#f8fafc",
                color: canRedo ? "#334155" : "#cbd5e1",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                cursor: canRedo ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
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
                flex: 1,
                height: 28,
                background: "#f8fafc",
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Folder size={14} strokeWidth={1.75} color="#0284c7" />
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
                flex: 1,
                height: 28,
                background: "#eff6ff",
                color: "#2563eb",
                border: "1px solid #bfdbfe",
                borderRadius: 6,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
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
                height: 28,
                background: "#f8fafc",
                color: "#334155",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              <IconCommand size={13} />
              <span>Phím tắt &amp; Lệnh</span>
            </button>
          </div>
        )}

        {(onOpenFeedback || onOpenFeatureGuide) && (
          <div style={{ display: "flex", gap: 4, width: "100%" }}>
            {onOpenFeatureGuide && (
              <button
                type="button"
                onClick={onOpenFeatureGuide}
                data-action="open-feature-guide"
                title="Xem mẫu giới thiệu tính năng (Cách 1 & Cách 2)"
                style={{
                  flex: 1,
                  background: "#f0fdf4",
                  color: "#15803d",
                  border: "1px solid #bbf7d0",
                  borderRadius: 6,
                  padding: "5px 2px",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                }}
              >
                <span>🎓</span>
                <span>Hướng dẫn</span>
              </button>
            )}
            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                data-action="open-feedback"
                title="Báo lỗi hoặc góp ý cho tác giả"
                style={{
                  flex: 1,
                  background: "#fff7ed",
                  color: "#c2410c",
                  border: "1px solid #fed7aa",
                  borderRadius: 6,
                  padding: "5px 2px",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                }}
              >
                <span>🐛</span>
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
            background: "#fff1f2",
            color: "#e11d48",
            border: "1px solid #fecdd3",
            borderRadius: 6,
            padding: "6px 0",
            fontSize: 11.5,
            fontWeight: 600,
            cursor: pdfImporting ? "wait" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            opacity: pdfImporting ? 0.6 : 1,
          }}
        >
          <IconPdf size={13} color="#e11d48" />
          <span>{pdfImporting ? "Đang nạp..." : "Chèn PDF"}</span>
        </button>

        {onOpenSimLauncher && (
          <button
            type="button"
            onClick={onOpenSimLauncher}
            data-action="open-sim-launcher-sidebar"
            title="Mở thư viện thí nghiệm PhET Online & File HTML Offline"
            style={{
              width: "100%",
              background: hasActiveSim ? "#ecfdf5" : "#f0fdfa",
              color: hasActiveSim ? "#047857" : "#0f766e",
              border: `1px solid ${hasActiveSim ? "#6ee7b7" : "#99f6e4"}`,
              borderRadius: 6,
              padding: "6px 0",
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
            }}
          >
            <IconSimLab size={14} />
            <span>{hasActiveSim ? "Thí nghiệm ●" : "Thí nghiệm"}</span>
          </button>
        )}

        {(onOpenQuestionCrop || onOpenClassroomTools) && (
          <div style={{ display: "flex", gap: 4, width: "100%" }}>
            {onOpenQuestionCrop && (
              <button
                type="button"
                onClick={onOpenQuestionCrop}
                data-action="open-question-crop"
                title="Cắt câu hỏi từ PDF hoặc ảnh chụp ghim lên bảng"
                style={{
                  flex: 1,
                  background: "#eef2ff",
                  color: "#4338ca",
                  border: "1px solid #c7d2fe",
                  borderRadius: 6,
                  padding: "5px 2px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                }}
              >
                <span>✂</span>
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
                  flex: 1,
                  background: "#fdf2f8",
                  color: "#be185d",
                  border: "1px solid #fbcfe8",
                  borderRadius: 6,
                  padding: "5px 2px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                }}
              >
                <span>⏱</span>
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
            background: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: 6,
            padding: "7px 0",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            boxShadow: "0 2px 6px rgba(37,99,235,0.25)",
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
              background: "#f1f5f9",
              color: "#334155",
              border: "1px solid #cbd5e1",
              borderRadius: 6,
              padding: "6px 0",
              fontSize: 11.5,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
            }}
          >
            <Files size={13} strokeWidth={1.85} />
            <span>Quản lý trang</span>
          </button>
        )}
      </div>
    </aside>
  );
};
