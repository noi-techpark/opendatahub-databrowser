// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourMessages } from './types';

const en: TourMessages = {
  chrome: {
    next: 'Next',
    back: 'Back',
    done: 'Done',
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
      body: 'A GTFS timetable is a set of tables. Open “Routes”.',
    },
    'gtfs-filter-open': {
      title: 'Filter live data',
      body: 'These filters ask the timetable service directly. Open “Filters”.',
    },
    'gtfs-filter-add': {
      title: 'Add a filter',
      body: 'Press “Add a new filter” to start a condition.',
    },
    'gtfs-filter-fill': {
      title: 'Set the condition',
      body: 'Choose “Route short name”, the operator “=” and the value 110, then press “Filter”.',
    },
    'gtfs-filter-result': {
      title: 'Live result',
      body: 'The count shows how many routes match. The list asks the service again each time you change a filter.',
    },
    'gtfs-route-open': {
      title: 'Open route 110',
      body: 'Open the row to see this route in detail.',
    },
    'gtfs-route-referenced-by': {
      title: 'What points to this route',
      body: '“Referenced by” lists the records that point to this route, such as its trips. Open it.',
    },
    'gtfs-route-trips-link': {
      title: 'Jump to its trips',
      body: "Click the entry for the trips. It opens the list of this route's trips.",
    },
    'gtfs-trip-open': {
      title: 'Open a trip',
      body: 'A trip is one run of the route. Open “Bronzolo per Z.I.Laives”.',
    },
    'gtfs-trip-references': {
      title: 'What the trip uses',
      body: '“References” shows the route, the calendar and the shape of this trip. Open it.',
    },
    'gtfs-trip-stops': {
      title: 'The stops in order',
      body: '“Stop sequence” lists every stop of the trip with its times.',
    },
    'home-open': {
      title: 'Back to the home map',
      body: 'The logo takes you home, to the map of all collections.',
    },
    'home-category-all': {
      title: 'Show all categories',
      body: 'Set “Category” to all, so both collections appear in the list.',
    },
    'home-layer-accommodation': {
      title: 'Switch on a layer',
      body: 'Turn on “Accommodation” with its switch. Its datasets appear on the map.',
    },
    'home-layer-transit': {
      title: 'Add a second layer',
      body: 'Turn on “STA public transport” too. Both appear together on the same map.',
    },
    'home-map': {
      title: 'Two layers, one map',
      body: 'Zoom in to see the points of both layers. Press a point to see its details.',
    },
    'table-open': {
      title: 'Switch to the table view',
      body: 'Map, Charts and Table are three ways to look at the data. Open “Table”.',
    },
    'picker-search-sbb': {
      title: 'Find a dataset',
      body: 'Type “by SBB”. The list narrows as you type.',
    },
    'picker-pick-sbb': {
      title: 'Open the station table',
      body: 'Pick “Parking stations by SBB, static”.',
    },
    'sbb-station-open': {
      title: 'Open a station',
      body: 'Each row is one station. Open “Gümligen”.',
    },
    'sbb-measurements': {
      title: 'Its measurements',
      body: 'The “Timeseries” section lists what this station measures. Open it.',
    },
    'sbb-leaves-toggle': {
      title: 'A value with many parts',
      body: 'This forecast is a nested value. Press “… leaves” to list its parts.',
    },
    'sbb-leaf-open': {
      title: 'Open one part',
      body: 'Open the part “predictions.0.hourlyOccupancyPrediction.0.occupancyRate” to see it as a curve. Do not press “Add to chart” yet.',
    },
    'sbb-leaf-view': {
      title: 'The part as a curve',
      body: 'This single value is plotted over time. Only look for now: “Add to chart” would replace the charts we build next.',
    },
    'selector-open': {
      title: 'Switch dataset',
      body: 'The selector in the header takes you to another dataset. Open it.',
    },
    'picker-search-parking': {
      title: 'Search for STA',
      body: 'Type “by STA”.',
    },
    'picker-pick-parking': {
      title: 'Pick the STA table',
      body: 'Choose “Parking stations by STA, static”.',
    },
    'parking-station-open': {
      title: 'Open a station',
      body: 'Open “P05 - Laurin”, the first row.',
    },
    'parking-measurements': {
      title: 'Its measurements',
      body: 'Open the “Timeseries” section of this station.',
    },
    'parking-select-free': {
      title: 'Tick the live row',
      body: 'Tick “free” with a 10-minute period. An older “free” row with a 5-minute period is outdated.',
    },
    'parking-add-to-chart': {
      title: 'Send it to a chart',
      body: 'Press “Add to chart”. The Charts page opens with this series.',
    },
    'charts-chart-1': {
      title: 'Chart 1',
      body: 'The free parking places are plotted over time. Everything you add next goes onto this page.',
    },
    'charts-add-series': {
      title: 'Add a time series',
      body: 'Press “Add new time series” to open the add panel.',
    },
    'charts-tab-timeseries': {
      title: 'Start from the data',
      body: 'Choose “By timeseries” to search by the kind of measurement.',
    },
    'charts-type-search': {
      title: 'Find the measurement',
      body: 'Type “echarging-plug-status-ocpi”, the status of a charging plug.',
    },
    'charts-type-open': {
      title: 'Open it',
      body: 'Open the measurement to see its stations.',
    },
    'charts-station-filter': {
      title: 'Narrow to one plug',
      body: 'Type “254970” to find the Neogy plug.',
    },
    'charts-plug-select': {
      title: 'Tick the plug status',
      body: 'This series is text, such as AVAILABLE or CHARGING. It is drawn as a state band under the curve.',
    },
    'charts-tray-add': {
      title: 'Add it to chart 1',
      body: 'The tray says where the pick goes. Keep “Chart 1” and press “Add”.',
    },
    'charts-add-chart': {
      title: 'A second chart',
      body: 'Different kinds of data need their own chart. Press “Add chart”.',
    },
    'charts-parts-search': {
      title: 'Now the forecast',
      body: 'Search “predictedForecastedOccupancy”, the SBB forecast, and open it.',
    },
    'charts-parts-choose': {
      title: 'Choose its parts',
      body: 'Type “07003” to find Gümligen. A JSON value cannot go in whole, so press “Choose parts”.',
    },
    'charts-parts-leaf': {
      title: 'Tick the part',
      body: 'Tick “predictions.0.hourlyOccupancyPrediction.0.occupancyRate”. It is a number, so it is drawn as a curve.',
    },
    'charts-tray-add-2': {
      title: 'Send it to chart 2',
      body: 'In the tray choose “Chart 2”, then press “Add”.',
    },
    'charts-result': {
      title: 'Your two charts',
      body: 'Chart 1 has the parking places and the plug state, chart 2 the forecast. The link in the address bar shares exactly this view.',
    },
    'charts-to-map': {
      title: 'Back to the home map',
      body: 'Map, Charts and Table sit in one switch. Open “Map”.',
    },
    'home-to-table': {
      title: 'Now the table',
      body: 'Open “Table” to choose a dataset.',
    },
    'picker-search-vehicle': {
      title: 'Search again',
      body: 'Replace the text with “vehicle position”.',
    },
    'picker-pick-vehicle': {
      title: 'Pick the live feed',
      body: 'Choose “STA vehicle positions (GTFS-RT JSON)”, not the protobuf one.',
    },
    'vehicles-list': {
      title: 'Vehicles right now',
      body: 'These are the vehicles in service now. List and map refresh on their own.',
    },
    'vehicle-open': {
      title: 'Open a vehicle',
      body: 'Open the first row to see one vehicle in detail.',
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
    'vehicle-detail': {
      title: 'The vehicle left the feed',
      body: 'This vehicle just left the feed. Go back and open another one.',
    },
  },
  openers: {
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
