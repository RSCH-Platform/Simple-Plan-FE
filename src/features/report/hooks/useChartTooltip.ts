import { useEffect, useState } from "react";

import type { PointerEvent, FocusEvent } from "react";

import { formatChartNumber, formatPercentage } from "../utils/chartUtils";

// =====================================
// TOOLTIP TYPES
// =====================================

export interface ChartTooltipData {
  title: string;
  subtitle?: string;
  count: number;
  countLabel?: string;
  percentage?: number;
  color?: string;
}

export interface ChartTooltipState extends ChartTooltipData {
  x: number;
  y: number;
}

// =====================================
// CHART INTERACTION HOOK
// =====================================

export function useChartTooltip() {
  const [tooltip, setTooltip] = useState<ChartTooltipState | null>(null);

  const [activeKey, setActiveKey] = useState<string | null>(null);

  // =====================================
  // SHOW TOOLTIP
  // =====================================

  function show(key: string, data: ChartTooltipData, x: number, y: number) {
    setActiveKey(key);

    setTooltip({
      ...data,
      x,
      y,
    });
  }

  // =====================================
  // HIDE TOOLTIP
  // =====================================

  function hide() {
    setTooltip(null);
    setActiveKey(null);
  }

  // =====================================
  // GLOBAL EVENT LISTENERS
  // =====================================

  useEffect(() => {
    function close() {
      setTooltip(null);
      setActiveKey(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
      }
    }

    // Close previous tooltip before
    // processing a new pointer interaction.

    document.addEventListener("pointerdown", close, true);

    document.addEventListener("keydown", handleKeyDown);

    window.addEventListener("scroll", close, true);

    window.addEventListener("resize", close);

    return () => {
      document.removeEventListener("pointerdown", close, true);

      document.removeEventListener("keydown", handleKeyDown);

      window.removeEventListener("scroll", close, true);

      window.removeEventListener("resize", close);
    };
  }, []);

  // =====================================
  // INTERACTIVE ELEMENT EVENTS
  // =====================================

  function bind(key: string, data: ChartTooltipData) {
    const accessibleLabel = [
      data.title,

      data.subtitle,

      `${data.countLabel || "Jumlah"}: ${formatChartNumber(data.count)}`,

      data.percentage !== undefined ? `Persentase: ${formatPercentage(data.percentage)}` : "",
    ]
      .filter(Boolean)
      .join(", ");

    return {
      tabIndex: 0,

      "aria-label": accessibleLabel,

      // =====================================
      // DESKTOP HOVER
      // =====================================

      onPointerEnter: (event: PointerEvent<Element>) => {
        if (event.pointerType === "touch") {
          return;
        }

        show(key, data, event.clientX, event.clientY);
      },

      onPointerMove: (event: PointerEvent<Element>) => {
        if (event.pointerType === "touch") {
          return;
        }

        show(key, data, event.clientX, event.clientY);
      },

      onPointerLeave: (event: PointerEvent<Element>) => {
        if (event.pointerType === "touch") {
          return;
        }

        hide();
      },

      // =====================================
      // DESKTOP POINTER DOWN
      // =====================================

      onPointerDown: (event: PointerEvent<Element>) => {
        if (event.pointerType === "touch") {
          return;
        }

        show(key, data, event.clientX, event.clientY);
      },

      // =====================================
      // MOBILE TAP
      // =====================================

      onPointerUp: (event: PointerEvent<Element>) => {
        if (event.pointerType !== "touch") {
          return;
        }

        show(key, data, event.clientX, event.clientY);
      },

      onPointerCancel: () => {
        hide();
      },

      // =====================================
      // KEYBOARD ACCESSIBILITY
      // =====================================

      onFocus: (event: FocusEvent<Element>) => {
        const rect = event.currentTarget.getBoundingClientRect();

        show(key, data, rect.left + rect.width / 2, rect.top + rect.height / 2);
      },

      onBlur: () => {
        hide();
      },
    };
  }

  // =====================================
  // RETURN INTERACTION
  // =====================================

  return {
    tooltip,
    activeKey,
    bind,
    hide,
  };
}
