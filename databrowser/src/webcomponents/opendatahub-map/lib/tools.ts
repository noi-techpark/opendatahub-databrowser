// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { localizedTitle } from './i18n';
import type { DatasetMeta, Language, Tool } from './types';

// An empty or absent list in appliesTo matches any value; entities are compared exactly with
// standard.entity, and a dataset without one fails a non-empty list.
export function toolApplies(
  tool: Tool,
  dataset: Pick<DatasetMeta, 'standard' | 'nature'>
) {
  const { standards, natures, entities = [] } = tool.appliesTo;
  const { name, entity } = dataset.standard;
  const standardMatches = !standards.length || standards.includes(name);
  const natureMatches = !natures.length || natures.includes(dataset.nature);
  const entityMatches =
    !entities.length || (entity != null && entities.includes(entity));
  return standardMatches && natureMatches && entityMatches;
}

const placeholders = /\{(datasetId|collectionId|recordId)\}/g;

// Every placeholder is URL-encoded; recordId is the source's record id, never the tile id.
export function fillRecordUrl(
  template: string,
  values: { datasetId: string; collectionId: string; recordId: string }
) {
  return template.replace(placeholders, (_, key: keyof typeof values) =>
    encodeURIComponent(values[key])
  );
}

export interface ToolAction {
  toolId: string;
  label: string;
  url: string;
}

function candidates(
  tools: Tool[],
  allowed: string[],
  dataset: DatasetMeta,
  template: (tool: Tool) => string | undefined
) {
  return tools
    .filter((tool) => template(tool))
    .filter((tool) => !allowed.length || allowed.includes(tool.id))
    .filter((tool) => toolApplies(tool, dataset));
}

export function toolActions(
  tools: Tool[],
  allowed: string[],
  dataset: DatasetMeta,
  recordId: string,
  language: Language,
  label: (tool: string) => string
): ToolAction[] {
  if (!recordId) return [];
  return candidates(tools, allowed, dataset, (t) => t.recordUrlTemplate).map(
    (tool) => ({
      toolId: tool.id,
      label: label(localizedTitle(tool.detail, language) ?? tool.id),
      url: fillRecordUrl(tool.recordUrlTemplate ?? '', {
        datasetId: dataset.id,
        collectionId: dataset.collectionId,
        recordId,
      }),
    })
  );
}

const areaPlaceholders = /\{(datasetId|collectionId|bbox)\}/g;

// `bbox` is `west,south,east,north` and is encoded as a whole.
export function fillAreaUrl(
  template: string,
  values: { datasetId: string; collectionId: string; bbox: string }
) {
  return template.replace(areaPlaceholders, (_, key: keyof typeof values) =>
    encodeURIComponent(values[key])
  );
}

export function areaActions(
  tools: Tool[],
  allowed: string[],
  dataset: DatasetMeta,
  bbox: string,
  language: Language,
  label: (tool: string) => string
): ToolAction[] {
  return candidates(tools, allowed, dataset, (t) => t.areaUrlTemplate).map(
    (tool) => ({
      toolId: tool.id,
      label: label(localizedTitle(tool.detail, language) ?? tool.id),
      url: fillAreaUrl(tool.areaUrlTemplate ?? '', {
        datasetId: dataset.id,
        collectionId: dataset.collectionId,
        bbox,
      }),
    })
  );
}

const toolPlaceholders = /\{(datasetId|collectionId)\}/g;

// A tool URL that needs the dataset's access URL cannot be filled from what a tile knows.
export function fillToolUrl(
  template: string,
  values: { datasetId: string; collectionId: string }
) {
  if (/\{(accessURL|accessPath)\}/.test(template)) return undefined;
  return template.replace(toolPlaceholders, (_, key: keyof typeof values) =>
    encodeURIComponent(values[key])
  );
}

export function tableActions(
  tools: Tool[],
  allowed: string[],
  dataset: DatasetMeta,
  language: Language,
  label: (tool: string) => string
): ToolAction[] {
  return candidates(tools, allowed, dataset, (t) => t.urlTemplate).flatMap(
    (tool) => {
      const url = fillToolUrl(tool.urlTemplate, {
        datasetId: dataset.id,
        collectionId: dataset.collectionId,
      });
      return url
        ? [
            {
              toolId: tool.id,
              label: label(localizedTitle(tool.detail, language) ?? tool.id),
              url,
            },
          ]
        : [];
    }
  );
}
