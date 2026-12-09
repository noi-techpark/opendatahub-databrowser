// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourMessages } from './types';

const it: TourMessages = {
  chrome: {
    next: 'Avanti',
    back: 'Indietro',
    done: 'Fine',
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
      body: 'Un orario GTFS è un insieme di tabelle. Apri “Routes”.',
    },
    'gtfs-filter-open': {
      title: 'Filtra i dati dal vivo',
      body: 'Questi filtri interrogano direttamente il servizio degli orari. Apri “Filters”.',
    },
    'gtfs-filter-add': {
      title: 'Aggiungi un filtro',
      body: 'Premi “Add a new filter” per iniziare una condizione.',
    },
    'gtfs-filter-fill': {
      title: 'Imposta la condizione',
      body: "Scegli “Route short name”, l'operatore “=” e il valore 110, poi premi “Filter”.",
    },
    'gtfs-filter-result': {
      title: 'Risultato dal vivo',
      body: "Il conteggio indica quante linee corrispondono. L'elenco interroga di nuovo il servizio a ogni modifica.",
    },
    'gtfs-route-open': {
      title: 'Apri la linea 110',
      body: 'Apri la riga per vedere la linea nel dettaglio.',
    },
    'gtfs-route-referenced-by': {
      title: 'Che cosa punta a questa linea',
      body: '“Referenced by” elenca i record che puntano a questa linea, per esempio le sue corse. Aprilo.',
    },
    'gtfs-route-trips-link': {
      title: 'Vai alle sue corse',
      body: "Clicca la voce delle corse. Si apre l'elenco delle corse di questa linea.",
    },
    'gtfs-trip-open': {
      title: 'Apri una corsa',
      body: 'Una corsa è un singolo viaggio della linea. Apri “Bronzolo per Z.I.Laives”.',
    },
    'gtfs-trip-references': {
      title: 'Che cosa usa la corsa',
      body: '“References” mostra la linea, il calendario e il tracciato di questa corsa. Aprilo.',
    },
    'gtfs-trip-stops': {
      title: 'Le fermate in ordine',
      body: '“Stop sequence” elenca tutte le fermate della corsa con i loro orari.',
    },
    'home-open': {
      title: 'Torna alla mappa iniziale',
      body: 'Il logo ti porta alla home, la mappa di tutte le raccolte.',
    },
    'home-category-all': {
      title: 'Mostra tutte le categorie',
      body: 'Imposta “Category” su tutte, così compaiono entrambe le raccolte.',
    },
    'home-layer-accommodation': {
      title: 'Attiva un livello',
      body: 'Attiva “Accommodation” con il suo interruttore. I suoi dataset compaiono sulla mappa.',
    },
    'home-layer-transit': {
      title: 'Aggiungi un secondo livello',
      body: 'Attiva anche “STA public transport”. Entrambi compaiono insieme sulla stessa mappa.',
    },
    'home-map': {
      title: 'Due livelli, una mappa',
      body: 'Ingrandisci per vedere i punti di entrambi i livelli. Premi un punto per i dettagli.',
    },
    'table-open': {
      title: 'Passa alla tabella',
      body: 'Map, Charts e Table sono tre modi di guardare i dati. Apri “Table”.',
    },
    'picker-search-sbb': {
      title: 'Trova un dataset',
      body: "Scrivi “by SBB”. L'elenco si restringe mentre scrivi.",
    },
    'picker-pick-sbb': {
      title: 'Apri la tabella delle stazioni',
      body: 'Scegli “Parking stations by SBB, static”.',
    },
    'sbb-station-open': {
      title: 'Apri una stazione',
      body: 'Ogni riga è una stazione. Apri “Gümligen”.',
    },
    'sbb-measurements': {
      title: 'Le sue misure',
      body: 'La sezione “Timeseries” elenca ciò che questa stazione misura. Aprila.',
    },
    'sbb-leaves-toggle': {
      title: 'Un valore con molte parti',
      body: 'Questa previsione è un valore annidato. Premi “… leaves” per elencarne le parti.',
    },
    'sbb-leaf-open': {
      title: 'Apri una parte',
      body: 'Apri la parte “predictions.0.hourlyOccupancyPrediction.0.occupancyRate” per vederla come curva. Non premere ancora “Add to chart”.',
    },
    'sbb-leaf-view': {
      title: 'La parte come curva',
      body: 'Questo singolo valore è tracciato nel tempo. Per ora guarda soltanto: “Add to chart” sostituirebbe i grafici che costruiamo dopo.',
    },
    'selector-open': {
      title: 'Cambia dataset',
      body: "Il selettore nell'intestazione porta a un altro dataset. Aprilo.",
    },
    'picker-search-parking': {
      title: 'Cerca STA',
      body: 'Scrivi “by STA”.',
    },
    'picker-pick-parking': {
      title: 'Scegli la tabella STA',
      body: 'Scegli “Parking stations by STA, static”.',
    },
    'parking-station-open': {
      title: 'Apri una stazione',
      body: 'Apri “P05 - Laurin”, la prima riga.',
    },
    'parking-measurements': {
      title: 'Le sue misure',
      body: 'Apri la sezione “Timeseries” di questa stazione.',
    },
    'parking-select-free': {
      title: 'Spunta la riga attiva',
      body: 'Spunta “free” con periodo di 10 minuti. Una vecchia riga “free” con periodo di 5 minuti non è più aggiornata.',
    },
    'parking-add-to-chart': {
      title: 'Invia a un grafico',
      body: 'Premi “Add to chart”. Si apre la pagina Charts con questa serie.',
    },
    'charts-chart-1': {
      title: 'Grafico 1',
      body: 'I posti liberi sono tracciati nel tempo. Tutto ciò che aggiungi ora finisce in questa pagina.',
    },
    'charts-add-series': {
      title: 'Aggiungi una serie',
      body: 'Premi “Add new time series” per aprire il pannello.',
    },
    'charts-tab-timeseries': {
      title: 'Parti dai dati',
      body: 'Scegli “By timeseries” per cercare per tipo di misura.',
    },
    'charts-type-search': {
      title: 'Trova la misura',
      body: 'Scrivi “echarging-plug-status-ocpi”, lo stato di una presa di ricarica.',
    },
    'charts-type-open': {
      title: 'Aprila',
      body: 'Apri la misura per vedere le sue stazioni.',
    },
    'charts-station-filter': {
      title: 'Restringi a una presa',
      body: 'Scrivi “254970” per trovare la presa Neogy.',
    },
    'charts-plug-select': {
      title: 'Spunta lo stato della presa',
      body: 'Questa serie è testo, per esempio AVAILABLE o CHARGING. Viene disegnata come fascia di stato sotto la curva.',
    },
    'charts-tray-add': {
      title: 'Aggiungila al grafico 1',
      body: 'Il riquadro dice dove va la scelta. Lascia “Chart 1” e premi “Add”.',
    },
    'charts-add-chart': {
      title: 'Un secondo grafico',
      body: 'Tipi di dati diversi hanno bisogno di un grafico proprio. Premi “Add chart”.',
    },
    'charts-parts-search': {
      title: 'Ora la previsione',
      body: 'Cerca “predictedForecastedOccupancy”, la previsione SBB, e aprila.',
    },
    'charts-parts-choose': {
      title: 'Scegli le sue parti',
      body: 'Scrivi “07003” per trovare Gümligen. Un valore JSON non entra per intero: premi “Choose parts”.',
    },
    'charts-parts-leaf': {
      title: 'Spunta la parte',
      body: 'Spunta “predictions.0.hourlyOccupancyPrediction.0.occupancyRate”. È un numero, quindi viene disegnata come curva.',
    },
    'charts-tray-add-2': {
      title: 'Invia al grafico 2',
      body: 'Nel riquadro scegli “Chart 2”, poi premi “Add”.',
    },
    'charts-result': {
      title: 'I tuoi due grafici',
      body: 'Il grafico 1 ha i posti auto e lo stato della presa, il grafico 2 la previsione. Il link nella barra degli indirizzi condivide proprio questa vista.',
    },
    'charts-to-map': {
      title: 'Torna alla mappa',
      body: 'Map, Charts e Table stanno nello stesso selettore. Apri “Map”.',
    },
    'home-to-table': {
      title: 'Ora la tabella',
      body: 'Apri “Table” per scegliere un dataset.',
    },
    'picker-search-vehicle': {
      title: 'Cerca di nuovo',
      body: 'Sostituisci il testo con “vehicle position”.',
    },
    'picker-pick-vehicle': {
      title: 'Scegli il feed in tempo reale',
      body: 'Scegli “STA vehicle positions (GTFS-RT JSON)”, non quello protobuf.',
    },
    'vehicles-list': {
      title: 'I veicoli in questo momento',
      body: 'Questi sono i veicoli in servizio adesso. Elenco e mappa si aggiornano da soli.',
    },
    'vehicle-open': {
      title: 'Apri un veicolo',
      body: 'Apri la prima riga per vedere un veicolo nel dettaglio.',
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
    'vehicle-detail': {
      title: 'Il veicolo è uscito dal feed',
      body: 'Questo veicolo è appena uscito dal feed. Torna indietro e aprine un altro.',
    },
  },
  openers: {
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
