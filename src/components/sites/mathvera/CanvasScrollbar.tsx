"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { ViewportTransform } from "@/lib/coordinates";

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

export function CanvasScrollbar({
  viewport,
  setViewport,
  containerRef,
  isA4,
  totalPages,
  currentPage,
  pageHeightWorld = 12.6,
  pageGapWorld = 0.8,
  contentBoundsY = null,
  isPortrait = false,
  isToolbarCollapsed = false,
}: CanvasScrollbarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackHeight, setTrackHeight] = useState(0);
  const [viewHeight, setViewHeight] = useState(800);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isScrollingRecent, setIsScrollingRecent] = useState(false);

  const dragStateRef = useRef<{
    startClientY: number;
    startThumbTop: number;
  } | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const prevTyRef = useRef(viewport.ty);

  // Measure track height and viewport container height dynamically on mount / resize
  useEffect(() => {
    const trackEl = trackRef.current;
    const contEl = containerRef.current;
    const measure = () => {
      if (trackEl) setTrackHeight(trackEl.clientHeight);
      setViewHeight(
        contEl?.clientHeight || (typeof window !== "undefined" ? window.innerHeight : 800)
      );
    };
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      if (trackEl) ro.observe(trackEl);
      if (contEl) ro.observe(contEl);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [containerRef]);

  // Briefly highlight scrollbar whenever viewport.ty changes
  useEffect(() => {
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
  }, [viewport.ty]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const metrics = useMemo(() => {
    const viewH = viewHeight;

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
      const safeScale = Math.max(10, viewport.scale);
      const padWorld = Math.max(4, (viewH * 0.45) / safeScale);
      const worldMinY = contentBoundsY.minY - padWorld;
      const worldMaxY = contentBoundsY.maxY + padWorld;
      const maxTyFromContent = -worldMinY * viewport.scale;
      const minTyFromContent = viewH - worldMaxY * viewport.scale;
      maxTy = Math.max(maxTyFromContent, viewport.ty);
      minTy = Math.min(minTyFromContent, viewport.ty);
      totalHPx = Math.max(viewH, maxTy - minTy + viewH);
    }

    const scrollRange = Math.max(0, maxTy - minTy);
    const progress =
      scrollRange > 0
        ? Math.max(0, Math.min(1, (maxTy - viewport.ty) / scrollRange))
        : 0;
    const effectiveTrackH = Math.max(80, trackHeight);
    const visibleRatio = Math.min(1, viewH / Math.max(viewH + 1, totalHPx));
    const thumbH = Math.max(
      40,
      Math.min(effectiveTrackH - 8, Math.round(effectiveTrackH * visibleRatio))
    );
    const maxThumbTop = Math.max(1, effectiveTrackH - thumbH);
    const thumbTop = progress * maxThumbTop;

    return {
      scrollRange,
      maxTy,
      minTy,
      progress,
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
  ]);

  const applyThumbTop = useCallback(
    (nextThumbTop: number) => {
      const { maxTy, minTy, scrollRange, maxThumbTop } = metrics;
      if (scrollRange <= 0 || maxThumbTop <= 0) return;
      const clampedTop = Math.max(0, Math.min(maxThumbTop, nextThumbTop));
      const nextProgress = clampedTop / maxThumbTop;
      const nextTy = Math.max(minTy, Math.min(maxTy, maxTy - nextProgress * scrollRange));
      setViewport((prev) => ({
        ...prev,
        ty: nextTy,
      }));
    },
    [metrics, setViewport]
  );

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const trackEl = trackRef.current;
    if (!trackEl) return;

    trackEl.setPointerCapture(e.pointerId);
    const rect = trackEl.getBoundingClientRect();
    const localY = e.clientY - rect.top;
    const { thumbTop, thumbH, maxThumbTop } = metrics;

    const hitThumb = localY >= thumbTop - 6 && localY <= thumbTop + thumbH + 6;
    const startThumbTop = hitThumb
      ? thumbTop
      : Math.max(0, Math.min(maxThumbTop, localY - thumbH / 2));

    if (!hitThumb) {
      applyThumbTop(startThumbTop);
    }

    dragStateRef.current = {
      startClientY: e.clientY,
      startThumbTop,
    };
    setIsDragging(true);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    e.preventDefault();
    const dy = e.clientY - dragStateRef.current.startClientY;
    applyThumbTop(dragStateRef.current.startThumbTop + dy);
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    dragStateRef.current = null;
    setIsDragging(false);
    try {
      if (trackRef.current?.hasPointerCapture(e.pointerId)) {
        trackRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  if (metrics.scrollRange <= 12) return null;

  const isHighlighted = isDragging || isHovered || isScrollingRecent;

  return (
    <div
      ref={trackRef}
      data-wb-scrollbar="true"
      onPointerDown={handleTrackPointerDown}
      onPointerMove={handleTrackPointerMove}
      onPointerUp={handleTrackPointerUp}
      onPointerCancel={handleTrackPointerUp}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      style={{
        top: isToolbarCollapsed ? "14px" : isPortrait ? "64px" : "68px",
        bottom: "62px",
        touchAction: "none",
      }}
      className={`fixed right-1 z-[55] w-5 flex justify-center cursor-pointer select-none transition-opacity duration-200 ${
        isHighlighted ? "opacity-100" : "opacity-45"
      }`}
      title="Kéo để cuộn nhanh lên/xuống"
      aria-label="Thanh cuộn nhanh dọc"
    >
      {/* Visual track background */}
      <div
        className={`relative h-full rounded-full transition-all duration-150 ${
          isDragging || isHovered ? "w-2.5 bg-slate-200/75" : "w-1.5 bg-slate-200/40"
        }`}
      >
        {/* Draggable thumb */}
        <div
          data-wb-scrollbar-thumb="true"
          style={{
            height: `${metrics.thumbH}px`,
            transform: `translateY(${metrics.thumbTop}px)`,
          }}
          className={`w-full rounded-full transition-colors duration-150 ${
            isDragging
              ? "bg-blue-600 shadow-sm"
              : isHovered
              ? "bg-blue-500/85"
              : "bg-slate-500/65"
          }`}
        />
      </div>

      {/* Live position tooltip while dragging */}
      {isDragging && (
        <div
          style={{
            top: `${Math.max(0, metrics.thumbTop + metrics.thumbH / 2 - 14)}px`,
          }}
          className="absolute right-6 px-2.5 py-1 rounded-lg bg-slate-800/90 text-white text-xs font-semibold whitespace-nowrap shadow-md pointer-events-none"
        >
          {isA4 ? `Trang ${currentPage}/${Math.max(1, totalPages)}` : `${Math.round(metrics.progress * 100)}%`}
        </div>
      )}
    </div>
  );
}
