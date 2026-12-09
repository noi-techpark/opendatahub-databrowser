// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourMessages } from './types';

const it: TourMessages = {
  chrome: {
    next: 'Avanti',
    back: 'Indietro',
    done: 'Fine',
    skipStep: 'Salta questo passaggio',
    nextHint: 'Poi: {hint}',
    continueTour: 'Continua il tour',
    close: 'Chiudi il tour',
    skipPart: 'Salta questa parte',
    stepCount: 'Passo {current} di {total}',
    partCount: 'Parte {current} di {total}',
    continuePrompt: 'Continuare il tour?',
    continue: 'Continua',
    decline: 'No, grazie',
    lost: "Questo passaggio è in un'altra pagina.",
    goThere: 'Vai',
  },
  steps: {
    'gtfs-routes-tab': {
      title: 'Le tabelle degli orari',
      body: 'Un orario GTFS è un insieme di tabelle, una per tipo di record.',
      action: 'Apri “Routes”.',
    },
    'gtfs-filter-open': {
      title: 'Filtra i dati dal vivo',
      body: 'Questi filtri interrogano direttamente il servizio degli orari.',
      action: 'Apri “Filters”.',
    },
    'gtfs-filter-add': {
      title: 'Aggiungi un filtro',
      body: 'Un filtro è un elenco di condizioni.',
      action: 'Premi “Add a new filter”.',
    },
    'gtfs-filter-fill': {
      title: 'Imposta la condizione',
      body: 'Una condizione è una colonna, un operatore e un valore.',
      action: 'Scegli “Route short name”, “=” e 110, poi premi “Filter”.',
    },
    'gtfs-filter-result': {
      title: 'Risultato dal vivo',
      body: "Il conteggio indica quante linee corrispondono. L'elenco interroga di nuovo il servizio a ogni modifica.",
      nextHint: 'la linea 110',
    },
    'gtfs-route-open': {
      title: 'Apri la linea 110',
      body: 'Il filtro lascia la linea 110 in cima.',
      action: 'Apri la prima riga.',
    },
    'gtfs-route-referenced-by': {
      title: 'Che cosa punta a questa linea',
      body: '“Referenced by” elenca i record che puntano a questa linea, per esempio le sue corse.',
      action: 'Apri “Referenced by”.',
    },
    'gtfs-route-trips-link': {
      title: 'Vai alle sue corse',
      body: "Questa voce apre l'elenco delle corse di questa linea.",
      action: 'Clicca la voce delle corse.',
    },
    'gtfs-trip-open': {
      title: 'Apri una corsa',
      body: 'Una corsa è un singolo viaggio della linea.',
      action: 'Apri la prima riga.',
    },
    'gtfs-trip-references': {
      title: 'Che cosa usa la corsa',
      body: '“References” mostra la linea, il calendario e il tracciato di questa corsa.',
      action: 'Apri “References”.',
    },
    'gtfs-trip-stops': {
      title: 'Le fermate in ordine',
      body: '“Stop sequence” elenca tutte le fermate della corsa con i loro orari.',
      action: 'Apri “Stop sequence”.',
    },
    'gtfs-trip-explore': {
      title: 'Guarda le fermate',
      body: 'Scorri le fermate e i loro orari. Continua quando hai finito.',
    },
    'home-open': {
      title: 'Torna alla mappa iniziale',
      body: 'Il logo ti porta alla home, la mappa di tutte le raccolte.',
      action: 'Clicca il logo.',
    },
    'home-category-all': {
      title: 'Mostra tutte le categorie',
      body: 'Una categoria nasconde le raccolte delle altre.',
      action: 'Imposta “Category” su tutte.',
    },
    'home-layer-accommodation': {
      title: 'Attiva un livello',
      body: 'I dataset di una raccolta compaiono sulla mappa quando il suo interruttore è attivo.',
      action: 'Attiva “Accommodation”.',
    },
    'home-layer-transit': {
      title: 'Aggiungi un secondo livello',
      body: 'Entrambi compaiono sulla stessa mappa.',
      action: 'Attiva anche “STA public transport”.',
    },
    'home-map-explore': {
      title: 'Due livelli, una mappa',
      body: 'Ingrandisci per vedere i punti di entrambi i livelli. Premi un punto per i dettagli.',
    },
    'table-open': {
      title: 'Passa alla tabella',
      body: 'Map, Charts e Table sono tre modi di guardare i dati.',
      action: 'Apri “Table”.',
    },
    'picker-search-sbb': {
      title: 'Trova un dataset',
      body: "L'elenco si restringe mentre scrivi.",
      action: 'Scrivi “by SBB”, poi premi Avanti.',
    },
    'picker-pick-sbb': {
      title: 'Apri la tabella delle stazioni',
      body: 'Il dataset statico elenca le stazioni.',
      action: 'Scegli “Parking stations by SBB, static”.',
    },
    'sbb-station-search': {
      title: 'Trova una stazione',
      body: 'Ogni riga è una stazione; la ricerca la trova per nome o codice.',
      action: 'Scrivi “Gümligen”, premi “Search”, poi premi Avanti.',
    },
    'sbb-station-open': {
      title: 'Apri la stazione',
      body: "Il suo record mostra che cos'è la stazione e che cosa misura.",
      action: 'Apri “Gümligen”.',
    },
    'sbb-measurements': {
      title: 'Le sue misure',
      body: 'La sezione “Timeseries” elenca ciò che questa stazione misura.',
      action: 'Apri “Timeseries”.',
    },
    'sbb-leaves-toggle': {
      title: 'Un valore con molte parti',
      body: 'Questa previsione è un valore annidato.',
      action: 'Premi “… leaves” per elencarne le parti.',
    },
    'sbb-leaf-open': {
      title: 'Apri una parte',
      body: 'Ogni parte si apre come curva a sé.',
      action: 'Apri “predictions.0.hourlyOccupancyPrediction.0.occupancyRate”.',
    },
    'sbb-leaf-view': {
      title: 'La parte come curva',
      body: 'Questo singolo valore è tracciato nel tempo. Per ora guarda soltanto: “Add to chart” sostituirebbe i grafici che costruiamo dopo.',
    },
    'selector-open': {
      title: 'Cambia dataset',
      body: "Il selettore nell'intestazione porta a un altro dataset.",
      action: 'Apri il selettore.',
    },
    'picker-search-parking': {
      title: 'Cerca STA',
      body: "L'elenco si restringe mentre scrivi.",
      action: 'Scrivi “by STA”, poi premi Avanti.',
    },
    'picker-pick-parking': {
      title: 'Scegli la tabella STA',
      body: 'Il testo trova anche i dataset del trasporto pubblico STA.',
      action: 'Scegli “Parking stations by STA, static”.',
    },
    'parking-station-search': {
      title: 'Trova una stazione',
      body: 'La ricerca trova una stazione per nome o codice.',
      action: 'Scrivi “Laurin”, premi “Search”, poi premi Avanti.',
    },
    'parking-station-open': {
      title: 'Apri la stazione',
      body: 'P05 - Laurin è un parcheggio a Bolzano.',
      action: 'Apri “P05 - Laurin”.',
    },
    'parking-measurements': {
      title: 'Le sue misure',
      body: 'La sezione “Timeseries” elenca ciò che questa stazione misura.',
      action: 'Apri “Timeseries”.',
    },
    'parking-select-free': {
      title: 'Spunta la riga attiva',
      body: 'Una vecchia riga “free” con periodo di 5 minuti non è più aggiornata.',
      action: 'Spunta “free” con periodo di 10 minuti.',
    },
    'parking-add-to-chart': {
      title: 'Invia a un grafico',
      body: 'Si apre la pagina Charts con questa serie.',
      action: 'Premi “Add to chart”.',
    },
    'charts-add-series': {
      title: 'Aggiungi una serie',
      body: 'Il grafico 1 mostra i posti liberi. Tutto ciò che aggiungi finisce in questa pagina.',
      action: 'Premi “Add new time series”.',
    },
    'charts-tab-timeseries': {
      title: 'Parti dai dati',
      body: 'Questa scheda cerca per tipo di misura.',
      action: 'Scegli “By timeseries”.',
    },
    'charts-type-search': {
      title: 'Trova la misura',
      body: '“echarging-plug-status-ocpi” è lo stato di una presa di ricarica.',
      action: 'Scrivi “echarging-plug-status-ocpi”, poi premi Avanti.',
    },
    'charts-type-open': {
      title: 'Aprila',
      body: 'Una misura elenca le stazioni che la rilevano.',
      action: 'Apri “echarging-plug-status-ocpi”.',
    },
    'charts-station-filter': {
      title: 'Restringi a una presa',
      body: '254970 è il codice di una presa Neogy.',
      action: 'Scrivi “254970”, poi premi Avanti.',
    },
    'charts-plug-select': {
      title: 'Spunta lo stato della presa',
      body: 'Questa serie è testo, per esempio AVAILABLE o CHARGING. Viene disegnata come fascia di stato sotto la curva.',
      action: 'Spunta la presa.',
    },
    'charts-tray-add': {
      title: 'Aggiungila al grafico 1',
      body: 'Il riquadro in basso dice quale grafico riceve la scelta.',
      action: 'Premi “Add series”.',
    },
    'charts-add-chart': {
      title: 'Un secondo grafico',
      body: 'Tipi di dati diversi hanno bisogno di un grafico proprio.',
      action: 'Premi “Add chart”.',
    },
    'charts-parts-search': {
      title: 'Ora la previsione',
      body: '“predictedForecastedOccupancy” è la previsione SBB.',
      action: 'Scrivi “predictedForecastedOccupancy”, poi premi Avanti.',
    },
    'charts-parts-open': {
      title: 'Apri la previsione',
      body: 'Elenca le stazioni con una previsione.',
      action: 'Apri “predictedForecastedOccupancy”.',
    },
    'charts-parts-station': {
      title: 'Trova Gümligen',
      body: '07003 è il codice di Gümligen.',
      action: 'Scrivi “07003”, poi premi Avanti.',
    },
    'charts-parts-choose': {
      title: 'Scegli le sue parti',
      body: 'Un valore JSON non entra in un grafico per intero.',
      action: 'Premi “Choose parts”.',
    },
    'charts-parts-leaf': {
      title: 'Spunta la parte',
      body: 'È un numero, quindi viene disegnata come curva.',
      action:
        'Spunta “predictions.0.hourlyOccupancyPrediction.0.occupancyRate”.',
    },
    'charts-tray-add-2': {
      title: 'Invia al grafico 2',
      body: 'Il riquadro decide quale grafico riceve la scelta.',
      action: 'Scegli “Chart 2”, poi premi “Add series”.',
    },
    'charts-result': {
      title: 'I tuoi due grafici',
      body: 'Il grafico 1 ha i posti auto e lo stato della presa, il grafico 2 la previsione. Il link nella barra degli indirizzi condivide proprio questa vista.',
    },
    'charts-to-map': {
      title: 'Torna alla mappa',
      body: 'Map, Charts e Table stanno nello stesso selettore.',
      action: 'Apri “Map”.',
    },
    'home-to-table': {
      title: 'Ora la tabella',
      body: 'La tabella inizia con la scelta di un dataset.',
      action: 'Apri “Table”.',
    },
    'picker-search-vehicle': {
      title: 'Cerca di nuovo',
      body: 'Due dataset corrispondono: il feed JSON e quello protobuf.',
      action: 'Sostituisci il testo con “vehicle position”, poi premi Avanti.',
    },
    'picker-pick-vehicle': {
      title: 'Scegli il feed in tempo reale',
      body: 'Il feed JSON mostra i veicoli in un elenco e su una mappa.',
      action: 'Scegli “STA vehicle positions (GTFS-RT JSON)”.',
    },
    'vehicle-open': {
      title: 'I veicoli in questo momento',
      body: 'Questi sono i veicoli in servizio adesso; elenco e mappa si aggiornano da soli.',
      action: 'Apri la prima riga.',
    },
    'vehicle-detail': {
      title: 'Un veicolo',
      body: 'Vedi la sua linea, la corsa e la posizione, e la mappa lo segue dal vivo.',
    },
    end: {
      title: 'Il tour è finito',
      body: "Hai visto il catalogo, un token, il Databrowser e i grafici. Riapri “What's new” in qualsiasi momento.",
    },
  },
  alternatives: {
    'gtfs-routes-tab': {
      title: 'Il servizio degli orari non risponde',
      body: 'Il servizio non risponde al momento. Premi Avanti per continuare con la mappa.',
    },
    'sbb-station-open': {
      title: 'Cerca la stazione',
      body: 'Scrivi “Gümligen” nella ricerca.',
    },
    'parking-station-open': {
      title: 'Cerca la stazione',
      body: 'Scrivi “Laurin” nella ricerca.',
    },
  },
  openers: {
    'add-series-close':
      'Su un telefono il pannello di aggiunta copre i grafici. Chiudilo per vederli.',
    'dataset-search-open':
      'Su un telefono la ricerca sta dietro la lente. Premila.',
    'home-sheet-toggle':
      "Su un telefono l'elenco è un pannello in basso. Premi la sua barra del titolo.",
    'charts-rail-toggle':
      "Su un telefono l'elenco delle serie e il suo pulsante di aggiunta sono chiusi. Premi questa barra.",
    'toolbox-close':
      "Su un telefono il pannello copre l'elenco. Chiudilo per vedere l'elenco.",
    'live-mode':
      "Su un telefono vedi l'elenco o la mappa, uno alla volta. Usa questi pulsanti per cambiare.",
  },
};

export default it;
