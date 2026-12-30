"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pencil, RotateCcw, X } from "lucide-react";
import {
  COMMAND_CATEGORY_LABELS,
  type CommandCategory,
  type CommandDescriptor,
  type ShortcutMap,
  eventToShortcutCombo,
  resetAllShortcuts,
  searchCommands,
  setCommandShortcut,
} from "@/lib/canvas/commands";
import { IconCommand } from "../toolbar/ToolbarIcons";
import { CommandIcon } from "../toolbar/CommandIcons";

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  shortcutMap: ShortcutMap;
  onShortcutMapChange: (next: ShortcutMap) => void;
  onExecuteCommand: (commandId: string) => void;
  selectedCount?: number;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  ...props
}) => {
  if (!isOpen) return null;
  return <CommandPaletteBody {...props} />;
};

const CommandPaletteBody: React.FC<Omit<CommandPaletteModalProps, "isOpen">> = ({
  onClose,
  shortcutMap,
  onShortcutMapChange,
  onExecuteCommand,
  selectedCount = 0,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CommandCategory | "all">("all");
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(
    () => searchCommands(query, category, shortcutMap),
    [query, category, shortcutMap]
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Shortcut key recording listener
  useEffect(() => {
    if (!recordingId) return;

    const handleCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === "Escape") {
        setRecordingId(null);
        setNotice("Đã huỷ gán phím tắt.");
        return;
      }

      const combo = eventToShortcutCombo(e);
      if (!combo) return;

      // Guard reserved clipboard/history chords
      if (
        combo === "Ctrl+Z" ||
        combo === "Ctrl+Shift+Z" ||
        combo === "Ctrl+Y" ||
        combo === "Ctrl+C" ||
        combo === "Ctrl+X" ||
        combo === "Ctrl+V" ||
        combo === "Ctrl+A"
      ) {
        setNotice(`Phím ${combo} được dành riêng cho hệ thống.`);
        setRecordingId(null);
        return;
      }

      const { nextMap, replacedCommand } = setCommandShortcut(
        shortcutMap,
        recordingId,
        combo
      );
      onShortcutMapChange(nextMap);
      setRecordingId(null);
      if (replacedCommand) {
        setNotice(
          `Đã gán ${combo} (đã gỡ khỏi "${replacedCommand.label}").`
        );
      } else {
        setNotice(`Đã gán phím tắt ${combo}.`);
      }
      requestAnimationFrame(() => searchInputRef.current?.focus());
    };

    window.addEventListener("keydown", handleCapture, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleCapture, { capture: true });
  }, [recordingId, shortcutMap, onShortcutMapChange]);

  // Modal keyboard navigation when not recording
  useEffect(() => {
    if (recordingId) return;

    const handleNav = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightIdx((i) =>
          filtered.length > 0 ? (i + 1) % filtered.length : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightIdx((i) =>
          filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter") {
        // Only trigger Enter if search input or body is focused (not a clear/bind button)
        const activeTag = document.activeElement?.tagName.toLowerCase();
        if (activeTag === "button") return;
        const target = filtered[highlightIdx];
        if (target) {
          e.preventDefault();
          onExecuteCommand(target.id);
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleNav, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleNav, { capture: true });
  }, [
    recordingId,
    filtered,
    highlightIdx,
    onExecuteCommand,
    onClose,
  ]);

  // Keep active row scrolled into view
  useEffect(() => {
    if (!listRef.current) return;
    const item = listRef.current.querySelector<HTMLElement>(
      `[data-cmd-index="${highlightIdx}"]`
    );
    item?.scrollIntoView({ block: "nearest" });
  }, [highlightIdx]);

  const handleClearShortcut = (
    e: React.MouseEvent,
    cmd: CommandDescriptor
  ) => {
    e.stopPropagation();
    const { nextMap } = setCommandShortcut(shortcutMap, cmd.id, null);
    onShortcutMapChange(nextMap);
    setNotice(`Đã xoá phím tắt của "${cmd.label}".`);
  };

  const handleResetAll = () => {
    const defaults = resetAllShortcuts();
    onShortcutMapChange(defaults);
    setRecordingId(null);
    setNotice("Đã khôi phục toàn bộ phím tắt về mặc định.");
  };

  const categoryBadgeColor: Record<CommandCategory, { bg: string; fg: string }> = {
    tools: { bg: "#eff6ff", fg: "#1d4ed8" },
    plane: { bg: "#ecfdf5", fg: "#047857" },
    space: { bg: "#f5f3ff", fg: "#6d28d9" },
    functions: { bg: "#fff7ed", fg: "#c2410c" },
    physics: { bg: "#ecfeff", fg: "#0e7490" },
    actions: { bg: "#f1f5f9", fg: "#475569" },
  };

  return (
    <div
      data-wb-command-palette="true"
      className="wb-command-palette-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10050,
        background: "rgba(15, 23, 42, 0.38)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding:
          "max(12px, min(48px, 5dvh)) max(8px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px))",
        boxSizing: "border-box",
      }}
    >
      <style>{`
        .wb-cmd-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
          padding: var(--wb-card-pad, 14px) var(--wb-panel-pad, 18px) var(--wb-gap-sm, 6px);
          border-bottom: 1px solid #f1f5f9;
          box-sizing: border-box;
        }
        .wb-cmd-search-wrap {
          padding: var(--wb-gap-md, 10px) var(--wb-panel-pad, 18px) var(--wb-gap-sm, 6px);
          box-sizing: border-box;
        }
        .wb-cmd-search-input {
          width: 100%;
          height: var(--wb-btn-h-lg, 38px);
          padding: 0 12px;
          border-radius: var(--wb-radius-sm, 8px);
          border: 1.5px solid #cbd5e1;
          outline: none;
          font-size: var(--wb-font-md, 13.5px);
          line-height: 1.35;
          color: #0f172a;
          background: #f8fafc;
          box-sizing: border-box;
        }
        .wb-cmd-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: var(--wb-gap-sm, 6px);
          padding: 0 var(--wb-panel-pad, 18px) var(--wb-gap-md, 10px);
          border-bottom: 1px solid #e2e8f0;
          box-sizing: border-box;
        }
        .wb-cmd-tab-btn {
          flex-shrink: 0;
          white-space: nowrap;
        }
        .wb-cmd-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--wb-gap-md, 10px);
          box-sizing: border-box;
        }
        .wb-cmd-row-actions {
          display: flex;
          align-items: center;
          gap: var(--wb-gap-sm, 6px);
          flex-shrink: 0;
          flex-wrap: wrap;
        }
        .wb-cmd-title,
        .wb-cmd-desc {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .wb-cmd-footer {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: var(--wb-gap-sm, 6px);
          padding: var(--wb-gap-sm, 6px) var(--wb-panel-pad, 18px);
          border-top: 1px solid #e2e8f0;
          background: #f8fafc;
          font-size: var(--wb-font-xs, 11px);
          line-height: 1.45;
          color: #64748b;
          box-sizing: border-box;
          overflow-wrap: anywhere;
        }
        @media (max-width: 639px) {
          .wb-cmd-search-input {
            height: var(--wb-btn-h-lg, 44px);
            font-size: var(--wb-font-md, 14px);
          }
          .wb-cmd-tabs {
            flex-wrap: nowrap;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
          }
          .wb-cmd-tabs::-webkit-scrollbar {
            display: none;
          }
          .wb-cmd-row {
            flex-direction: column;
            align-items: stretch;
            gap: var(--wb-gap-sm, 6px);
          }
          .wb-cmd-row-actions {
            justify-content: flex-end;
            width: 100%;
          }
          .wb-cmd-title {
            font-size: var(--wb-font-md, 14px) !important;
            white-space: normal;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
          }
          .wb-cmd-desc {
            white-space: normal;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
          }
          .wb-cmd-footer-desktop {
            display: none;
          }
        }
        @media (max-width: 374px) {
          .wb-cmd-header {
            padding: 10px 10px 6px;
          }
          .wb-cmd-search-wrap {
            padding: 8px 10px 6px;
          }
          .wb-cmd-tabs {
            padding: 0 10px 8px;
          }
          .wb-cmd-footer {
            padding: 6px 10px;
          }
        }
        @media (min-width: 640px) and (max-width: 1024px) {
          .wb-cmd-dialog {
            max-width: min(calc(100vw - 24px), 680px) !important;
          }
        }
        @media (max-height: 780px) {
          .wb-command-palette-backdrop {
            padding-top: max(10px, env(safe-area-inset-top, 0px)) !important;
            padding-bottom: max(10px, env(safe-area-inset-bottom, 0px)) !important;
          }
          .wb-cmd-dialog {
            max-height: min(calc(100dvh - 20px), 700px) !important;
          }
          .wb-cmd-header {
            padding: 8px 14px 6px;
          }
          .wb-cmd-search-wrap {
            padding: 6px 14px 6px;
          }
          .wb-cmd-tabs {
            padding: 0 14px 6px;
          }
          .wb-cmd-footer {
            padding: 5px 14px;
          }
        }
      `}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cửa sổ lệnh và quản lý phím tắt"
        className="wb-cmd-dialog"
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "min(calc(100vw - 16px), 680px)",
          maxHeight: "min(calc(100dvh - 24px), 740px)",
          boxSizing: "border-box",
          background: "#ffffff",
          borderRadius: "var(--wb-radius-lg, 16px)",
          boxShadow:
            "0 24px 60px rgba(15, 23, 42, 0.24), 0 0 0 1px rgba(148, 163, 184, 0.22)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          fontFamily:
            'var(--font-sans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)',
        }}
      >
        {/* Top Header */}
        <div className="wb-cmd-header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--wb-gap-sm, 6px)",
              minWidth: 0,
              flex: "1 1 auto",
            }}
          >
            <span
              data-cmd-header-icon="true"
              style={{
                width: "var(--wb-btn-h-sm, 28px)",
                height: "var(--wb-btn-h-sm, 28px)",
                borderRadius: "var(--wb-radius-sm, 8px)",
                background: "#eef2ff",
                border: "1px solid #c7d2fe",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <IconCommand size={16} />
            </span>
            <span
              style={{
                fontSize: "var(--wb-font-lg, 15.5px)",
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: 1.3,
                minWidth: 0,
                overflowWrap: "anywhere",
              }}
            >
              Cửa sổ lệnh &amp; Quản lý phím tắt
            </span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--wb-gap-sm, 6px)",
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={handleResetAll}
              title="Đưa tất cả phím tắt về mặc định"
              style={{
                height: "var(--wb-btn-h-sm, 26px)",
                padding: "0 10px",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "1px solid #e2e8f0",
                background: "#f8fafc",
                color: "#475569",
                fontSize: "var(--wb-font-xs, 11px)",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <RotateCcw size={12} strokeWidth={2.2} />
              <span>Khôi phục mặc định</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              style={{
                width: "var(--wb-btn-h, 32px)",
                height: "var(--wb-btn-h, 32px)",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "none",
                background: "transparent",
                color: "#64748b",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="wb-cmd-search-wrap">
          <input
            ref={searchInputRef}
            type="text"
            className="wb-cmd-search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightIdx(0);
            }}
            aria-label="Tìm chức năng, công cụ hoặc phím tắt"
            placeholder="Tìm chức năng, công cụ hoặc phím tắt (vd: tam giac vuong, duong cao, Alt+1)..."
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="wb-cmd-tabs">
          {COMMAND_CATEGORY_LABELS.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className="wb-cmd-tab-btn"
                onClick={() => {
                  setCategory(cat.id);
                  setHighlightIdx(0);
                }}
                style={{
                  height: "var(--wb-btn-h-sm, 26px)",
                  padding: "0 11px",
                  borderRadius: 999,
                  border: active ? "1px solid #2563eb" : "1px solid #e2e8f0",
                  background: active ? "#eff6ff" : "#ffffff",
                  color: active ? "#1d4ed8" : "#475569",
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  fontWeight: active ? 600 : 500,
                  cursor: "pointer",
                  lineHeight: 1,
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Context / Status Banner */}
        {(selectedCount > 0 || notice) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--wb-gap-md, 10px)",
              padding: "var(--wb-gap-sm, 6px) var(--wb-panel-pad, 18px)",
              background: notice ? "#f0fdf4" : "#fffbeb",
              borderBottom: "1px solid #e2e8f0",
              fontSize: "var(--wb-font-sm, 12.5px)",
              lineHeight: 1.4,
              color: notice ? "#166534" : "#92400e",
              boxSizing: "border-box",
            }}
          >
            <span style={{ minWidth: 0 }}>
              {notice ??
                `Đang chọn ${selectedCount} đối tượng — các lệnh Hình phẳng tương ứng sẽ áp dụng trực tiếp.`}
            </span>
            {notice && (
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Đóng thông báo"
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#166534",
                  cursor: "pointer",
                  fontWeight: 700,
                  width: "var(--wb-btn-h-sm, 26px)",
                  height: "var(--wb-btn-h-sm, 26px)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  fontSize: "var(--wb-icon-sm, 15px)",
                }}
              >
                ×
              </button>
            )}
          </div>
        )}

        {/* Command Rows */}
        <div
          ref={listRef}
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            padding: "var(--wb-gap-sm, 6px) var(--wb-gap-md, 10px)",
            boxSizing: "border-box",
          }}
        >
          {filtered.length === 0 ? (
            <div
              style={{
                padding: "32px 16px",
                textAlign: "center",
                color: "#64748b",
                fontSize: "var(--wb-font-md, 13.5px)",
                lineHeight: 1.5,
              }}
            >
              Không tìm thấy lệnh nào khớp với &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const isHighlighted = idx === highlightIdx;
              const isRecording = recordingId === cmd.id;
              const combo = shortcutMap[cmd.id] ?? null;
              const badge = categoryBadgeColor[cmd.category];

              return (
                <div
                  key={cmd.id}
                  data-cmd-index={idx}
                  data-command-id={cmd.id}
                  className="wb-cmd-row"
                  onMouseEnter={() => setHighlightIdx(idx)}
                  onClick={() => {
                    if (isRecording) return;
                    onExecuteCommand(cmd.id);
                    onClose();
                  }}
                  style={{
                    padding: "var(--wb-gap-sm, 6px) var(--wb-gap-md, 10px)",
                    borderRadius: "var(--wb-radius-sm, 8px)",
                    background: isRecording
                      ? "#eff6ff"
                      : isHighlighted
                        ? "#f1f5f9"
                        : "transparent",
                    cursor: "pointer",
                    border: isRecording
                      ? "1px solid #60a5fa"
                      : "1px solid transparent",
                  }}
                >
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
                      data-cmd-icon={cmd.id}
                      style={{
                        width: "var(--wb-btn-h-sm, 28px)",
                        height: "var(--wb-btn-h-sm, 28px)",
                        borderRadius: "var(--wb-radius-sm, 8px)",
                        background: badge.bg,
                        color: badge.fg,
                        border: "1px solid rgba(15, 23, 42, 0.06)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        boxSizing: "border-box",
                        flexShrink: 0,
                      }}
                    >
                      <CommandIcon commandId={cmd.id} size={16} />
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        className="wb-cmd-title"
                        style={{
                          fontSize: "var(--wb-font-md, 13.5px)",
                          fontWeight: 600,
                          color: "#0f172a",
                          lineHeight: 1.35,
                        }}
                      >
                        {cmd.label}
                      </div>
                      {cmd.description && (
                        <div
                          className="wb-cmd-desc"
                          style={{
                            fontSize: "var(--wb-font-xs, 11px)",
                            color: "#64748b",
                            lineHeight: 1.4,
                          }}
                        >
                          {cmd.description}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right side: Shortcut display + Edit / Clear controls */}
                  <div
                    className="wb-cmd-row-actions"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isRecording ? (
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "var(--wb-radius-sm, 8px)",
                          background: "#2563eb",
                          color: "#ffffff",
                          fontSize: "var(--wb-font-xs, 11px)",
                          fontWeight: 600,
                          lineHeight: 1.3,
                        }}
                      >
                        Nhấn tổ hợp phím... (Esc huỷ)
                      </span>
                    ) : (
                      <>
                        {combo ? (
                          <kbd
                            style={{
                              padding: "3px 8px",
                              borderRadius: 6,
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              boxShadow: "0 1px 0 #cbd5e1",
                              color: "#1e293b",
                              fontSize: "var(--wb-font-xs, 11px)",
                              fontWeight: 600,
                              fontFamily: "ui-monospace, monospace",
                            }}
                          >
                            {combo}
                          </kbd>
                        ) : (
                          <span
                            style={{
                              fontSize: "var(--wb-font-xs, 11px)",
                              color: "#94a3b8",
                            }}
                          >
                            Chưa gán
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRecordingId(cmd.id);
                            setNotice(
                              `Đang chờ nhấn phím mới cho "${cmd.label}"...`
                            );
                          }}
                          title="Gán / đổi phím tắt"
                          style={{
                            height: "var(--wb-btn-h-sm, 26px)",
                            padding: "0 9px",
                            borderRadius: "var(--wb-radius-sm, 8px)",
                            border: "1px solid #e2e8f0",
                            background: "#ffffff",
                            color: "#475569",
                            fontSize: "var(--wb-font-xs, 11px)",
                            fontWeight: 600,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <Pencil size={11} strokeWidth={2.2} />
                          <span>Gán</span>
                        </button>

                        {combo && (
                          <button
                            type="button"
                            onClick={(e) => handleClearShortcut(e, cmd)}
                            title="Gỡ phím tắt này"
                            aria-label={`Gỡ phím tắt ${cmd.label}`}
                            style={{
                              width: "var(--wb-btn-h-sm, 26px)",
                              height: "var(--wb-btn-h-sm, 26px)",
                              borderRadius: "var(--wb-radius-sm, 8px)",
                              border: "1px solid #fee2e2",
                              background: "#fff5f5",
                              color: "#dc2626",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                              lineHeight: 1,
                            }}
                          >
                            <X size={13} strokeWidth={2.4} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="wb-cmd-footer">
          <span>
            <strong>↑↓</strong> Chọn · <strong>Enter</strong> Chạy lệnh ·{" "}
            <strong>Ctrl+K</strong> hoặc <strong>?</strong> Mở nhanh
          </span>
          <span className="wb-cmd-footer-desktop">
            Mặc định: <strong>Ctrl+Z/Y</strong> Hoàn tác ·{" "}
            <strong>Ctrl+C/X/V</strong> Chép/Cắt/Dán · <strong>Space+Kéo</strong>{" "}
            Di chuyển
          </span>
        </div>
      </div>
    </div>
  );
};
