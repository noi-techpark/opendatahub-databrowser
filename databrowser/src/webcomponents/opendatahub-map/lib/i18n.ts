// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Detail, Language, LocalizedLabel } from './types';

const strings = {
  en: {
    map: 'Map of OpenDataHub datasets',
    loading: 'Loading map',
    headerBig:
      '{recordCount} Records from {selectedDatasetCount} datasets selected.',
    headerSmall: 'Total no. of dataset: {datasetCount}',
    hintTitle: 'Note!',
    hint: 'Only datasets containing geographical coordinates can be shown on the map.',
    hintClose: 'Hide the note',
    searchPlaceholder: 'Insert search value ...',
    searchDatasets: 'Search datasets',
    noSearchResult:
      'Unfortunately we could not find any results for you. Please try to refine your search or set better filters!',
    datasets: 'Datasets',
    filter: 'Filter',
    language: 'Lang',
    close: 'Close',
    expand: 'Show the distributions of {title}',
    collapse: 'Hide the distributions of {title}',
    loadingItem: 'Loading',
    idLabel: 'ID',
    clusterHeader: 'Cluster for {name} with {count} markers',
    clusterToTable: 'Open in table view',
    clusterToTableIn: 'Open in table view ({tool})',
    clusterInfoHeader: 'Some markers may be missing',
    clusterInfoBody:
      'Due to technical limitations, some markers in this cluster may not appear in the table view.',
    clusterNoMembers:
      'This cluster holds too many markers to list them. Zoom in to see them one by one.',
    zoomIn: 'Zoom in',
    backToCluster: 'Back to cluster',
    recordSpecific: 'Record-specific information',
    datasetSpecific: 'Dataset-specific information:',
    openIn: 'Open in {tool}',
    openApi: 'Raw',
    openApiTitle: 'Open the record in the API',
    toDatasetDetail: 'Detailpage of dataset',
    toTableView: 'Table view',
    toTableViewIn: 'Table view ({tool})',
    zoomInToSee: 'Zoom in to see the features.',
    untitled: 'Untitled feature',
    recordNotInView: 'The record {record} is not in view.',
    tileError: 'Some tiles could not be loaded.',
    catalogError: 'The catalog could not be reached: {message}',
    webgl: 'The map needs WebGL.',
  },
  it: {
    map: 'Mappa dei dataset OpenDataHub',
    loading: 'Caricamento della mappa',
    headerBig:
      '{recordCount} record da {selectedDatasetCount} dataset selezionati.',
    headerSmall: 'Numero totale di dataset: {datasetCount}',
    hintTitle: 'Nota!',
    hint: 'Sulla mappa si possono mostrare solo i dataset con coordinate geografiche.',
    hintClose: 'Nascondi la nota',
    searchPlaceholder: 'Inserisci un valore di ricerca ...',
    searchDatasets: 'Cerca dataset',
    noSearchResult:
      'Purtroppo non abbiamo trovato risultati. Prova a modificare la ricerca o a impostare filtri migliori!',
    datasets: 'Dataset',
    filter: 'Filtro',
    language: 'Lingua',
    close: 'Chiudi',
    expand: 'Mostra le distribuzioni di {title}',
    collapse: 'Nascondi le distribuzioni di {title}',
    loadingItem: 'Caricamento',
    idLabel: 'ID',
    clusterHeader: 'Gruppo di {name} con {count} marcatori',
    clusterToTable: 'Apri nella vista tabella',
    clusterToTableIn: 'Apri nella vista tabella ({tool})',
    clusterInfoHeader: 'Alcuni marcatori potrebbero mancare',
    clusterInfoBody:
      'Per limiti tecnici alcuni marcatori di questo gruppo potrebbero non comparire nella vista tabella.',
    clusterNoMembers:
      'Questo gruppo contiene troppi marcatori per elencarli. Ingrandisci per vederli uno per uno.',
    zoomIn: 'Ingrandisci',
    backToCluster: 'Torna al gruppo',
    recordSpecific: 'Informazioni sul record',
    datasetSpecific: 'Informazioni sul dataset:',
    openIn: 'Apri in {tool}',
    openApi: 'Raw',
    openApiTitle: "Apri il record nell'API",
    toDatasetDetail: 'Pagina di dettaglio del dataset',
    toTableView: 'Vista tabella',
    toTableViewIn: 'Vista tabella ({tool})',
    zoomInToSee: 'Ingrandisci per vedere gli elementi.',
    untitled: 'Elemento senza titolo',
    recordNotInView: 'Il record {record} non è nella vista.',
    tileError: 'Alcune tessere non sono state caricate.',
    catalogError: 'Il catalogo non è raggiungibile: {message}',
    webgl: 'La mappa richiede WebGL.',
  },
  de: {
    map: 'Karte der OpenDataHub-Datensätze',
    loading: 'Karte wird geladen',
    headerBig:
      '{recordCount} Datensätze aus {selectedDatasetCount} ausgewählten Datensammlungen.',
    headerSmall: 'Gesamtzahl der Datensammlungen: {datasetCount}',
    hintTitle: 'Hinweis!',
    hint: 'Auf der Karte können nur Datensammlungen mit geografischen Koordinaten angezeigt werden.',
    hintClose: 'Hinweis ausblenden',
    searchPlaceholder: 'Suchwert eingeben ...',
    searchDatasets: 'Datensammlungen suchen',
    noSearchResult:
      'Leider haben wir keine Ergebnisse gefunden. Bitte verfeinern Sie Ihre Suche oder setzen Sie bessere Filter!',
    datasets: 'Datensammlungen',
    filter: 'Filter',
    language: 'Sprache',
    close: 'Schließen',
    expand: 'Distributionen von {title} anzeigen',
    collapse: 'Distributionen von {title} ausblenden',
    loadingItem: 'Wird geladen',
    idLabel: 'ID',
    clusterHeader: 'Gruppe von {name} mit {count} Markern',
    clusterToTable: 'In der Tabellenansicht öffnen',
    clusterToTableIn: 'In der Tabellenansicht öffnen ({tool})',
    clusterInfoHeader: 'Einige Marker könnten fehlen',
    clusterInfoBody:
      'Aus technischen Gründen erscheinen einige Marker dieser Gruppe möglicherweise nicht in der Tabellenansicht.',
    clusterNoMembers:
      'Diese Gruppe enthält zu viele Marker, um sie aufzulisten. Zoomen Sie hinein, um sie einzeln zu sehen.',
    zoomIn: 'Hineinzoomen',
    backToCluster: 'Zurück zur Gruppe',
    recordSpecific: 'Informationen zum Datensatz',
    datasetSpecific: 'Informationen zur Datensammlung:',
    openIn: 'In {tool} öffnen',
    openApi: 'Raw',
    openApiTitle: 'Datensatz in der API öffnen',
    toDatasetDetail: 'Detailseite der Datensammlung',
    toTableView: 'Tabellenansicht',
    toTableViewIn: 'Tabellenansicht ({tool})',
    zoomInToSee: 'Zoomen Sie hinein, um die Objekte zu sehen.',
    untitled: 'Objekt ohne Titel',
    recordNotInView: 'Der Datensatz {record} ist nicht im Ausschnitt.',
    tileError: 'Einige Kacheln konnten nicht geladen werden.',
    catalogError: 'Der Katalog ist nicht erreichbar: {message}',
    webgl: 'Die Karte benötigt WebGL.',
  },
} as const;

export type MessageKey = keyof (typeof strings)['en'];

export function translate(
  language: Language,
  key: MessageKey,
  values: Record<string, string | number> = {}
) {
  const table: Record<string, Record<MessageKey, string>> = strings;
  const template = table[language]?.[key] ?? strings.en[key];
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    String(values[name] ?? '')
  );
}

export function formatCount(language: Language, count: number) {
  return count.toLocaleString(language === 'en' ? 'en-GB' : language);
}

export function localized(
  label: LocalizedLabel | undefined,
  language: Language
): string | undefined {
  if (!label) return undefined;
  return label[language] ?? label.en ?? Object.values(label)[0];
}

export function localizedTitle(
  detail: Detail | undefined,
  language: Language
): string | undefined {
  if (!detail) return undefined;
  const entry = detail[language] ?? detail.en ?? Object.values(detail)[0];
  return entry?.title;
}
