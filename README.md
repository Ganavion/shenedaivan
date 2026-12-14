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

## Pubblicazione su GitHub Pages

Il sito pubblico è esportato come file statici. Prima della build, `scripts/prepare-public-data.mjs` copia il vocabolario e le frasi sotto `public/data/`, da cui la ricerca li carica nel browser. La cartella generata è ignorata da Git e viene ricreata a ogni `pnpm dev` o `pnpm build`.

Il workflow `.github/workflows/pages.yml` pubblica `out/` su GitHub Pages a ogni push su `main`. Per il repository `Ganavion/shenedaivan` il percorso del sito è `/shenedaivan/`.

## Pubblicazione e amministrazione

GitHub Pages ospita il sito pubblico statico. Il backoffice è l’app Next.js server-side in `admin/`, da distribuire come progetto Vercel separato impostando la Root Directory su `admin`. Prima di inserire credenziali, proteggere tutti i deployment con Vercel Authentication e concedere l’accesso solo al proprio account. La chiave della GitHub App resta sul server e il pulsante Pubblica crea un commit su `main`.

La configurazione del provider e della GitHub App è descritta in [admin/README.md](admin/README.md). Vedi [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md) per i dettagli tecnici.


## Quiz Shenedaivan

Il gioco pubblico è raggiungibile da /gioca/ e usa i dati condivisi in content/vocabulary/. I sorgenti autonomi sono in quiz-game/; il comando node quiz-game/build.mjs genera la pagina per GitHub Pages in public/gioca/index.html.
