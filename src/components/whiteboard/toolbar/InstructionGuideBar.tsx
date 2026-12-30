"use client";

import React, { useState } from "react";
import { ToolGuideInfo } from "@/lib/content/tool-guides";

export interface InstructionGuideBarProps {
  guide: ToolGuideInfo;
  enabled: boolean;
  onToggleEnabled: () => void;
  isSidebarOpen?: boolean;
  isPortrait?: boolean;
  hasActiveStatusHint?: boolean;
  onClearStatusHint?: () => void;
}

export const InstructionGuideBar: React.FC<InstructionGuideBarProps> = ({
  guide,
  enabled,
  onToggleEnabled,
  isSidebarOpen = false,
  isPortrait = false,
  hasActiveStatusHint = false,
  onClearStatusHint,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (!enabled && !hasActiveStatusHint) return null;

  const sidebarOffset = isSidebarOpen
    ? "var(--wb-sidebar-w, 144px)"
    : "var(--wb-sidebar-collapsed-w, 28px)";
  const hideBulb = isPortrait && isSidebarOpen;

  return (
    <aside
      data-wb-instruction-guide="true"
      data-export-skip="true"
      className="wb-instruction-guide"
      role="region"
      aria-label="Chỉ dẫn sử dụng chức năng"
      style={{
        position: "fixed",
        top: 52,
        left: `calc(50% + (${sidebarOffset}) / 2)`,
        transform: "translateX(-50%)",
        zIndex: 65,
        display: "inline-flex",
        alignItems: "center",
        boxSizing: "border-box",
        maxWidth: `min(calc(100vw - (${sidebarOffset}) - 12px), 860px)`,
        background: "rgba(255, 255, 255, 0.96)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: "1px solid rgba(203, 213, 225, 0.9)",
        borderRadius: 999,
        boxShadow: "0 4px 20px rgba(15, 23, 42, 0.09), 0 1px 3px rgba(0, 0, 0, 0.04)",
        padding: isCollapsed
          ? "4px 6px 4px 8px"
          : isPortrait
            ? "4px 6px 4px 7px"
            : "5px 10px 5px 12px",
        gap: isPortrait ? 5 : 8,
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: isPortrait ? "var(--wb-font-xs, 11px)" : "var(--wb-font-sm, 12.5px)",
        color: "#1e293b",
        userSelect: "none",
        pointerEvents: "auto",
        transition: "all 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <style>{`
        @media (max-width: 374px) {
          .wb-instruction-guide { padding: 3px 5px !important; gap: 4px !important; }
          .wb-instruction-guide button { min-width: 22px !important; min-height: 22px !important; padding: 1px 4px !important; }
        }
        @media (max-height: 780px) {
          .wb-instruction-guide { padding-top: 3px !important; padding-bottom: 3px !important; }
        }
      `}</style>
      {/* Bulb Indicator */}
      {!hideBulb && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: isPortrait ? 20 : 24,
            height: isPortrait ? 20 : 24,
            borderRadius: 999,
            background: "#fef3c7",
            color: "#d97706",
            fontSize: isPortrait ? 11 : 12,
            flexShrink: 0,
            boxShadow: "0 0 6px rgba(245, 158, 11, 0.3)",
          }}
          title="Chỉ dẫn sử dụng chức năng"
        >
          💡
        </div>
      )}

      {/* Tool Badge */}
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 3,
          background: "#eff6ff",
          color: "#1d4ed8",
          border: "1px solid #bfdbfe",
          borderRadius: 999,
          padding: hideBulb ? "1px 6px" : "2px 8px",
          fontWeight: 700,
          fontSize: hideBulb ? 10.5 : "var(--wb-font-xs, 11px)",
          flexShrink: 0,
          whiteSpace: "nowrap",
          letterSpacing: "0.01em",
        }}
      >
        <span>{guide.icon}</span>
        <span>{guide.badge || guide.title}</span>
      </span>

      {/* Instruction Text */}
      {!isCollapsed && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
            flex: "1 1 auto",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          <span
            style={{
              fontWeight: 500,
              color: "#334155",
              lineHeight: 1.3,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {guide.desc}
          </span>

          {guide.shortcut && !isPortrait && (
            <span
              style={{
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                borderRadius: 4,
                padding: "1px 5px",
                fontSize: "var(--wb-font-xs, 11px)",
                fontWeight: 600,
                color: "#64748b",
                fontFamily: "monospace",
                flexShrink: 0,
              }}
              title="Phím tắt kích hoạt nhanh"
            >
              {guide.shortcut}
            </span>
          )}
        </div>
      )}

      {/* Collapse / Expand Toggle */}
      <button
        type="button"
        onClick={() => setIsCollapsed((v) => !v)}
        title={isCollapsed ? "Mở rộng nội dung chỉ dẫn" : "Thu gọn bớt dòng chỉ dẫn"}
        style={{
          border: "none",
          background: "transparent",
          color: "#94a3b8",
          cursor: "pointer",
          minWidth: "var(--wb-btn-h-sm, 26px)",
          minHeight: "var(--wb-btn-h-sm, 26px)",
          padding: "2px 4px",
          borderRadius: 999,
          fontSize: "var(--wb-font-xs, 11px)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {isCollapsed ? "▾" : "▴"}
      </button>

      {/* Abort Active Construction Step Button */}
      {hasActiveStatusHint && onClearStatusHint && (
        <button
          type="button"
          onClick={onClearStatusHint}
          title="Hủy thao tác dựng hình đang thực hiện"
          style={{
            border: "none",
            background: "#fee2e2",
            color: "#b91c1c",
            cursor: "pointer",
            minHeight: "var(--wb-btn-h-sm, 26px)",
            padding: "2px 8px",
            borderRadius: 999,
            fontSize: "var(--wb-font-xs, 11px)",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
            whiteSpace: "nowrap",
            flexShrink: 0,
            transition: "all 0.15s ease",
          }}
        >
          <span>✕</span>
          {!isPortrait && <span>Hủy bước</span>}
        </button>
      )}

      {/* Close / Turn Off Button */}
      {enabled && (
        <button
          type="button"
          onClick={onToggleEnabled}
          title="Tắt dòng chỉ dẫn (bạn có thể bật lại trong Cài đặt hệ thống bất cứ lúc nào)"
          style={{
            border: "none",
            background: "#f1f5f9",
            color: "#64748b",
            cursor: "pointer",
            minHeight: "var(--wb-btn-h-sm, 26px)",
            padding: "2px 8px",
            borderRadius: 999,
            fontSize: "var(--wb-font-xs, 11px)",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: 3,
            whiteSpace: "nowrap",
            flexShrink: 0,
            transition: "all 0.15s ease",
          }}
        >
          <span>✕</span>
          {!isPortrait && <span>Tắt</span>}
        </button>
      )}
    </aside>
  );
};
