// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourMessages } from './types';

const de: TourMessages = {
  chrome: {
    next: 'Weiter',
    back: 'Zurück',
    done: 'Fertig',
    close: 'Tour beenden',
    skipPart: 'Diesen Teil überspringen',
    stepCount: 'Schritt {current} von {total}',
    partCount: 'Teil {current} von {total}',
    continuePrompt: 'Tour fortsetzen?',
    continue: 'Fortsetzen',
    decline: 'Nein, danke',
    lost: 'Dieser Schritt liegt auf einer anderen Seite.',
    goThere: 'Dorthin',
  },
  steps: {
    'gtfs-routes-tab': {
      title: 'Die Fahrplantabellen',
      body: 'Ein GTFS-Fahrplan besteht aus mehreren Tabellen. Öffnen Sie „Routes“.',
    },
    'gtfs-filter-open': {
      title: 'Live filtern',
      body: 'Diese Filter fragen den Fahrplandienst direkt ab. Öffnen Sie „Filters“.',
    },
    'gtfs-filter-add': {
      title: 'Filter hinzufügen',
      body: 'Klicken Sie auf „Add a new filter“, um eine Bedingung zu beginnen.',
    },
    'gtfs-filter-fill': {
      title: 'Bedingung festlegen',
      body: 'Wählen Sie „Route short name“, den Operator „=“ und den Wert 110 und klicken Sie dann auf „Filter“.',
    },
    'gtfs-filter-result': {
      title: 'Live-Ergebnis',
      body: 'Die Zahl zeigt, wie viele Linien passen. Bei jeder Änderung fragt die Liste den Dienst neu.',
    },
    'gtfs-route-open': {
      title: 'Linie 110 öffnen',
      body: 'Öffnen Sie die Zeile, um die Linie im Detail zu sehen.',
    },
    'gtfs-route-referenced-by': {
      title: 'Was auf diese Linie verweist',
      body: '„Referenced by“ listet die Einträge auf, die auf diese Linie verweisen, zum Beispiel ihre Fahrten. Öffnen Sie es.',
    },
    'gtfs-route-trips-link': {
      title: 'Zu den Fahrten springen',
      body: 'Klicken Sie auf den Eintrag der Fahrten. Es öffnet sich die Liste der Fahrten dieser Linie.',
    },
    'gtfs-trip-open': {
      title: 'Fahrt öffnen',
      body: 'Eine Fahrt ist ein einzelner Lauf der Linie. Öffnen Sie „Bronzolo per Z.I.Laives“.',
    },
    'gtfs-trip-references': {
      title: 'Was die Fahrt nutzt',
      body: '„References“ zeigt Linie, Kalender und Verlauf dieser Fahrt. Öffnen Sie es.',
    },
    'gtfs-trip-stops': {
      title: 'Die Halte der Reihe nach',
      body: '„Stop sequence“ listet alle Halte der Fahrt mit ihren Zeiten auf.',
    },
    'home-open': {
      title: 'Zurück zur Startkarte',
      body: 'Das Logo führt zur Startseite, der Karte aller Sammlungen.',
    },
    'home-category-all': {
      title: 'Alle Kategorien anzeigen',
      body: 'Stellen Sie „Category“ auf alle, damit beide Sammlungen in der Liste erscheinen.',
    },
    'home-layer-accommodation': {
      title: 'Ebene einschalten',
      body: 'Schalten Sie „Accommodation“ ein. Die zugehörigen Datensätze erscheinen auf der Karte.',
    },
    'home-layer-transit': {
      title: 'Zweite Ebene hinzufügen',
      body: 'Schalten Sie auch „STA public transport“ ein. Beide erscheinen zusammen auf derselben Karte.',
    },
    'home-map': {
      title: 'Zwei Ebenen, eine Karte',
      body: 'Zoomen Sie hinein, um die Punkte beider Ebenen zu sehen. Ein Klick auf einen Punkt zeigt Details.',
    },
    'table-open': {
      title: 'Zur Tabelle wechseln',
      body: 'Map, Charts und Table sind drei Arten, die Daten anzusehen. Öffnen Sie „Table“.',
    },
    'picker-search-sbb': {
      title: 'Datensatz finden',
      body: 'Geben Sie „by SBB“ ein. Die Liste wird beim Tippen enger.',
    },
    'picker-pick-sbb': {
      title: 'Stationstabelle öffnen',
      body: 'Wählen Sie „Parking stations by SBB, static“.',
    },
    'sbb-station-open': {
      title: 'Station öffnen',
      body: 'Jede Zeile ist eine Station. Öffnen Sie „Gümligen“.',
    },
    'sbb-measurements': {
      title: 'Ihre Messwerte',
      body: 'Der Bereich „Timeseries“ listet auf, was diese Station misst. Öffnen Sie ihn.',
    },
    'sbb-leaves-toggle': {
      title: 'Ein Wert mit vielen Teilen',
      body: 'Diese Prognose ist ein verschachtelter Wert. Klicken Sie auf „… leaves“, um seine Teile aufzulisten.',
    },
    'sbb-leaf-open': {
      title: 'Einen Teil öffnen',
      body: 'Öffnen Sie den Teil „predictions.0.hourlyOccupancyPrediction.0.occupancyRate“, um ihn als Kurve zu sehen. Klicken Sie noch nicht auf „Add to chart“.',
    },
    'sbb-leaf-view': {
      title: 'Der Teil als Kurve',
      body: 'Dieser einzelne Wert wird über die Zeit gezeichnet. Nur ansehen: „Add to chart“ würde die Diagramme ersetzen, die wir gleich bauen.',
    },
    'selector-open': {
      title: 'Datensatz wechseln',
      body: 'Die Auswahl in der Kopfzeile führt zu einem anderen Datensatz. Öffnen Sie sie.',
    },
    'picker-search-parking': {
      title: 'STA suchen',
      body: 'Geben Sie „by STA“ ein.',
    },
    'picker-pick-parking': {
      title: 'STA-Tabelle wählen',
      body: 'Wählen Sie „Parking stations by STA, static“.',
    },
    'parking-station-open': {
      title: 'Station öffnen',
      body: 'Öffnen Sie „P05 - Laurin“, die erste Zeile.',
    },
    'parking-measurements': {
      title: 'Ihre Messwerte',
      body: 'Öffnen Sie den Bereich „Timeseries“ dieser Station.',
    },
    'parking-select-free': {
      title: 'Aktive Zeile ankreuzen',
      body: 'Kreuzen Sie „free“ mit 10 Minuten Periode an. Eine ältere „free“-Zeile mit 5 Minuten Periode ist veraltet.',
    },
    'parking-add-to-chart': {
      title: 'An ein Diagramm senden',
      body: 'Klicken Sie auf „Add to chart“. Die Seite Charts öffnet sich mit dieser Reihe.',
    },
    'charts-chart-1': {
      title: 'Diagramm 1',
      body: 'Die freien Parkplätze werden über die Zeit gezeichnet. Alles, was Sie jetzt hinzufügen, landet auf dieser Seite.',
    },
    'charts-add-series': {
      title: 'Zeitreihe hinzufügen',
      body: 'Klicken Sie auf „Add new time series“, um das Panel zu öffnen.',
    },
    'charts-tab-timeseries': {
      title: 'Bei den Daten beginnen',
      body: 'Wählen Sie „By timeseries“, um nach der Art der Messung zu suchen.',
    },
    'charts-type-search': {
      title: 'Messung finden',
      body: 'Geben Sie „echarging-plug-status-ocpi“ ein, den Status eines Ladesteckers.',
    },
    'charts-type-open': {
      title: 'Öffnen',
      body: 'Öffnen Sie die Messung, um ihre Stationen zu sehen.',
    },
    'charts-station-filter': {
      title: 'Auf einen Stecker eingrenzen',
      body: 'Geben Sie „254970“ ein, um den Neogy-Stecker zu finden.',
    },
    'charts-plug-select': {
      title: 'Stecker-Status ankreuzen',
      body: 'Diese Reihe ist Text, etwa AVAILABLE oder CHARGING. Sie wird als Statusband unter der Kurve gezeichnet.',
    },
    'charts-tray-add': {
      title: 'Zu Diagramm 1 hinzufügen',
      body: 'Die Ablage zeigt, wohin die Auswahl geht. Lassen Sie „Chart 1“ stehen und klicken Sie auf „Add“.',
    },
    'charts-add-chart': {
      title: 'Ein zweites Diagramm',
      body: 'Verschiedene Datenarten brauchen ein eigenes Diagramm. Klicken Sie auf „Add chart“.',
    },
    'charts-parts-search': {
      title: 'Jetzt die Prognose',
      body: 'Suchen Sie „predictedForecastedOccupancy“, die SBB-Prognose, und öffnen Sie sie.',
    },
    'charts-parts-choose': {
      title: 'Teile auswählen',
      body: 'Geben Sie „07003“ ein, um Gümligen zu finden. Ein JSON-Wert passt nicht als Ganzes; klicken Sie auf „Choose parts“.',
    },
    'charts-parts-leaf': {
      title: 'Teil ankreuzen',
      body: 'Kreuzen Sie „predictions.0.hourlyOccupancyPrediction.0.occupancyRate“ an. Es ist eine Zahl, daher wird sie als Kurve gezeichnet.',
    },
    'charts-tray-add-2': {
      title: 'An Diagramm 2 senden',
      body: 'Wählen Sie in der Ablage „Chart 2“ und klicken Sie dann auf „Add“.',
    },
    'charts-result': {
      title: 'Ihre zwei Diagramme',
      body: 'Diagramm 1 zeigt die Parkplätze und den Steckerstatus, Diagramm 2 die Prognose. Der Link in der Adressleiste teilt genau diese Ansicht.',
    },
    'charts-to-map': {
      title: 'Zurück zur Karte',
      body: 'Map, Charts und Table liegen in einem Umschalter. Öffnen Sie „Map“.',
    },
    'home-to-table': {
      title: 'Jetzt die Tabelle',
      body: 'Öffnen Sie „Table“, um einen Datensatz zu wählen.',
    },
    'picker-search-vehicle': {
      title: 'Erneut suchen',
      body: 'Ersetzen Sie den Text durch „vehicle position“.',
    },
    'picker-pick-vehicle': {
      title: 'Live-Feed wählen',
      body: 'Wählen Sie „STA vehicle positions (GTFS-RT JSON)“, nicht die Protobuf-Variante.',
    },
    'vehicles-list': {
      title: 'Fahrzeuge in diesem Moment',
      body: 'Dies sind die Fahrzeuge, die jetzt im Einsatz sind. Liste und Karte aktualisieren sich selbst.',
    },
    'vehicle-open': {
      title: 'Fahrzeug öffnen',
      body: 'Öffnen Sie die erste Zeile, um ein Fahrzeug im Detail zu sehen.',
    },
    'vehicle-detail': {
      title: 'Ein Fahrzeug',
      body: 'Sie sehen Linie, Fahrt und Position, und die Karte folgt ihm live.',
    },
    end: {
      title: 'Das war die Tour',
      body: "Sie haben den Katalog, ein Token, den Databrowser und die Diagramme gesehen. Öffnen Sie „What's new“ jederzeit erneut.",
    },
  },
  alternatives: {
    'gtfs-routes-tab': {
      title: 'Der Fahrplandienst antwortet nicht',
      body: 'Der Dienst antwortet gerade nicht. Klicken Sie auf Weiter, um mit der Karte fortzufahren.',
    },
    'sbb-station-open': {
      title: 'Station suchen',
      body: 'Geben Sie „Gümligen“ in die Suche ein.',
    },
    'parking-station-open': {
      title: 'Station suchen',
      body: 'Geben Sie „Laurin“ in die Suche ein.',
    },
    'vehicle-detail': {
      title: 'Das Fahrzeug hat den Feed verlassen',
      body: 'Dieses Fahrzeug hat den Feed gerade verlassen. Gehen Sie zurück und öffnen Sie ein anderes.',
    },
  },
  openers: {
    'dataset-search-open':
      'Auf dem Telefon liegt die Suche hinter der Lupe. Tippen Sie darauf.',
    'home-sheet-toggle':
      'Auf dem Telefon ist die Liste ein Panel am unteren Rand. Tippen Sie auf seine Titelleiste.',
    'charts-rail-toggle':
      'Auf dem Telefon sind die Reihenliste und ihre Hinzufügen-Schaltfläche eingeklappt. Tippen Sie auf diese Leiste.',
    'toolbox-close':
      'Auf dem Telefon verdeckt das Panel die Liste. Schließen Sie es, um die Liste zu sehen.',
    'live-mode':
      'Auf dem Telefon sehen Sie Liste oder Karte, jeweils eines. Mit diesen Schaltflächen wechseln Sie.',
  },
};

export default de;
