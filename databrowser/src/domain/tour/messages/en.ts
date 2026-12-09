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
    'picker-search-sbb': {
      title: 'Find a dataset',
      body: 'The list narrows as you type.',
      action: 'Type “by SBB”, then press Next.',
    },
    'picker-pick-sbb': {
      title: 'Open the station table',
      body: 'The static dataset lists the stations.',
      action: 'Pick “Parking stations by SBB, static”.',
    },
    'sbb-station-search': {
      title: 'Find a station',
      body: 'Each row is one station; the search finds one by name or code.',
      action: 'Type “Gümligen”, press “Search”, then press Next.',
    },
    'sbb-station-open': {
      title: 'Open the station',
      body: 'Its record shows what the station is and measures.',
      action: 'Open “Gümligen”.',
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
      action: 'Open “predictions.0.hourlyOccupancyPrediction.0.occupancyRate”.',
    },
    'sbb-leaf-view': {
      title: 'The part as a curve',
      body: 'This single value is plotted over time. Only look for now: “Add to chart” would replace the charts we build next.',
    },
    'selector-open': {
      title: 'Switch dataset',
      body: 'The selector in the header takes you to another dataset.',
      action: 'Open the selector.',
    },
    'picker-search-parking': {
      title: 'Search for STA',
      body: 'The list narrows as you type.',
      action: 'Type “by STA”, then press Next.',
    },
    'picker-pick-parking': {
      title: 'Pick the STA table',
      body: 'The text also matches the STA public transport datasets.',
      action: 'Choose “Parking stations by STA, static”.',
    },
    'parking-station-search': {
      title: 'Find a station',
      body: 'The search finds a station by name or code.',
      action: 'Type “Laurin”, press “Search”, then press Next.',
    },
    'parking-station-open': {
      title: 'Open the station',
      body: 'P05 - Laurin is a car park in Bolzano.',
      action: 'Open “P05 - Laurin”.',
    },
    'parking-measurements': {
      title: 'Its measurements',
      body: 'The “Timeseries” section lists what this station measures.',
      action: 'Open “Timeseries”.',
    },
    'parking-select-free': {
      title: 'Tick the live row',
      body: 'An older “free” row with a 5-minute period is outdated.',
      action: 'Tick “free” with a 10-minute period.',
    },
    'parking-add-to-chart': {
      title: 'Send it to a chart',
      body: 'The Charts page opens with this series.',
      action: 'Press “Add to chart”.',
    },
    'charts-add-series': {
      title: 'Add a time series',
      body: 'Chart 1 shows the free parking places. Everything you add goes onto this page.',
      action: 'Press “Add new time series”.',
    },
    'charts-tab-timeseries': {
      title: 'Start from the data',
      body: 'This tab searches by the kind of measurement.',
      action: 'Choose “By timeseries”.',
    },
    'charts-type-search': {
      title: 'Find the measurement',
      body: '“echarging-plug-status-ocpi” is the status of a charging plug.',
      action: 'Type “echarging-plug-status-ocpi”, then press Next.',
    },
    'charts-type-open': {
      title: 'Open it',
      body: 'A measurement lists the stations that report it.',
      action: 'Open “echarging-plug-status-ocpi”.',
    },
    'charts-station-filter': {
      title: 'Narrow to one plug',
      body: '254970 is the code of a Neogy plug.',
      action: 'Type “254970”, then press Next.',
    },
    'charts-plug-select': {
      title: 'Tick the plug status',
      body: 'This series is text, such as AVAILABLE or CHARGING. It is drawn as a state band under the curve.',
      action: 'Tick the plug.',
    },
    'charts-tray-add': {
      title: 'Add it to chart 1',
      body: 'The tray below says which chart gets the pick.',
      action: 'Press “Add series”.',
    },
    'charts-add-chart': {
      title: 'A second chart',
      body: 'Different kinds of data need their own chart.',
      action: 'Press “Add chart”.',
    },
    'charts-parts-search': {
      title: 'Now the forecast',
      body: '“predictedForecastedOccupancy” is the SBB forecast.',
      action: 'Type “predictedForecastedOccupancy”, then press Next.',
    },
    'charts-parts-open': {
      title: 'Open the forecast',
      body: 'It lists the stations with a forecast.',
      action: 'Open “predictedForecastedOccupancy”.',
    },
    'charts-parts-station': {
      title: 'Find Gümligen',
      body: '07003 is the code of Gümligen.',
      action: 'Type “07003”, then press Next.',
    },
    'charts-parts-choose': {
      title: 'Choose its parts',
      body: 'A JSON value cannot go into a chart whole.',
      action: 'Press “Choose parts”.',
    },
    'charts-parts-leaf': {
      title: 'Tick the part',
      body: 'It is a number, so it is drawn as a curve.',
      action: 'Tick “predictions.0.hourlyOccupancyPrediction.0.occupancyRate”.',
    },
    'charts-tray-add-2': {
      title: 'Send it to chart 2',
      body: 'The tray decides which chart gets the pick.',
      action: 'Choose “Chart 2”, then press “Add series”.',
    },
    'charts-result': {
      title: 'Your two charts',
      body: 'Chart 1 has the parking places and the plug state, chart 2 the forecast. The link in the address bar shares exactly this view.',
    },
    'charts-to-map': {
      title: 'Back to the home map',
      body: 'Map, Charts and Table sit in one switch.',
      action: 'Open “Map”.',
    },
    'home-to-table': {
      title: 'Now the table',
      body: 'The table side starts with the choice of a dataset.',
      action: 'Open “Table”.',
    },
    'picker-search-vehicle': {
      title: 'Search again',
      body: 'Two datasets match: the JSON feed and the protobuf one.',
      action: 'Replace the text with “vehicle position”, then press Next.',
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
      body: 'Type “Gümligen” in the search.',
    },
    'parking-station-open': {
      title: 'Search for the station',
      body: 'Type “Laurin” in the search.',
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
