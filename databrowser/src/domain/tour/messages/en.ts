// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourMessages } from './types';

const en: TourMessages = {
  chrome: {
    next: 'Next',
    back: 'Back',
    done: 'Done',
    skipStep: 'Skip this step',
    nextHint: 'Next: {hint}',
    continueTour: 'Continue the tour',
    close: 'Close tour',
    skipPart: 'Skip this part',
    stepCount: 'Step {current} of {total}',
    partCount: 'Part {current} of {total}',
    continuePrompt: 'Continue the tour?',
    continue: 'Continue',
    decline: 'No thanks',
    lost: 'This step is on another page.',
    goThere: 'Go there',
    guardNotice:
      "You're in the tour. Follow the highlighted step, or leave the tour to go there.",
    stayInTour: 'Stay in the tour',
    leaveAndGo: 'Leave the tour and go there',
    backToTour: 'Back to the tour',
    leaveTour: 'Leave the tour',
  },
  steps: {
    'gtfs-routes-tab': {
      title: 'The timetable tables',
      body: 'A GTFS timetable is a set of tables, one per kind of record.',
      action: 'Open “Routes”.',
    },
    'gtfs-filter-open': {
      title: 'Filter live data',
      body: 'These filters ask the timetable service directly.',
      action: 'Open “Filters”.',
    },
    'gtfs-filter-add': {
      title: 'Add a filter',
      body: 'A filter is a list of conditions.',
      action: 'Press “Add a new filter”.',
    },
    'gtfs-filter-fill': {
      title: 'Set the condition',
      body: 'A condition is a column, an operator and a value.',
      action: 'Choose “Route short name”, “=” and 110, then press “Filter”.',
    },
    'gtfs-filter-result': {
      title: 'Live result',
      body: 'The count shows how many routes match. The list asks the service again each time you change a filter.',
      nextHint: 'route 110',
    },
    'gtfs-route-open': {
      title: 'Open route 110',
      body: 'The filter leaves route 110 at the top.',
      action: 'Open the first row.',
    },
    'gtfs-route-referenced-by': {
      title: 'What points to this route',
      body: '“Referenced by” lists the records that point to this route, such as its trips.',
      action: 'Open “Referenced by”.',
    },
    'gtfs-route-trips-link': {
      title: 'Jump to its trips',
      body: "This entry opens the list of this route's trips.",
      action: 'Click the entry for the trips.',
    },
    'gtfs-trip-open': {
      title: 'Open a trip',
      body: 'A trip is one run of the route.',
      action: 'Open the first row.',
    },
    'gtfs-trip-references': {
      title: 'What the trip uses',
      body: '“References” shows the route, the calendar and the shape of this trip.',
      action: 'Open “References”.',
    },
    'gtfs-trip-stops': {
      title: 'The stops in order',
      body: '“Stop sequence” lists every stop of the trip with its times.',
      action: 'Open “Stop sequence”.',
    },
    'gtfs-trip-explore': {
      title: 'Look at the stops',
      body: 'Scroll through the stops and their times. Continue when you are done.',
    },
    'home-open': {
      title: 'Back to the home map',
      body: 'The logo takes you home, to the map of all collections.',
      action: 'Click the logo.',
    },
    'home-category-all': {
      title: 'Show all categories',
      body: 'A category hides the collections of the others.',
      action: 'Set “Category” to all.',
    },
    'home-layer-accommodation': {
      title: 'Switch on a layer',
      body: "A collection's datasets appear on the map when its switch is on.",
      action: 'Turn on “Accommodation”.',
    },
    'home-layer-transit': {
      title: 'Add a second layer',
      body: 'Both appear together on the same map.',
      action: 'Turn on “STA public transport” too.',
    },
    'home-map-explore': {
      title: 'Two layers, one map',
      body: 'Zoom in to see the points of both layers. Press a point to see its details.',
    },
    'table-open': {
      title: 'Switch to the table view',
      body: 'Map, Charts and Table are three ways to look at the data.',
      action: 'Open “Table”.',
    },
    'picker-search-vehicle': {
      title: 'Find a dataset',
      body: 'The list narrows as you type. Two datasets match: the JSON feed and the protobuf one.',
      action: 'Type “vehicle position”.',
    },
    'picker-pick-vehicle': {
      title: 'Pick the live feed',
      body: 'The JSON feed shows the vehicles in a list and on a map.',
      action: 'Choose “STA vehicle positions (GTFS-RT JSON)”.',
    },
    'vehicle-open': {
      title: 'Vehicles right now',
      body: 'These are the vehicles in service now; list and map refresh on their own.',
      action: 'Open the first row.',
    },
    'vehicle-detail': {
      title: 'One vehicle',
      body: 'You see its route, trip and position, and the map follows it live.',
    },
    'selector-open': {
      title: 'Switch dataset',
      body: 'The selector in the header takes you to another dataset.',
      action: 'Open the selector.',
    },
    'picker-search-sbb': {
      title: 'Search for SBB',
      body: 'The list narrows as you type.',
      action: 'Type “SBB”.',
    },
    'picker-pick-sbb': {
      title: 'Open the station table',
      body: 'The static dataset lists the stations.',
      action: 'Pick “Parking stations by SBB, static”.',
    },
    'sbb-station-search': {
      title: 'Find a station',
      body: 'Each row is one station; the search finds one by name or code.',
      action: 'Type “Eglisau”, then press “Search”.',
    },
    'sbb-station-open': {
      title: 'Open the station',
      body: 'Its record shows what the station is and measures.',
      action: 'Open “Eglisau”.',
    },
    'sbb-measurements': {
      title: 'Its measurements',
      body: 'The “Timeseries” section lists what this station measures.',
      action: 'Open “Timeseries”.',
    },
    'sbb-leaves-toggle': {
      title: 'A value with many parts',
      body: 'This forecast is a nested value.',
      action: 'Press “… leaves” to list its parts.',
    },
    'sbb-leaf-open': {
      title: 'Open one part',
      body: 'Each part opens as a curve of its own.',
      action: 'Open the first “occupancyRate”.',
    },
    'sbb-leaf-view': {
      title: 'The part as a curve',
      body: 'This single value of the forecast is plotted over time.',
    },
    'series-selector-open': {
      title: 'Another dataset',
      body: 'Next comes a table of timeseries: one row per measured series.',
      action: 'Open the selector.',
    },
    'picker-search-series': {
      title: 'Search for bike parking',
      body: "STA's bike parking locations report their free places every 10 minutes.",
      action: 'Type “bike parking locations”.',
    },
    'picker-pick-series': {
      title: 'Pick the timeseries',
      body: 'The static dataset lists the places, the timeseries one what they measure.',
      action: 'Choose “Bike parking locations by STA, timeseries”.',
    },
    'series-select-rows': {
      title: 'Tick some series',
      body: 'Each row is one series with its latest value.',
      action: 'Tick two rows.',
    },
    'series-add-to-chart': {
      title: 'Send them to a chart',
      body: 'The Charts page opens with these series in chart 1.',
      action: 'Press “Add to chart”.',
    },
    'charts-add-series': {
      title: 'Add a time series',
      body: 'Chart 1 shows the series you ticked. Everything you add goes onto this page.',
      action: 'Press “Add new time series”.',
    },
    'charts-station-search': {
      title: 'Find a station',
      body: 'The panel searches every station by name or code.',
      action: 'Type “Eglisau”.',
    },
    'charts-station-open': {
      title: 'Open the car park',
      body: 'Eglisau is the SBB car park from before.',
      action: 'Open “Eglisau (SBB:03402)”.',
    },
    'charts-leaf-select': {
      title: 'Tick a part of the forecast',
      body: 'Each part of the forecast is a series of its own here.',
      action: 'Tick the first “occupancyRate”.',
    },
    'charts-tray-new': {
      title: 'A chart of its own',
      body: 'Here you choose which chart gets the pick.',
      action: 'Choose “A new chart”.',
    },
    'charts-tray-add': {
      title: 'Add it to a new chart',
      body: 'The part gets a chart of its own, chart 2.',
      action: 'Press “Add series”.',
    },
    'charts-close-panel': {
      title: 'See your charts',
      body: 'The panel stays open for more picks until you close it.',
      action: 'Close the panel.',
    },
    'charts-result': {
      title: 'Your two charts',
      body: 'Chart 1 has the free bike places, chart 2 the forecast part. The link in the address bar shares exactly this view.',
    },
    end: {
      title: 'That is the tour',
      body: "You have seen the catalog, a token, the Databrowser and the charts. Open “What's new” again at any time.",
    },
  },
  alternatives: {
    'gtfs-routes-tab': {
      title: 'The timetable service is down',
      body: 'The service does not answer right now. Press Next to continue with the map.',
    },
    'sbb-station-open': {
      title: 'Search for the station',
      body: 'Type “Eglisau” in the search.',
    },
  },
  openers: {
    'add-series-close':
      'On a phone the add panel covers the charts. Close it to see them.',
    'dataset-search-open':
      'On a phone the search is behind the magnifier. Press it.',
    'home-sheet-toggle':
      'On a phone the list is a sheet at the bottom. Press its title bar.',
    'charts-rail-toggle':
      'On a phone the series list and its add button are folded. Press this bar.',
    'toolbox-close':
      'On a phone the panel covers the list. Close it to see the list.',
    'live-mode':
      'On a phone you see the list or the map, one at a time. Use these buttons to switch.',
  },
};

export default en;
