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
    guardNotice:
      'Sei nel tour. Segui il passaggio evidenziato, oppure esci dal tour per andare lì.',
    stayInTour: 'Resta nel tour',
    leaveAndGo: 'Esci dal tour e vai lì',
    backToTour: 'Torna al tour',
    leaveTour: 'Esci dal tour',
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
    'picker-search-vehicle': {
      title: 'Trova un dataset',
      body: "L'elenco si restringe mentre scrivi. Due dataset corrispondono: il feed JSON e quello protobuf.",
      action: 'Scrivi “vehicle position”.',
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
    'selector-open': {
      title: 'Cambia dataset',
      body: "Il selettore nell'intestazione porta a un altro dataset.",
      action: 'Apri il selettore.',
    },
    'picker-search-sbb': {
      title: 'Cerca SBB',
      body: "L'elenco si restringe mentre scrivi.",
      action: 'Scrivi “SBB”.',
    },
    'picker-pick-sbb': {
      title: 'Apri la tabella delle stazioni',
      body: 'Il dataset statico elenca le stazioni.',
      action: 'Scegli “Parking stations by SBB, static”.',
    },
    'sbb-station-search': {
      title: 'Trova una stazione',
      body: 'Ogni riga è una stazione; la ricerca la trova per nome o codice.',
      action: 'Scrivi “Eglisau”, poi premi “Search”.',
    },
    'sbb-station-open': {
      title: 'Apri la stazione',
      body: "Il suo record mostra che cos'è la stazione e che cosa misura.",
      action: 'Apri “Eglisau”.',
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
      action: 'Apri il primo “occupancyRate”.',
    },
    'sbb-leaf-view': {
      title: 'La parte come curva',
      body: 'Questo singolo valore della previsione è tracciato nel tempo.',
    },
    'series-selector-open': {
      title: 'Un altro dataset',
      body: 'Ora una tabella di serie temporali: una riga per ogni serie misurata.',
      action: 'Apri il selettore.',
    },
    'picker-search-series': {
      title: 'Cerca i parcheggi bici',
      body: 'I parcheggi bici di STA comunicano i posti liberi ogni 10 minuti.',
      action: 'Scrivi “bike parking locations”.',
    },
    'picker-pick-series': {
      title: 'Scegli le serie temporali',
      body: 'Il dataset statico elenca i luoghi, quello timeseries ciò che misurano.',
      action: 'Scegli “Bike parking locations by STA, timeseries”.',
    },
    'series-select-rows': {
      title: 'Spunta alcune serie',
      body: 'Ogni riga è una serie con il suo ultimo valore.',
      action: 'Spunta due righe.',
    },
    'series-add-to-chart': {
      title: 'Inviale a un grafico',
      body: 'Si apre la pagina Charts con queste serie nel grafico 1.',
      action: 'Premi “Add to chart”.',
    },
    'charts-add-series': {
      title: 'Aggiungi una serie',
      body: 'Il grafico 1 mostra le serie che hai spuntato. Tutto ciò che aggiungi finisce in questa pagina.',
      action: 'Premi “Add new time series”.',
    },
    'charts-station-search': {
      title: 'Trova una stazione',
      body: 'Il pannello cerca ogni stazione per nome o codice.',
      action: 'Scrivi “Eglisau”.',
    },
    'charts-station-open': {
      title: 'Apri il parcheggio',
      body: 'Eglisau è il parcheggio SBB di prima.',
      action: 'Apri “Eglisau (SBB:03402)”.',
    },
    'charts-leaf-select': {
      title: 'Spunta una parte della previsione',
      body: 'Qui ogni parte della previsione è una serie a sé.',
      action: 'Spunta il primo “occupancyRate”.',
    },
    'charts-tray-new': {
      title: 'Un grafico a sé',
      body: 'Qui scegli quale grafico riceve la scelta.',
      action: 'Scegli “A new chart”.',
    },
    'charts-tray-add': {
      title: 'Aggiungila a un nuovo grafico',
      body: 'La parte riceve un grafico a sé, il grafico 2.',
      action: 'Premi “Add series”.',
    },
    'charts-close-panel': {
      title: 'Guarda i tuoi grafici',
      body: 'Il pannello resta aperto per altre scelte finché non lo chiudi.',
      action: 'Chiudi il pannello.',
    },
    'charts-result': {
      title: 'I tuoi due grafici',
      body: 'Il grafico 1 ha i posti bici liberi, il grafico 2 la parte della previsione. Il link nella barra degli indirizzi condivide proprio questa vista.',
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
      body: 'Scrivi “Eglisau” nella ricerca.',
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
