# Shenedaivan · gioco

Un mini-sito autonomo per imparare lo Shenedaivan con lezioni a scelta multipla o risposta scritta, un percorso di grammatica, ricerca nel vocabolario e progressi salvati sul dispositivo.

## Apri il gioco

Apri `index.html` in un browser aggiornato. Il gioco offre l'interfaccia in italiano, inglese, tedesco, spagnolo, russo, arabo e giapponese. Il vocabolario usa italiano–Shenedaivan quando è selezionato l'italiano e inglese–Shenedaivan per le altre lingue. I record, i punti e le parole salvate vengono conservati nel browser che usi.

Quando è pubblicato, il gioco legge i dati del vocabolario dal sito Shenedaivan; il file include anche una copia di riserva per l'anteprima locale.

## Aggiorna il vocabolario

Nella cartella `quiz-game`, esegui `node build.mjs` per aggiornare la copia di riserva incorporata in `index.html` a partire dai dati condivisi del vocabolario e del quiz grammaticale.

Il progetto usa solo HTML, CSS e JavaScript standard: non ha pacchetti o dipendenze esterne.
