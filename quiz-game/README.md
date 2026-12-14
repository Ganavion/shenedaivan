# Shenedaivan · gioco

Un mini-sito autonomo per imparare lo Shenedaivan con lezioni a scelta multipla, un percorso di parole, ricerca nel vocabolario e progressi salvati sul dispositivo.

## Apri il gioco

Apri `index.html` in un browser aggiornato. Non richiede installazioni, server o account. All'avvio il gioco legge il manifest e i file JSON del vocabolario dal sito pubblico Shenedaivan; `index.html` include anche una copia di riserva per giocare se i dati online non sono raggiungibili. I progressi vengono conservati nel browser che usi.

## Aggiorna il vocabolario

Nella cartella di sviluppo del progetto, esegui `node build.mjs` per aggiornare la copia di riserva incorporata in `index.html` dai file condivisi in `../content/vocabulary/`. Quando il sito pubblico è disponibile, il gioco usa sempre i dati pubblicati più recenti.

Il progetto usa solo HTML, CSS e JavaScript standard: non ha pacchetti o dipendenze esterne.
