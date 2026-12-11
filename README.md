# Shenedaivan

Sito pubblico in costruzione per consultare il vocabolario e i materiali dello Shenedaivan.

## Avvio locale

Requisiti: Node.js 20.9 o superiore e pnpm.

```sh
pnpm install
pnpm dev
```

Poi apri `http://localhost:3000`.

## Contenuti

- `content/vocabulary/`: voci `Fal` convertite in JSON, mantenute in gruppi corrispondenti ai file alfabetici originali.
- `content/phrases/`: frasi `Fauka` convertite in JSON, consultabili in `/frasi`.
- `content/articles/`: regole, approfondimenti e racconti convertiti in Markdown; `index.json` associa i file ai titoli e alle sezioni.
- I file RTF originali restano nella cartella radice e in `gra/` come archivio di riferimento.

La conversione iniziale si può ripetere su macOS con `pnpm import:legacy`. Lo script usa `/usr/bin/textutil`; prima di ripeterla dopo aver iniziato a modificare i JSON o i Markdown, conservare le modifiche perché il reimport rigenera i file convertiti dai documenti originali.

## Pubblicazione e amministrazione

La cartella iniziale non contiene ancora un repository Git remoto. Il sito pubblico e i contenuti sono la prima base; il pannello privato e il flusso Git di pubblicazione vanno collegati quando sarà disponibile il repository e sarà scelto il provider Git/hosting. I segreti Git e di autenticazione dovranno restare in variabili d’ambiente lato server.

Vedi [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md) per il disegno tecnico e i passaggi successivi.
