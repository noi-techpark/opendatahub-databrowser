// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useEventListener, useMediaQuery } from '@vueuse/core';
import { computed, ref } from 'vue';
import type { ChartProps } from './chartProps';
import { stepCursor } from './cursor';
import type { ChartLayout } from './useChartLayout';
import { useChartReadout, VALUE_TEXT_MAX_SERIES } from './useChartReadout';

const TOUCH_SLOP_PX = 8;
const TOOLTIP_GAP_PX = 12;

type Readout = ReturnType<typeof useChartReadout>;

interface Touch {
  pointerId: number;
  x: number;
  y: number;
  dragging: boolean;
}

/**
 * How a person moves the cursor and reads the values: pointer, finger and
 * keyboard, the tooltip a desktop shows and the live reading a screen reader
 * hears.
 */
export const useChartGestures = (
  props: ChartProps,
  layout: ChartLayout,
  readout: Readout
) => {
  const { cursor, cursorX, cursorTime, legendEntries, fullReading } = readout;

  // A desktop reads the values in a tooltip, shown while a mouse or pen is on
  // the plot or the plot has the keyboard focus, and dismissed with Escape. A
  // finger or a narrow screen reads them in the line under the legend
  const hoverable = useMediaQuery('(min-width: 768px)');
  const pointing = ref(false);
  // A finger on a wide screen reads the line under the legend too
  const touched = ref(false);
  const liveReading = ref('');

  const showTooltip = () => {
    pointing.value = hoverable.value;
  };

  useEventListener(document, 'keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape') pointing.value = false;
  });

  const setCursorFrom = (event: PointerEvent) => {
    const box = (event.currentTarget as SVGElement).getBoundingClientRect();
    const fraction = Math.min(
      1,
      Math.max(
        0,
        (event.clientX - box.left - layout.ml.value) / layout.plotW.value
      )
    );
    cursor.value =
      props.range.from + fraction * (props.range.to - props.range.from);
  };

  const capture = (event: PointerEvent) =>
    (event.currentTarget as SVGElement).setPointerCapture?.(event.pointerId);

  // A mouse or pen reads where it is. A finger reads on a tap, or follows a
  // drag that starts sideways; a vertical swipe stays a scroll of the page
  // (touch-pan-y) and leaves the cursor where it was
  let touch: Touch | undefined;
  let pressed = false;

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      pointing.value = false;
      touched.value = true;
      touch = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        dragging: false,
      };
      return;
    }
    pressed = true;
    capture(event);
    setCursorFrom(event);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') {
      showTooltip();
      if (pressed || event.pointerType === 'mouse') setCursorFrom(event);
      return;
    }
    if (touch == null || touch.pointerId !== event.pointerId) return;
    if (!touch.dragging) {
      const dx = Math.abs(event.clientX - touch.x);
      const dy = Math.abs(event.clientY - touch.y);
      if (dy >= TOUCH_SLOP_PX && dy >= dx) {
        touch = undefined;
        return;
      }
      if (dx < TOUCH_SLOP_PX) return;
      touch.dragging = true;
      capture(event);
    }
    setCursorFrom(event);
  };

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') showTooltip();
  };

  const endGesture = () => {
    touch = undefined;
    pressed = false;
  };

  const onPointerUp = (event: PointerEvent) => {
    if (touch?.pointerId === event.pointerId && !touch.dragging) {
      setCursorFrom(event);
    }
    endGesture();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const next = stepCursor(event.key, cursor.value, props.range);
    if (next === null) return;
    event.preventDefault();
    cursor.value = next;
    // The slider already says it all for a few series
    liveReading.value =
      cursorTime.value == null ||
      legendEntries.value.length <= VALUE_TEXT_MAX_SERIES
        ? ''
        : fullReading(cursorTime.value);
  };

  // Beside the cursor, on the side with more room, so it never covers the
  // points it reads
  const tooltipSide = computed(() =>
    cursorX.value != null && cursorX.value > layout.width.value / 2
      ? 'left'
      : 'right'
  );

  const tooltip = computed(() => {
    if (!pointing.value || cursorX.value == null || cursorTime.value == null) {
      return undefined;
    }
    const at = `${layout.top.value}px`;
    return tooltipSide.value === 'right'
      ? { left: `${cursorX.value + TOOLTIP_GAP_PX}px`, top: at }
      : {
          right: `${layout.width.value - cursorX.value + TOOLTIP_GAP_PX}px`,
          top: at,
        };
  });

  return {
    hoverable,
    pointing,
    touched,
    liveReading,
    tooltip,
    tooltipSide,
    showTooltip,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerEnter,
    endGesture,
    onKeyDown,
  };
};
