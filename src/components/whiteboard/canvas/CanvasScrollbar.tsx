"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { ViewportTransform } from "@/lib/canvas/coordinates";

interface CanvasScrollbarProps {
  viewport: ViewportTransform;
  setViewport: React.Dispatch<React.SetStateAction<ViewportTransform>>;
  containerRef: RefObject<Element | null>;
  isA4: boolean;
  totalPages: number;
  currentPage: number;
  pageHeightWorld?: number;
  pageGapWorld?: number;
  contentBoundsY?: { minY: number; maxY: number } | null;
  isPortrait?: boolean;
  isToolbarCollapsed?: boolean;
}

interface DragSession {
  pointerId: number;
  startClientY: number;
  startThumbTop: number;
  maxTy: number;
  minTy: number;
  scrollRange: number;
  thumbH: number;
  maxThumbTop: number;
  pendingThumbTop: number;
  pendingTy: number;
}

interface DragVisualState {
  thumbTop: number;
  thumbH: number;
  progress: number;
  ty: number;
}

export function CanvasScrollbar({
  viewport,
  setViewport,
  containerRef,
  isA4,
  totalPages,
  currentPage: _currentPage,
  pageHeightWorld = 24.04,
  pageGapWorld = 0.8,
  contentBoundsY = null,
  isPortrait = false,
  isToolbarCollapsed = false,
}: CanvasScrollbarProps) {
  void _currentPage;
  const trackElRef = useRef<HTMLDivElement | null>(null);
  const [trackEl, setTrackEl] = useState<HTMLDivElement | null>(null);
  const setTrackRef = useCallback((el: HTMLDivElement | null) => {
    trackElRef.current = el;
    setTrackEl(el);
  }, []);

  const [trackHeight, setTrackHeight] = useState(0);
  const [viewHeight, setViewHeight] = useState(800);
  const [isDragging, setIsDragging] = useState(false);
  const [dragVisual, setDragVisual] = useState<DragVisualState | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isScrollingRecent, setIsScrollingRecent] = useState(false);

  const dragStateRef = useRef<DragSession | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const prevTyRef = useRef(viewport.ty);

  // Measure viewport container height reliably (using getBoundingClientRect because SVGSVGElement.clientHeight is 0)
  useEffect(() => {
    const contEl = containerRef.current;
    const measureContainer = () => {
      const rectH = contEl?.getBoundingClientRect().height || 0;
      const nextViewH = rectH > 0 ? rectH : typeof window !== "undefined" ? window.innerHeight : 800;
      setViewHeight((prev) => (Math.abs(prev - nextViewH) > 0.5 ? nextViewH : prev));
    };
    const raf = window.requestAnimationFrame(measureContainer);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && contEl) {
      ro = new ResizeObserver(measureContainer);
      ro.observe(contEl);
    }
    window.addEventListener("resize", measureContainer);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", measureContainer);
    };
  }, [containerRef]);

  // Measure track height dynamically whenever the track mounts or toolbar/orientation changes
  useEffect(() => {
    if (!trackEl) return;
    const measureTrack = () => {
      const nextH = trackEl.getBoundingClientRect().height;
      if (nextH > 0) {
        setTrackHeight((prev) => (Math.abs(prev - nextH) > 0.5 ? nextH : prev));
      }
    };
    const raf = window.requestAnimationFrame(measureTrack);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measureTrack);
      ro.observe(trackEl);
    }
    window.addEventListener("resize", measureTrack);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", measureTrack);
    };
  }, [trackEl, isToolbarCollapsed, isPortrait]);

  // Briefly highlight scrollbar whenever viewport.ty changes outside of active drag
  useEffect(() => {
    if (isDragging) {
      prevTyRef.current = viewport.ty;
      return;
    }
    if (Math.abs(viewport.ty - prevTyRef.current) > 0.5) {
      prevTyRef.current = viewport.ty;
      const showRaf = window.requestAnimationFrame(() => setIsScrollingRecent(true));
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      scrollTimerRef.current = window.setTimeout(() => {
        setIsScrollingRecent(false);
      }, 1300);
      return () => window.cancelAnimationFrame(showRaf);
    }
  }, [viewport.ty, isDragging]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const topOffset = isToolbarCollapsed ? 14 : isPortrait ? 64 : 68;
  const bottomOffset = isPortrait ? 92 : 64;

  const metrics = useMemo(() => {
    const viewH = Math.max(100, viewHeight);

    let maxTy = 0;
    let minTy = 0;
    let totalHPx = viewH;

    if (isA4) {
      const pStep = pageHeightWorld + pageGapWorld;
      const count = Math.max(1, totalPages);
      const totalH = (count - 1) * pStep + pageHeightWorld;
      totalHPx = totalH * viewport.scale;
      maxTy = 0;
      minTy = Math.min(0, viewH - totalHPx);
    } else if (contentBoundsY) {
      // Infinite canvas uses Cartesian Y-UP world coordinates (screenY = ty - worldY * scale).
      // Uppermost world content has the largest worldY (maxY); bottommost has smallest worldY (minY).
      const safeScale = Math.max(10, viewport.scale);
      const padWorld = Math.max(4, (viewH * 0.45) / safeScale);
      const worldTopY = contentBoundsY.maxY + padWorld;
      const worldBottomY = contentBoundsY.minY - padWorld;
      const maxTyFromContent = worldTopY * viewport.scale;
      const minTyFromContent = viewH + worldBottomY * viewport.scale;
      maxTy = Math.max(maxTyFromContent, viewport.ty);
      minTy = Math.min(minTyFromContent, viewport.ty);
      totalHPx = Math.max(viewH, maxTy - minTy + viewH);
    }

    const scrollRange = Math.max(0, maxTy - minTy);
    const progress =
      scrollRange > 0
        ? Math.max(0, Math.min(1, (maxTy - viewport.ty) / scrollRange))
        : 0;
    const fallbackTrackH = viewH - topOffset - bottomOffset;
    const effectiveTrackH = Math.max(80, trackHeight > 0 ? trackHeight : fallbackTrackH);
    const visibleRatio = Math.min(1, viewH / Math.max(viewH + 1, totalHPx));
    const thumbH = Math.max(
      44,
      Math.min(effectiveTrackH - 8, Math.round(effectiveTrackH * visibleRatio))
    );
    const maxThumbTop = Math.max(1, effectiveTrackH - thumbH);
    const thumbTop = progress * maxThumbTop;

    return {
      scrollRange,
      maxTy,
      minTy,
      totalHPx,
      visibleRatio,
      progress,
      effectiveTrackH,
      thumbH,
      maxThumbTop,
      thumbTop,
    };
  }, [
    viewHeight,
    isA4,
    pageHeightWorld,
    pageGapWorld,
    totalPages,
    viewport.scale,
    viewport.ty,
    contentBoundsY,
    trackHeight,
    topOffset,
    bottomOffset,
  ]);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const el = trackElRef.current;
    if (!el || metrics.scrollRange <= 0) return;

    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }

    const rect = el.getBoundingClientRect();
    const liveTrackH = Math.max(80, rect.height || metrics.effectiveTrackH);
    if (rect.height > 0 && Math.abs(rect.height - trackHeight) > 0.5) {
      setTrackHeight(rect.height);
    }

    const liveThumbH = Math.max(
      44,
      Math.min(liveTrackH - 8, Math.round(liveTrackH * metrics.visibleRatio))
    );
    const liveMaxThumbTop = Math.max(1, liveTrackH - liveThumbH);
    const liveThumbTop = metrics.progress * liveMaxThumbTop;

    const localY = e.clientY - rect.top;
    const hitThumb = localY >= liveThumbTop - 10 && localY <= liveThumbTop + liveThumbH + 10;
    const startThumbTop = hitThumb
      ? liveThumbTop
      : Math.max(0, Math.min(liveMaxThumbTop, localY - liveThumbH / 2));

    const startProgress = startThumbTop / liveMaxThumbTop;
    const startTy = Math.max(
      metrics.minTy,
      Math.min(metrics.maxTy, metrics.maxTy - startProgress * metrics.scrollRange)
    );

    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientY: e.clientY,
      startThumbTop,
      maxTy: metrics.maxTy,
      minTy: metrics.minTy,
      scrollRange: metrics.scrollRange,
      thumbH: liveThumbH,
      maxThumbTop: liveMaxThumbTop,
      pendingThumbTop: startThumbTop,
      pendingTy: startTy,
    };

    setIsDragging(true);
    setDragVisual({
      thumbTop: startThumbTop,
      thumbH: liveThumbH,
      progress: startProgress,
      ty: startTy,
    });

    if (!hitThumb) {
      setViewport((prev) =>
        Math.abs(prev.ty - startTy) < 0.01 ? prev : { ...prev, ty: startTy }
      );
    }
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const session = dragStateRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    e.stopPropagation();
    e.preventDefault();

    const dy = e.clientY - session.startClientY;
    const clampedTop = Math.max(0, Math.min(session.maxThumbTop, session.startThumbTop + dy));
    const nextProgress = clampedTop / session.maxThumbTop;
    const nextTy = Math.max(
      session.minTy,
      Math.min(session.maxTy, session.maxTy - nextProgress * session.scrollRange)
    );

    session.pendingThumbTop = clampedTop;
    session.pendingTy = nextTy;

    if (rafIdRef.current === null) {
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = null;
        const active = dragStateRef.current;
        if (!active) return;
        const finalTop = active.pendingThumbTop;
        const finalTy = active.pendingTy;
        const finalProgress = active.maxThumbTop > 0 ? finalTop / active.maxThumbTop : 0;

        setDragVisual({
          thumbTop: finalTop,
          thumbH: active.thumbH,
          progress: finalProgress,
          ty: finalTy,
        });
        setViewport((prev) =>
          Math.abs(prev.ty - finalTy) < 0.01 ? prev : { ...prev, ty: finalTy }
        );
      });
    }
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const session = dragStateRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    e.stopPropagation();

    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const finalTy = session.pendingTy;
    dragStateRef.current = null;
    setIsDragging(false);
    setDragVisual(null);

    setViewport((prev) =>
      Math.abs(prev.ty - finalTy) < 0.01 ? prev : { ...prev, ty: finalTy }
    );

    try {
      if (trackElRef.current?.hasPointerCapture(e.pointerId)) {
        trackElRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  if (metrics.scrollRange <= 12) return null;

  const isHighlighted = isDragging || isHovered || isScrollingRecent;
  const activeThumbTop = dragVisual ? dragVisual.thumbTop : metrics.thumbTop;
  const activeThumbH = dragVisual ? dragVisual.thumbH : metrics.thumbH;
  const activeProgress = dragVisual ? dragVisual.progress : metrics.progress;
  const activeTy = dragVisual ? dragVisual.ty : viewport.ty;

  const pStep = pageHeightWorld + pageGapWorld;
  const ySvgCenter = (viewHeight / 2 - activeTy) / Math.max(1, viewport.scale);
  const livePage = Math.max(
    1,
    Math.min(Math.max(1, totalPages), Math.floor(ySvgCenter / pStep) + 1)
  );
  const tooltipTop = Math.max(
    0,
    Math.min(metrics.effectiveTrackH - 28, activeThumbTop + activeThumbH / 2 - 14)
  );

  return (
    <div
      ref={setTrackRef}
      data-export-skip="true"
      data-wb-scrollbar="true"
      onPointerDown={handleTrackPointerDown}
      onPointerMove={handleTrackPointerMove}
      onPointerUp={handleTrackPointerUp}
      onPointerCancel={handleTrackPointerUp}
      onLostPointerCapture={handleTrackPointerUp}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      style={{
        position: "fixed",
        top: `calc(${topOffset}px + var(--sai-top, 0px))`,
        bottom: `calc(${bottomOffset}px + var(--sai-bottom, 0px))`,
        right: "calc(2px + var(--sai-right, 0px))",
        width: "28px",
        zIndex: 55,
        display: "flex",
        justifyContent: "center",
        touchAction: "none",
        userSelect: "none",
        cursor: isDragging ? "grabbing" : "pointer",
        boxSizing: "border-box",
      }}
      className={`wb-scrollbar-track transition-opacity duration-200 ${
        isHighlighted ? "opacity-100" : "opacity-50"
      }`}
      title="Kéo để cuộn nhanh lên/xuống"
      aria-label="Thanh cuộn nhanh dọc"
    >
      {/* Visual track background */}
      <div
        className={`relative h-full rounded-full transition-[width,background-color] duration-150 ${
          isDragging || isHovered ? "w-2.5 bg-slate-300/60" : "w-1.5 bg-slate-300/35"
        }`}
      >
        {/* Draggable thumb */}
        <div
          data-wb-scrollbar-thumb="true"
          style={{
            height: `${activeThumbH}px`,
            transform: `translate3d(0, ${activeThumbTop}px, 0)`,
            willChange: "transform",
          }}
          className={`w-full rounded-full transition-colors duration-150 ${
            isDragging
              ? "bg-blue-600 shadow-sm"
              : isHovered
              ? "bg-blue-500/90"
              : "bg-slate-500/70"
          }`}
        />
      </div>

      {/* Live position tooltip while dragging */}
      {isDragging && (
        <div
          style={{
            top: `${tooltipTop}px`,
            fontSize: "var(--wb-font-xs, 11px)",
            borderRadius: "var(--wb-radius-sm, 8px)",
            padding: "4px 10px",
          }}
          className="absolute right-8 bg-slate-800/90 text-white font-semibold whitespace-nowrap shadow-md pointer-events-none"
        >
          {isA4
            ? `Trang ${livePage}/${Math.max(1, totalPages)}`
            : `${Math.round(activeProgress * 100)}%`}
        </div>
      )}
    </div>
  );
}
