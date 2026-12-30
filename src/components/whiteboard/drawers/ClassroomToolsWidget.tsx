"use client";

import React, { useEffect, useRef, useState } from "react";

export interface ClassroomToolsWidgetProps {
  open: boolean;
  onClose: () => void;
}

const STUDENTS_STORAGE_KEY = "physboard_classroom_students_v1";

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  } catch {
    // Ignore audio restrictions
  }
}

function loadSavedStudents(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.localStorage.getItem(STUDENTS_STORAGE_KEY) ||
      "Nguyễn Minh An\nTrần Gia Bảo\nLê Thảo Chi\nPhạm Đức Duy\nHoàng Khánh Linh"
    );
  } catch {
    return "";
  }
}

export const ClassroomToolsWidget: React.FC<ClassroomToolsWidgetProps> = ({
  open,
  onClose,
}) => {
  const [tab, setTab] = useState<"timer" | "picker">("timer");

  // Countdown state
  const [durationSec, setDurationSec] = useState(300); // 5 min default
  const [remainingSec, setRemainingSec] = useState(300);
  const [running, setRunning] = useState(false);
  const [customMinInput, setCustomMinInput] = useState("5");
  const [customSecInput, setCustomSecInput] = useState("00");

  const applyCustomDuration = (rawMin: string, rawSec: string) => {
    const m = Math.max(0, Math.min(180, parseInt(rawMin || "0", 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(rawSec || "0", 10) || 0));
    const total = Math.max(1, Math.min(180 * 60, m * 60 + s));
    const normM = Math.floor(total / 60);
    const normS = total % 60;
    setRunning(false);
    setDurationSec(total);
    setRemainingSec(total);
    setCustomMinInput(String(normM));
    setCustomSecInput(String(normS).padStart(2, "0"));
  };

  // Random student picker state
  const [studentsRaw, setStudentsRaw] = useState<string>(() => loadSavedStudents());
  const [noRepeat, setNoRepeat] = useState(true);
  const [calledNames, setCalledNames] = useState<string[]>([]);
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  // Dragging state
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== "undefined" && window.innerWidth < 640 ? 8 : 20,
    y: 74,
  }));
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    const clampToViewport = () => {
      const w = widgetRef.current?.offsetWidth || Math.min(320, window.innerWidth - 16);
      const h = widgetRef.current?.offsetHeight || 220;
      setPos((prev) => ({
        x: Math.max(8, Math.min(Math.max(8, window.innerWidth - w - 8), prev.x)),
        y: Math.max(52, Math.min(Math.max(52, window.innerHeight - h - 8), prev.y)),
      }));
    };
    window.addEventListener("resize", clampToViewport);
    return () => window.removeEventListener("resize", clampToViewport);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const studentsList = studentsRaw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const handleSaveStudents = (val: string) => {
    setStudentsRaw(val);
    try {
      window.localStorage.setItem(STUDENTS_STORAGE_KEY, val);
    } catch {
      // Ignore
    }
  };

  const handlePickRandom = () => {
    if (studentsList.length === 0 || picking) return;
    let pool = noRepeat
      ? studentsList.filter((name) => !calledNames.includes(name))
      : studentsList;
    if (pool.length === 0) {
      setCalledNames([]);
      pool = studentsList;
    }

    setPicking(true);
    let ticks = 0;
    const maxTicks = 12;
    const roll = window.setInterval(() => {
      ticks++;
      const preview = pool[Math.floor(Math.random() * pool.length)];
      setPickedName(preview);
      if (ticks >= maxTicks) {
        window.clearInterval(roll);
        const finalPick = pool[Math.floor(Math.random() * pool.length)];
        setPickedName(finalPick);
        if (noRepeat) {
          setCalledNames((prev) => [...prev, finalPick]);
        }
        setPicking(false);
        playChime();
      }
    }, 65);
  };

  if (!open) return null;

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const pct = durationSec > 0 ? Math.round((remainingSec / durationSec) * 100) : 0;

  return (
    <div
      ref={widgetRef}
      data-testid="classroom-tools-widget"
      data-export-skip="true"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        right: pos.x,
        top: pos.y,
        width: "min(calc(100vw - 16px), 320px)",
        maxWidth: "min(calc(100vw - 16px), 320px)",
        maxHeight: "min(calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)), 640px)",
        boxSizing: "border-box",
        zIndex: 95,
        borderRadius: "var(--wb-radius-lg, 16px)",
        background: "rgba(255, 255, 255, 0.96)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        border: "1.5px solid #e0e7ff",
        boxShadow: "0 16px 38px rgba(99, 102, 241, 0.18), 0 4px 12px rgba(15, 23, 42, 0.08)",
        fontFamily: 'var(--font-anime, "Comfortaa", "Nunito", system-ui, sans-serif)',
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <style>{`
        @media (max-height: 780px) {
          [data-testid="classroom-tools-widget"] [data-testid="timer-display"] {
            font-size: clamp(28px, 6vw, 34px) !important;
          }
          [data-testid="classroom-tools-widget"] .wb-cw-body {
            padding: 8px 10px 10px !important;
          }
        }
        @media (max-width: 374px) {
          [data-testid="classroom-tools-widget"] .wb-cw-body {
            padding: 8px !important;
          }
        }
      `}</style>
      {/* Draggable Header */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          const w = widgetRef.current?.offsetWidth || Math.min(320, window.innerWidth - 16);
          const h = widgetRef.current?.offsetHeight || 220;
          setPos({
            x: Math.max(8, Math.min(Math.max(8, window.innerWidth - w - 8), dragRef.current.origX - dx)),
            y: Math.max(48, Math.min(Math.max(48, window.innerHeight - h - 8), dragRef.current.origY + dy)),
          });
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        style={{
          padding: "var(--wb-gap-md, 10px) var(--wb-card-pad, 14px)",
          background: "linear-gradient(135deg, #eef2ff 0%, #fdf2f8 100%)",
          borderBottom: "1px solid #e0e7ff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--wb-gap-sm, 6px)",
          cursor: "grab",
          userSelect: "none",
          touchAction: "none",
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: "var(--wb-font-md, 13.5px)", fontWeight: 800, color: "#312e81" }}>
          ⏱ Công cụ Lớp học
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng công cụ lớp học"
          style={{
            minWidth: "var(--wb-btn-h-sm, 26px)",
            minHeight: "var(--wb-btn-h-sm, 26px)",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            color: "#475569",
            fontWeight: 700,
            cursor: "pointer",
            fontSize: "var(--wb-font-sm, 12.5px)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ✕
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "var(--wb-gap-sm, 6px)", padding: "var(--wb-gap-sm, 6px) var(--wb-card-pad, 14px) 4px", flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => setTab("timer")}
          style={{
            flex: 1,
            minHeight: "var(--wb-btn-h, 32px)",
            padding: "4px 8px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: tab === "timer" ? "1px solid #6366f1" : "1px solid #e2e8f0",
            background: tab === "timer" ? "#eef2ff" : "#f8fafc",
            color: tab === "timer" ? "#4338ca" : "#475569",
            fontSize: "var(--wb-font-sm, 12.5px)",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          ⏱ Đếm ngược
        </button>
        <button
          type="button"
          onClick={() => setTab("picker")}
          style={{
            flex: 1,
            minHeight: "var(--wb-btn-h, 32px)",
            padding: "4px 8px",
            borderRadius: "var(--wb-radius-sm, 8px)",
            border: tab === "picker" ? "1px solid #ec4899" : "1px solid #e2e8f0",
            background: tab === "picker" ? "#fdf2f8" : "#f8fafc",
            color: tab === "picker" ? "#be185d" : "#475569",
            fontSize: "var(--wb-font-sm, 12.5px)",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          🎲 Gọi tên ({studentsList.length})
        </button>
      </div>

      {/* Body */}
      <div className="wb-cw-body" style={{ flex: 1, minHeight: 0, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "var(--wb-gap-md, 10px) var(--wb-card-pad, 14px) var(--wb-card-pad, 14px)" }}>
        {tab === "timer" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-md, 10px)" }}>
            <div
              style={{
                textAlign: "center",
                padding: "var(--wb-card-pad, 14px) 8px",
                borderRadius: "var(--wb-radius-md, 12px)",
                background: remainingSec === 0 ? "#fef2f2" : "#f8fafc",
                border: `1.5px solid ${remainingSec === 0 ? "#fca5a5" : "#e2e8f0"}`,
              }}
            >
              <div
                data-testid="timer-display"
                style={{
                  fontSize: "clamp(32px, 8vw, 40px)",
                  fontWeight: 800,
                  letterSpacing: "0.04em",
                  color: remainingSec === 0 ? "#dc2626" : running ? "#2563eb" : "#0f172a",
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1.1,
                }}
              >
                {timeStr}
              </div>
              <div
                style={{
                  marginTop: 8,
                  height: 6,
                  borderRadius: 999,
                  background: "#e2e8f0",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    background:
                      remainingSec <= 15
                        ? "#ef4444"
                        : "linear-gradient(90deg, #38bdf8, #6366f1)",
                    transition: "width 0.4s linear",
                  }}
                />
              </div>
            </div>

            {/* Quick presets */}
            <div style={{ display: "flex", gap: "var(--wb-gap-sm, 6px)", justifyContent: "center", flexWrap: "wrap" }}>
              {[1, 3, 5, 10, 15].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setDurationSec(m * 60);
                    setRemainingSec(m * 60);
                    setCustomMinInput(String(m));
                    setCustomSecInput("00");
                  }}
                  style={{
                    minHeight: "var(--wb-btn-h-sm, 26px)",
                    padding: "4px 10px",
                    borderRadius: 999,
                    border: durationSec === m * 60 ? "1px solid #6366f1" : "1px solid #cbd5e1",
                    background: durationSec === m * 60 ? "#eef2ff" : "#ffffff",
                    color: durationSec === m * 60 ? "#4338ca" : "#475569",
                    fontSize: "var(--wb-font-xs, 11px)",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {m}p
                </button>
              ))}
            </div>

            {/* Custom time input (minutes : seconds) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: 5,
                padding: "6px 8px",
                borderRadius: "var(--wb-radius-sm, 8px)",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <span style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 600, color: "#64748b" }}>Tuỳ chỉnh:</span>
              <input
                type="number"
                data-testid="timer-custom-min"
                min={0}
                max={180}
                aria-label="Số phút"
                value={customMinInput}
                onChange={(e) => setCustomMinInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyCustomDuration(customMinInput, customSecInput);
                }}
                style={{
                  width: 48,
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  textAlign: "center",
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  fontWeight: 700,
                  color: "#0f172a",
                  fontVariantNumeric: "tabular-nums",
                  boxSizing: "border-box",
                }}
              />
              <span style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 700, color: "#475569" }}>p :</span>
              <input
                type="number"
                data-testid="timer-custom-sec"
                min={0}
                max={59}
                aria-label="Số giây"
                value={customSecInput}
                onChange={(e) => setCustomSecInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyCustomDuration(customMinInput, customSecInput);
                }}
                style={{
                  width: 48,
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  textAlign: "center",
                  fontSize: "var(--wb-font-sm, 12.5px)",
                  fontWeight: 700,
                  color: "#0f172a",
                  fontVariantNumeric: "tabular-nums",
                  boxSizing: "border-box",
                }}
              />
              <span style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 700, color: "#475569" }}>s</span>
              <button
                type="button"
                data-testid="timer-custom-apply"
                onClick={() => applyCustomDuration(customMinInput, customSecInput)}
                style={{
                  minHeight: "var(--wb-btn-h-sm, 26px)",
                  padding: "0 10px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #c7d2fe",
                  background: "#eef2ff",
                  color: "#4338ca",
                  fontSize: "var(--wb-font-xs, 11px)",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Đặt
              </button>
            </div>

            {/* Controls */}
            <div style={{ display: "flex", gap: "var(--wb-gap-sm, 6px)" }}>
              <button
                type="button"
                onClick={() => {
                  if (remainingSec === 0) {
                    setRemainingSec(durationSec);
                    setRunning(true);
                  } else {
                    setRunning((r) => !r);
                  }
                }}
                style={{
                  flex: 1,
                  minHeight: "var(--wb-btn-h-lg, 38px)",
                  padding: "0 12px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "none",
                  background: running
                    ? "linear-gradient(135deg, #f59e0b, #d97706)"
                    : "linear-gradient(135deg, #2563eb, #4f46e5)",
                  color: "#ffffff",
                  fontSize: "var(--wb-font-md, 13.5px)",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {running ? "⏸ Tạm dừng" : remainingSec === 0 ? "▶ Chạy lại" : "▶ Bắt đầu"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setRemainingSec(durationSec);
                }}
                style={{
                  minWidth: "var(--wb-btn-h-lg, 38px)",
                  minHeight: "var(--wb-btn-h-lg, 38px)",
                  padding: "0 12px",
                  borderRadius: "var(--wb-radius-sm, 8px)",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#334155",
                  fontSize: "var(--wb-font-md, 13.5px)",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ↺
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--wb-gap-sm, 6px)" }}>
            {pickedName && (
              <div
                style={{
                  padding: "var(--wb-card-pad, 14px)",
                  borderRadius: "var(--wb-radius-md, 12px)",
                  background: "linear-gradient(135deg, #fdf2f8, #eef2ff)",
                  border: "1.5px solid #f472b6",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "var(--wb-font-xs, 11px)", fontWeight: 700, color: "#9d174d" }}>
                  {picking ? "Đang chọn ngẫu nhiên..." : "🎉 Mời bạn:"}
                </div>
                <div style={{ fontSize: "var(--wb-font-xl, 18px)", fontWeight: 800, color: "#1e1b4b", marginTop: 2, wordBreak: "break-word" }}>
                  {pickedName}
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={studentsList.length === 0 || picking}
              onClick={handlePickRandom}
              style={{
                width: "100%",
                minHeight: "var(--wb-btn-h-lg, 38px)",
                padding: "0 12px",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "none",
                background:
                  studentsList.length === 0
                    ? "#cbd5e1"
                    : "linear-gradient(135deg, #ec4899, #8b5cf6)",
                color: "#ffffff",
                fontSize: "var(--wb-font-md, 13.5px)",
                fontWeight: 700,
                cursor: studentsList.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              {picking ? "🎲 Đang quay..." : "🎲 Gọi tên ngẫu nhiên"}
            </button>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "var(--wb-font-xs, 11px)", color: "#475569", gap: 6, flexWrap: "wrap" }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={noRepeat}
                  onChange={(e) => setNoRepeat(e.target.checked)}
                  style={{ accentColor: "#ec4899" }}
                />
                <span>Không gọi trùng ({calledNames.length}/{studentsList.length})</span>
              </label>
              {calledNames.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCalledNames([])}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#2563eb",
                    fontSize: "var(--wb-font-xs, 11px)",
                    fontWeight: 700,
                    cursor: "pointer",
                    minHeight: "var(--wb-btn-h-sm, 26px)",
                    padding: "0 4px",
                  }}
                >
                  Đặt lại
                </button>
              )}
            </div>

            <textarea
              value={studentsRaw}
              onChange={(e) => handleSaveStudents(e.target.value)}
              rows={5}
              placeholder="Nhập danh sách học sinh (mỗi dòng 1 tên)..."
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "8px 10px",
                borderRadius: "var(--wb-radius-sm, 8px)",
                border: "1px solid #cbd5e1",
                fontSize: "var(--wb-font-sm, 12.5px)",
                color: "#0f172a",
                resize: "vertical",
                fontFamily: "inherit",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
