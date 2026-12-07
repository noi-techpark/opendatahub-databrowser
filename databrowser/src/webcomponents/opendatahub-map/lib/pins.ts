// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { dimmedColor } from './color';

// The databrowser's MarkerIcon (69x76 viewBox), drawn for MapLibre's image store. The count is a
// text layer on top, because it differs per feature.
const outline =
  'M54.8432 53.2249C61.0773 47.6404 65 39.5283 65 30.5C65 13.6553 51.3447 0 34.5 0C17.6553 0 4 13.6553 4 30.5C4 39.5283 7.92275 47.6404 14.1568 53.2249C14.1776 53.246 14.1984 53.2669 14.2194 53.2879L24.591 63.6595C30.0636 69.1321 38.9364 69.1321 44.409 63.6595L54.7806 53.2879C54.8016 53.2669 54.8224 53.246 54.8432 53.2249Z';
const disc =
  'M59.4324 30.7162C59.4324 44.3666 48.3666 55.4324 34.7162 55.4324C21.0658 55.4324 10 44.3666 10 30.7162C10 17.0658 21.0658 6 34.7162 6C48.3666 6 59.4324 17.0658 59.4324 30.7162Z';
const countPatch =
  'M23.5 55.5L11.5 43.5L9.5 39.5H60.5L59.5 43L52.5 53.5L45 56.5L31 58L23.5 55.5Z';

export const pinWidth = 69;
export const pinHeight = 76;
export const pinRatio = 2;

// The marker element was lifted 30 px above its coordinate, so the pin's tip lands on it.
export const pinOffset: [number, number] = [0, -30];

// Where the count sits relative to the coordinate: 65 % of the pin's height, above the tip, in
// ems of the 10 px count text.
export const countOffset: [number, number] = [
  0,
  (pinHeight * 0.65 - pinHeight / 2 + pinOffset[1]) / 10,
];

export type PinState = 'normal' | 'dim' | 'active';

export interface PinSpec {
  color: string;
  letter: string;
  state: PinState;
}

const prefix = 'pin';

export function pinImageId(spec: PinSpec) {
  return `${prefix}|${spec.state}|${spec.color}|${spec.letter}`;
}

export function parsePinImageId(id: string): PinSpec | undefined {
  const [head, state, color, ...letter] = id.split('|');
  if (head !== prefix || !color) return undefined;
  if (state !== 'normal' && state !== 'dim' && state !== 'active')
    return undefined;
  return { state, color, letter: letter.join('|') };
}

// With something active, only markers of the active collection keep their colour.
export function pinState(
  activeCollection: string | undefined,
  markerCollection: string
): PinState {
  return activeCollection === undefined || activeCollection === markerCollection
    ? 'normal'
    : 'dim';
}

export function pinColor(spec: PinSpec) {
  return spec.state === 'dim' ? dimmedColor : spec.color;
}

const letterFont =
  "700 18px SourceSansPro, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

function drawBody(ctx: CanvasRenderingContext2D, spec: PinSpec) {
  const body = new Path2D(outline);
  ctx.fillStyle = '#fff';
  ctx.fill(body);
  if (spec.state === 'active') {
    ctx.lineWidth = 1;
    ctx.strokeStyle = spec.color;
    ctx.stroke(body);
  }
  ctx.fillStyle = pinColor(spec);
  ctx.fill(new Path2D(disc));
  ctx.fillStyle = '#1C1B1F';
  ctx.font = letterFont;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.letter, pinWidth / 2, pinHeight * 0.33);
  ctx.fillStyle = '#fff';
  ctx.fill(new Path2D(countPatch));
}

// The pin is drawn on its own canvas first so that the drop shadow (dy 4, blur 2 in the SVG)
// falls under the whole pin and not under each part.
export function createPinImage(spec: PinSpec) {
  if (typeof document === 'undefined') return undefined;
  const make = () => {
    const canvas = document.createElement('canvas');
    canvas.width = pinWidth * pinRatio;
    canvas.height = pinHeight * pinRatio;
    return canvas;
  };
  const layer = make();
  const layerContext = layer.getContext('2d');
  const canvas = make();
  const ctx = canvas.getContext('2d');
  if (!layerContext || !ctx) return undefined;
  layerContext.scale(pinRatio, pinRatio);
  drawBody(layerContext, spec);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 4 * pinRatio;
  ctx.shadowOffsetY = 4 * pinRatio;
  if (spec.state === 'active') ctx.filter = 'saturate(2)';
  ctx.drawImage(layer, 0, 0);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
