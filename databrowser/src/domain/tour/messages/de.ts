// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourMessages } from './types';

const de: TourMessages = {
  chrome: {
    next: 'Weiter',
    back: 'Zurück',
    done: 'Fertig',
    skipStep: 'Diesen Schritt überspringen',
    nextHint: 'Als Nächstes: {hint}',
    continueTour: 'Tour fortsetzen',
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
      body: 'Ein GTFS-Fahrplan besteht aus Tabellen, eine pro Art von Eintrag.',
      action: 'Öffnen Sie „Routes“.',
    },
    'gtfs-filter-open': {
      title: 'Live filtern',
      body: 'Diese Filter fragen den Fahrplandienst direkt ab.',
      action: 'Öffnen Sie „Filters“.',
    },
    'gtfs-filter-add': {
      title: 'Filter hinzufügen',
      body: 'Ein Filter ist eine Liste von Bedingungen.',
      action: 'Klicken Sie auf „Add a new filter“.',
    },
    'gtfs-filter-fill': {
      title: 'Bedingung festlegen',
      body: 'Eine Bedingung besteht aus Spalte, Operator und Wert.',
      action:
        'Wählen Sie „Route short name“, „=“ und 110 und klicken Sie auf „Filter“.',
    },
    'gtfs-filter-result': {
      title: 'Live-Ergebnis',
      body: 'Die Zahl zeigt, wie viele Linien passen. Bei jeder Änderung fragt die Liste den Dienst neu.',
      nextHint: 'Linie 110',
    },
    'gtfs-route-open': {
      title: 'Linie 110 öffnen',
      body: 'Der Filter lässt Linie 110 oben stehen.',
      action: 'Öffnen Sie die erste Zeile.',
    },
    'gtfs-route-referenced-by': {
      title: 'Was auf diese Linie verweist',
      body: '„Referenced by“ listet die Einträge, die auf diese Linie verweisen, etwa ihre Fahrten.',
      action: 'Öffnen Sie „Referenced by“.',
    },
    'gtfs-route-trips-link': {
      title: 'Zu den Fahrten springen',
      body: 'Dieser Eintrag öffnet die Liste der Fahrten dieser Linie.',
      action: 'Klicken Sie auf den Eintrag der Fahrten.',
    },
    'gtfs-trip-open': {
      title: 'Fahrt öffnen',
      body: 'Eine Fahrt ist ein einzelner Lauf der Linie.',
      action: 'Öffnen Sie die erste Zeile.',
    },
    'gtfs-trip-references': {
      title: 'Was die Fahrt nutzt',
      body: '„References“ zeigt Linie, Kalender und Verlauf dieser Fahrt.',
      action: 'Öffnen Sie „References“.',
    },
    'gtfs-trip-stops': {
      title: 'Die Halte der Reihe nach',
      body: '„Stop sequence“ listet alle Halte der Fahrt mit ihren Zeiten.',
      action: 'Öffnen Sie „Stop sequence“.',
    },
    'gtfs-trip-explore': {
      title: 'Die Halte ansehen',
      body: 'Scrollen Sie durch die Halte und ihre Zeiten. Fahren Sie fort, wenn Sie fertig sind.',
    },
    'home-open': {
      title: 'Zurück zur Startkarte',
      body: 'Das Logo führt zur Startseite, der Karte aller Sammlungen.',
      action: 'Klicken Sie auf das Logo.',
    },
    'home-category-all': {
      title: 'Alle Kategorien anzeigen',
      body: 'Eine Kategorie blendet die Sammlungen der anderen aus.',
      action: 'Stellen Sie „Category“ auf alle.',
    },
    'home-layer-accommodation': {
      title: 'Ebene einschalten',
      body: 'Die Datensätze einer Sammlung erscheinen auf der Karte, wenn ihr Schalter an ist.',
      action: 'Schalten Sie „Accommodation“ ein.',
    },
    'home-layer-transit': {
      title: 'Zweite Ebene hinzufügen',
      body: 'Beide erscheinen auf derselben Karte.',
      action: 'Schalten Sie auch „STA public transport“ ein.',
    },
    'home-map-explore': {
      title: 'Zwei Ebenen, eine Karte',
      body: 'Zoomen Sie hinein, um die Punkte beider Ebenen zu sehen. Ein Klick auf einen Punkt zeigt Details.',
    },
    'table-open': {
      title: 'Zur Tabelle wechseln',
      body: 'Map, Charts und Table sind drei Arten, die Daten anzusehen.',
      action: 'Öffnen Sie „Table“.',
    },
    'picker-search-sbb': {
      title: 'Datensatz finden',
      body: 'Die Liste wird beim Tippen enger.',
      action: 'Geben Sie „by SBB“ ein und klicken Sie dann auf Weiter.',
    },
    'picker-pick-sbb': {
      title: 'Stationstabelle öffnen',
      body: 'Der statische Datensatz listet die Stationen.',
      action: 'Wählen Sie „Parking stations by SBB, static“.',
    },
    'sbb-station-search': {
      title: 'Station finden',
      body: 'Jede Zeile ist eine Station; die Suche findet sie nach Name oder Code.',
      action:
        'Geben Sie „Gümligen“ ein, klicken Sie auf „Search“ und dann auf Weiter.',
    },
    'sbb-station-open': {
      title: 'Station öffnen',
      body: 'Ihr Eintrag zeigt, was die Station ist und misst.',
      action: 'Öffnen Sie „Gümligen“.',
    },
    'sbb-measurements': {
      title: 'Ihre Messwerte',
      body: 'Der Bereich „Timeseries“ listet, was diese Station misst.',
      action: 'Öffnen Sie „Timeseries“.',
    },
    'sbb-leaves-toggle': {
      title: 'Ein Wert mit vielen Teilen',
      body: 'Diese Prognose ist ein verschachtelter Wert.',
      action: 'Klicken Sie auf „… leaves“, um seine Teile aufzulisten.',
    },
    'sbb-leaf-open': {
      title: 'Einen Teil öffnen',
      body: 'Jeder Teil öffnet sich als eigene Kurve.',
      action:
        'Öffnen Sie „predictions.0.hourlyOccupancyPrediction.0.occupancyRate“.',
    },
    'sbb-leaf-view': {
      title: 'Der Teil als Kurve',
      body: 'Dieser einzelne Wert wird über die Zeit gezeichnet. Nur ansehen: „Add to chart“ würde die Diagramme ersetzen, die wir gleich bauen.',
    },
    'selector-open': {
      title: 'Datensatz wechseln',
      body: 'Die Auswahl in der Kopfzeile führt zu einem anderen Datensatz.',
      action: 'Öffnen Sie die Auswahl.',
    },
    'picker-search-parking': {
      title: 'STA suchen',
      body: 'Die Liste wird beim Tippen enger.',
      action: 'Geben Sie „by STA“ ein und klicken Sie dann auf Weiter.',
    },
    'picker-pick-parking': {
      title: 'STA-Tabelle wählen',
      body: 'Der Text findet auch die Datensätze des öffentlichen Verkehrs von STA.',
      action: 'Wählen Sie „Parking stations by STA, static“.',
    },
    'parking-station-search': {
      title: 'Station finden',
      body: 'Die Suche findet eine Station nach Name oder Code.',
      action:
        'Geben Sie „Laurin“ ein, klicken Sie auf „Search“ und dann auf Weiter.',
    },
    'parking-station-open': {
      title: 'Station öffnen',
      body: 'P05 - Laurin ist ein Parkhaus in Bozen.',
      action: 'Öffnen Sie „P05 - Laurin“.',
    },
    'parking-measurements': {
      title: 'Ihre Messwerte',
      body: 'Der Bereich „Timeseries“ listet, was diese Station misst.',
      action: 'Öffnen Sie „Timeseries“.',
    },
    'parking-select-free': {
      title: 'Aktive Zeile ankreuzen',
      body: 'Eine ältere „free“-Zeile mit 5 Minuten Periode ist veraltet.',
      action: 'Kreuzen Sie „free“ mit 10 Minuten Periode an.',
    },
    'parking-add-to-chart': {
      title: 'An ein Diagramm senden',
      body: 'Die Seite Charts öffnet sich mit dieser Reihe.',
      action: 'Klicken Sie auf „Add to chart“.',
    },
    'charts-add-series': {
      title: 'Zeitreihe hinzufügen',
      body: 'Diagramm 1 zeigt die freien Parkplätze. Alles, was Sie hinzufügen, landet auf dieser Seite.',
      action: 'Klicken Sie auf „Add new time series“.',
    },
    'charts-tab-timeseries': {
      title: 'Bei den Daten beginnen',
      body: 'Dieser Reiter sucht nach der Art der Messung.',
      action: 'Wählen Sie „By timeseries“.',
    },
    'charts-type-search': {
      title: 'Messung finden',
      body: '„echarging-plug-status-ocpi“ ist der Status eines Ladesteckers.',
      action:
        'Geben Sie „echarging-plug-status-ocpi“ ein und klicken Sie dann auf Weiter.',
    },
    'charts-type-open': {
      title: 'Öffnen',
      body: 'Eine Messung listet die Stationen, die sie melden.',
      action: 'Öffnen Sie „echarging-plug-status-ocpi“.',
    },
    'charts-station-filter': {
      title: 'Auf einen Stecker eingrenzen',
      body: '254970 ist der Code eines Neogy-Steckers.',
      action: 'Geben Sie „254970“ ein und klicken Sie dann auf Weiter.',
    },
    'charts-plug-select': {
      title: 'Stecker-Status ankreuzen',
      body: 'Diese Reihe ist Text, etwa AVAILABLE oder CHARGING. Sie wird als Statusband unter der Kurve gezeichnet.',
      action: 'Kreuzen Sie den Stecker an.',
    },
    'charts-tray-add': {
      title: 'Zu Diagramm 1 hinzufügen',
      body: 'Die Ablage unten zeigt, welches Diagramm die Auswahl bekommt.',
      action: 'Klicken Sie auf „Add series“.',
    },
    'charts-add-chart': {
      title: 'Ein zweites Diagramm',
      body: 'Verschiedene Datenarten brauchen ein eigenes Diagramm.',
      action: 'Klicken Sie auf „Add chart“.',
    },
    'charts-parts-search': {
      title: 'Jetzt die Prognose',
      body: '„predictedForecastedOccupancy“ ist die SBB-Prognose.',
      action:
        'Geben Sie „predictedForecastedOccupancy“ ein und klicken Sie dann auf Weiter.',
    },
    'charts-parts-open': {
      title: 'Prognose öffnen',
      body: 'Sie listet die Stationen mit einer Prognose.',
      action: 'Öffnen Sie „predictedForecastedOccupancy“.',
    },
    'charts-parts-station': {
      title: 'Gümligen finden',
      body: '07003 ist der Code von Gümligen.',
      action: 'Geben Sie „07003“ ein und klicken Sie dann auf Weiter.',
    },
    'charts-parts-choose': {
      title: 'Teile auswählen',
      body: 'Ein JSON-Wert passt nicht als Ganzes in ein Diagramm.',
      action: 'Klicken Sie auf „Choose parts“.',
    },
    'charts-parts-leaf': {
      title: 'Teil ankreuzen',
      body: 'Es ist eine Zahl, daher wird sie als Kurve gezeichnet.',
      action:
        'Kreuzen Sie „predictions.0.hourlyOccupancyPrediction.0.occupancyRate“ an.',
    },
    'charts-tray-add-2': {
      title: 'An Diagramm 2 senden',
      body: 'Die Ablage bestimmt, welches Diagramm die Auswahl bekommt.',
      action: 'Wählen Sie „Chart 2“ und klicken Sie dann auf „Add series“.',
    },
    'charts-result': {
      title: 'Ihre zwei Diagramme',
      body: 'Diagramm 1 zeigt die Parkplätze und den Steckerstatus, Diagramm 2 die Prognose. Der Link in der Adressleiste teilt genau diese Ansicht.',
    },
    'charts-to-map': {
      title: 'Zurück zur Karte',
      body: 'Map, Charts und Table liegen in einem Umschalter.',
      action: 'Öffnen Sie „Map“.',
    },
    'home-to-table': {
      title: 'Jetzt die Tabelle',
      body: 'Die Tabelle beginnt mit der Wahl eines Datensatzes.',
      action: 'Öffnen Sie „Table“.',
    },
    'picker-search-vehicle': {
      title: 'Erneut suchen',
      body: 'Zwei Datensätze passen: der JSON-Feed und der Protobuf-Feed.',
      action:
        'Ersetzen Sie den Text durch „vehicle position“ und klicken Sie dann auf Weiter.',
    },
    'picker-pick-vehicle': {
      title: 'Live-Feed wählen',
      body: 'Der JSON-Feed zeigt die Fahrzeuge in einer Liste und auf einer Karte.',
      action: 'Wählen Sie „STA vehicle positions (GTFS-RT JSON)“.',
    },
    'vehicle-open': {
      title: 'Fahrzeuge in diesem Moment',
      body: 'Dies sind die Fahrzeuge, die jetzt im Einsatz sind; Liste und Karte aktualisieren sich selbst.',
      action: 'Öffnen Sie die erste Zeile.',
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
  },
  openers: {
    'add-series-close':
      'Auf dem Telefon verdeckt das Hinzufügen-Panel die Diagramme. Schließen Sie es, um sie zu sehen.',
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
