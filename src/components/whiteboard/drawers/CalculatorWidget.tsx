"use client";

import React from "react";
import { CalcPanel } from "./CasioFx580Panel";

export interface CalculatorWidgetProps {
  open: boolean;
  onClose: () => void;
  onInsertLatex?: (latex: string) => void;
}

export const CalculatorWidget: React.FC<CalculatorWidgetProps> = ({
  open,
  onClose,
  onInsertLatex,
}) => {
  if (!open) return null;

  return (
    <div
      data-testid="calculator-widget"
      data-calculator-open="true"
      style={{ display: "contents" }}
    >
      <style>{`
        [data-calc-panel] {
          box-sizing: border-box !important;
          max-width: min(calc(100vw - 16px), 720px) !important;
          max-height: calc(100dvh - 64px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
          overflow: auto !important;
          scrollbar-width: thin;
          border-radius: var(--wb-radius-md, 12px);
        }
        @media (max-height: 780px) {
          [data-calc-panel] {
            max-height: calc(100dvh - 76px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
          }
        }
        [data-calc-panel] [data-calc-model] {
          font-size: var(--wb-font-sm, 12.5px) !important;
          min-height: var(--wb-btn-h-sm, 26px) !important;
          border-radius: var(--wb-radius-sm, 8px) !important;
        }
        [data-calc-panel] > div:first-child button {
          min-height: var(--wb-btn-h-sm, 26px);
          min-width: var(--wb-btn-h-sm, 26px);
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        @media (max-width: 640px) {
          [data-calc-panel] > div:first-child {
            min-height: var(--wb-btn-h, 36px) !important;
          }
        }
      `}</style>
      <CalcPanel
        onClose={onClose}
        onInsertLatex={onInsertLatex}
      />
    </div>
  );
};
