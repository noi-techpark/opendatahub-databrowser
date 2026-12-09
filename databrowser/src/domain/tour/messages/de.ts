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
    guardNotice:
      'Sie sind in der Tour. Folgen Sie dem hervorgehobenen Schritt oder beenden Sie die Tour, um dorthin zu gehen.',
    stayInTour: 'In der Tour bleiben',
    leaveAndGo: 'Tour beenden und dorthin gehen',
    backToTour: 'Zurück zur Tour',
    leaveTour: 'Tour verlassen',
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
    'picker-search-vehicle': {
      title: 'Datensatz finden',
      body: 'Die Liste wird beim Tippen enger. Zwei Datensätze passen: der JSON-Feed und der Protobuf-Feed.',
      action: 'Geben Sie „vehicle position“ ein.',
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
    'selector-open': {
      title: 'Datensatz wechseln',
      body: 'Die Auswahl in der Kopfzeile führt zu einem anderen Datensatz.',
      action: 'Öffnen Sie die Auswahl.',
    },
    'picker-search-sbb': {
      title: 'SBB suchen',
      body: 'Die Liste wird beim Tippen enger.',
      action: 'Geben Sie „SBB“ ein.',
    },
    'picker-pick-sbb': {
      title: 'Stationstabelle öffnen',
      body: 'Der statische Datensatz listet die Stationen.',
      action: 'Wählen Sie „Parking stations by SBB, static“.',
    },
    'sbb-station-search': {
      title: 'Station finden',
      body: 'Jede Zeile ist eine Station; die Suche findet sie nach Name oder Code.',
      action: 'Geben Sie „Eglisau“ ein und klicken Sie dann auf „Search“.',
    },
    'sbb-station-open': {
      title: 'Station öffnen',
      body: 'Ihr Eintrag zeigt, was die Station ist und misst.',
      action: 'Öffnen Sie „Eglisau“.',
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
      action: 'Öffnen Sie die erste „occupancyRate“.',
    },
    'sbb-leaf-view': {
      title: 'Der Teil als Kurve',
      body: 'Dieser einzelne Wert der Prognose wird über die Zeit gezeichnet.',
    },
    'series-selector-open': {
      title: 'Ein anderer Datensatz',
      body: 'Jetzt eine Tabelle mit Zeitreihen: eine Zeile pro gemessener Reihe.',
      action: 'Öffnen Sie die Auswahl.',
    },
    'picker-search-series': {
      title: 'Fahrradparkplätze suchen',
      body: 'Die Fahrradparkplätze von STA melden alle 10 Minuten ihre freien Plätze.',
      action: 'Geben Sie „bike parking locations“ ein.',
    },
    'picker-pick-series': {
      title: 'Zeitreihen wählen',
      body: 'Der statische Datensatz listet die Orte, der Zeitreihen-Datensatz, was sie messen.',
      action: 'Wählen Sie „Bike parking locations by STA, timeseries“.',
    },
    'series-select-rows': {
      title: 'Reihen ankreuzen',
      body: 'Jede Zeile ist eine Reihe mit ihrem letzten Wert.',
      action: 'Kreuzen Sie zwei Zeilen an.',
    },
    'series-add-to-chart': {
      title: 'An ein Diagramm senden',
      body: 'Die Seite Charts öffnet sich mit diesen Reihen in Diagramm 1.',
      action: 'Klicken Sie auf „Add to chart“.',
    },
    'charts-add-series': {
      title: 'Zeitreihe hinzufügen',
      body: 'Diagramm 1 zeigt die angekreuzten Reihen. Alles, was Sie hinzufügen, landet auf dieser Seite.',
      action: 'Klicken Sie auf „Add new time series“.',
    },
    'charts-station-search': {
      title: 'Station finden',
      body: 'Das Panel sucht jede Station nach Name oder Code.',
      action: 'Geben Sie „Eglisau“ ein.',
    },
    'charts-station-open': {
      title: 'Parkplatz öffnen',
      body: 'Eglisau ist der SBB-Parkplatz von vorhin.',
      action: 'Öffnen Sie „Eglisau (SBB:03402)“.',
    },
    'charts-leaf-select': {
      title: 'Einen Teil der Prognose ankreuzen',
      body: 'Hier ist jeder Teil der Prognose eine eigene Reihe.',
      action: 'Kreuzen Sie die erste „occupancyRate“ an.',
    },
    'charts-tray-new': {
      title: 'Ein eigenes Diagramm',
      body: 'Hier wählen Sie, welches Diagramm die Auswahl bekommt.',
      action: 'Wählen Sie „A new chart“.',
    },
    'charts-tray-add': {
      title: 'Zu einem neuen Diagramm hinzufügen',
      body: 'Der Teil bekommt ein eigenes Diagramm, Diagramm 2.',
      action: 'Klicken Sie auf „Add series“.',
    },
    'charts-close-panel': {
      title: 'Ihre Diagramme ansehen',
      body: 'Das Panel bleibt für weitere Auswahl offen, bis Sie es schließen.',
      action: 'Schließen Sie das Panel.',
    },
    'charts-result': {
      title: 'Ihre zwei Diagramme',
      body: 'Diagramm 1 zeigt die freien Fahrradplätze, Diagramm 2 den Teil der Prognose. Der Link in der Adressleiste teilt genau diese Ansicht.',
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
      body: 'Geben Sie „Eglisau“ in die Suche ein.',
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
