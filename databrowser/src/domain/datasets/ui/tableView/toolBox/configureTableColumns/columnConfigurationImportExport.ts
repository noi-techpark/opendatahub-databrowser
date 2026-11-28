// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Ref } from 'vue';
import type { RegisteredComponent } from '../../../../../cellComponents/plugins/types';
import { PropertyConfig } from '../../../../config/types';
import { injectColumnConfiguration } from './columnConfiguration';
import { validateColumnConfiguration } from './columnValidation';

export const useColumnConfigurationImportExport = (
  columns: Ref<PropertyConfig[]>,
  applyChangesWithCheckpoint: ReturnType<
    typeof injectColumnConfiguration
  >['applyChangesWithCheckpoint'],
  setConfigIssues: (errors: string[], warnings: string[]) => void,
  cells: readonly RegisteredComponent[]
) => {
  const exportConfiguration = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(columns.value, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute('href', dataStr);
    downloadAnchorNode.setAttribute('download', 'column-configuration.json');
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const importConfiguration = () => {
    const inputElement = document.createElement('input');
    inputElement.type = 'file';
    inputElement.accept = '.json,application/json';
    inputElement.onchange = (event: Event) => {
      setConfigIssues([], []);

      const target = event.target as HTMLInputElement;
      if (target.files && target.files.length > 0) {
        const file = target.files[0];
        const reader = new FileReader();
        reader.onload = (e: ProgressEvent<FileReader>) => {
          if (e.target && typeof e.target.result === 'string') {
            try {
              const importedColumns = JSON.parse(e.target.result);
              if (Array.isArray(importedColumns)) {
                // Validate imported configuration
                const { violations } = validateColumnConfiguration(
                  importedColumns,
                  cells
                );
                setConfigIssues([], violations);

                columns.value = importedColumns;
                applyChangesWithCheckpoint();
              } else {
                setConfigIssues(
                  ['Invalid column configuration format, expected an array.'],
                  []
                );
              }
            } catch (error) {
              setConfigIssues(['Error parsing JSON file: ' + error], []);
            }
          }
        };
        reader.readAsText(file);
      }
    };
    inputElement.click();
    inputElement.remove();
  };

  return {
    exportConfiguration,
    importConfiguration,
  };
};
