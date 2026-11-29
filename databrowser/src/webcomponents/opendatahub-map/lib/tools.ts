// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { localizedTitle } from './i18n';
import type { DistributionMeta, Language, Tool } from './types';

// An empty or absent list in appliesTo matches any value; entities are compared exactly with
// standard.entity, and a distribution without one fails a non-empty list.
export function toolApplies(
  tool: Tool,
  distribution: Pick<DistributionMeta, 'standard' | 'nature'>
) {
  const { standards, natures, entities = [] } = tool.appliesTo;
  const { name, entity } = distribution.standard;
  const standardMatches = !standards.length || standards.includes(name);
  const natureMatches =
    !natures.length || natures.includes(distribution.nature);
  const entityMatches =
    !entities.length || (entity != null && entities.includes(entity));
  return standardMatches && natureMatches && entityMatches;
}

const placeholders = /\{(distributionId|datasetId|recordId)\}/g;

// Every placeholder is URL-encoded; recordId is the source's record id, never the tile id.
export function fillRecordUrl(
  template: string,
  values: { distributionId: string; datasetId: string; recordId: string }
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
  distribution: DistributionMeta,
  template: (tool: Tool) => string | undefined
) {
  return tools
    .filter((tool) => template(tool))
    .filter((tool) => !allowed.length || allowed.includes(tool.id))
    .filter((tool) => toolApplies(tool, distribution));
}

export function toolActions(
  tools: Tool[],
  allowed: string[],
  distribution: DistributionMeta,
  recordId: string,
  language: Language,
  label: (tool: string) => string
): ToolAction[] {
  if (!recordId) return [];
  return candidates(
    tools,
    allowed,
    distribution,
    (t) => t.recordUrlTemplate
  ).map((tool) => ({
    toolId: tool.id,
    label: label(localizedTitle(tool.detail, language) ?? tool.id),
    url: fillRecordUrl(tool.recordUrlTemplate ?? '', {
      distributionId: distribution.id,
      datasetId: distribution.datasetId,
      recordId,
    }),
  }));
}

const areaPlaceholders = /\{(distributionId|datasetId|bbox)\}/g;

// `bbox` is `west,south,east,north` and is encoded as a whole.
export function fillAreaUrl(
  template: string,
  values: { distributionId: string; datasetId: string; bbox: string }
) {
  return template.replace(areaPlaceholders, (_, key: keyof typeof values) =>
    encodeURIComponent(values[key])
  );
}

export function areaActions(
  tools: Tool[],
  allowed: string[],
  distribution: DistributionMeta,
  bbox: string,
  language: Language,
  label: (tool: string) => string
): ToolAction[] {
  return candidates(tools, allowed, distribution, (t) => t.areaUrlTemplate).map(
    (tool) => ({
      toolId: tool.id,
      label: label(localizedTitle(tool.detail, language) ?? tool.id),
      url: fillAreaUrl(tool.areaUrlTemplate ?? '', {
        distributionId: distribution.id,
        datasetId: distribution.datasetId,
        bbox,
      }),
    })
  );
}

const toolPlaceholders = /\{(distributionId|datasetId)\}/g;

// A tool URL that needs the distribution's access URL cannot be filled from what a tile knows.
export function fillToolUrl(
  template: string,
  values: { distributionId: string; datasetId: string }
) {
  if (/\{(accessURL|accessPath)\}/.test(template)) return undefined;
  return template.replace(toolPlaceholders, (_, key: keyof typeof values) =>
    encodeURIComponent(values[key])
  );
}

export function tableActions(
  tools: Tool[],
  allowed: string[],
  distribution: DistributionMeta,
  language: Language,
  label: (tool: string) => string
): ToolAction[] {
  return candidates(tools, allowed, distribution, (t) => t.urlTemplate).flatMap(
    (tool) => {
      const url = fillToolUrl(tool.urlTemplate, {
        distributionId: distribution.id,
        datasetId: distribution.datasetId,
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
