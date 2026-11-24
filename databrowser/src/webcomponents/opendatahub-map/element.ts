// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineCustomElement } from 'vue';
import OpenDataHubDatabrowserMap from './components/OpenDataHubDatabrowserMap.vue';
import OpenDataHubMap from './components/OpenDataHubMap.vue';
import type { Bbox } from './lib/area';

export const tagName = 'opendatahub-map';
export const databrowserTagName = 'opendatahub-databrowser-map';

interface Exposed {
  select(distributionId: string, recordId: string): boolean;
  clearSelection(): void;
  fitTo(bbox: number[]): void;
  pinsInView(): PinInView[];
}

export interface PinInView {
  kind: string;
  count: number;
  title: string;
  x: number;
  y: number;
}

interface Lifecycle {
  connectedCallback(this: HTMLElement): void;
  disconnectedCallback(this: HTMLElement): void;
}

interface ElementClass {
  prototype: object;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  new (...args: any[]): HTMLElement;
}

// `dataset` as a prop would shadow HTMLElement.dataset, so the attribute is mapped by hand to the
// `datasetId` property, before the first render and on every change. The methods of the
// specification are delegated to the component instance.
function withMethods<T extends ElementClass>(Base: T) {
  return class extends Base {
    datasetWatcher?: MutationObserver;

    connectedCallback() {
      this.syncDataset();
      (Base.prototype as unknown as Lifecycle).connectedCallback.call(this);
      this.datasetWatcher = new MutationObserver(() => this.syncDataset());
      this.datasetWatcher.observe(this, {
        attributes: true,
        attributeFilter: ['dataset'],
      });
    }

    disconnectedCallback() {
      this.datasetWatcher?.disconnect();
      (Base.prototype as unknown as Lifecycle).disconnectedCallback.call(this);
    }

    syncDataset() {
      (this as unknown as { datasetId: string }).datasetId =
        this.getAttribute('dataset') ?? '';
    }

    get api(): Exposed | undefined {
      return (this as unknown as { _instance?: { exposed?: Exposed } })
        ._instance?.exposed;
    }

    select(distributionId: string, recordId: string) {
      return this.api?.select(distributionId, recordId) ?? false;
    }

    clearSelection() {
      this.api?.clearSelection();
    }

    fitTo(bbox: Bbox | number[]) {
      this.api?.fitTo(bbox);
    }

    pinsInView(): PinInView[] {
      return this.api?.pinsInView() ?? [];
    }
  };
}

export class OpenDataHubMapElement extends withMethods(
  defineCustomElement(OpenDataHubMap) as unknown as ElementClass
) {}

export class OpenDataHubDatabrowserMapElement extends withMethods(
  defineCustomElement(OpenDataHubDatabrowserMap) as unknown as ElementClass
) {}

export function defineOpenDataHubMap(name = tagName) {
  if (!customElements.get(name))
    customElements.define(name, OpenDataHubMapElement);
  return OpenDataHubMapElement;
}

// The composite renders the `opendatahub-map` tag, so that one is always registered with it.
export function defineOpenDataHubDatabrowserMap(name = databrowserTagName) {
  defineOpenDataHubMap();
  if (!customElements.get(name))
    customElements.define(name, OpenDataHubDatabrowserMapElement);
  return OpenDataHubDatabrowserMapElement;
}

export function defineAll() {
  defineOpenDataHubMap();
  defineOpenDataHubDatabrowserMap();
}
