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

- `content/vocabulary/`: voci lessicali JSON schema v2 in blocchi da 200 record. Ogni voce ha un ID stabile, il vecchio ID conservato, sensi, tassonomie, traduzioni localizzate, stato editoriale e informazioni di revisione.
- `content/phrases/`: frasi Faukon JSON schema v2 in blocchi da 200 record; i riferimenti dal vocabolario puntano agli ID stabili.
- `content/articles/`: articoli JSON con titolo e testo localizzabili; `index.json` conserva slug, gruppo e metadati editoriali.
- `content/languages.json` e `content/taxonomies/`: registro delle lingue e categorie grammaticali controllate.
- I file RTF originali restano nella cartella radice e in `gra/` come archivio di riferimento.

`scripts/import-legacy.mjs` importa i documenti Swift/RTF; `scripts/migrate-content-v2.mjs` è la migrazione una tantum dei JSON legacy. La migrazione conserva gli ID originali in `legacyId` e produce blocchi v2. Non eseguire il convertitore legacy sopra i dati editoriali correnti: rigenera i contenuti dai documenti sorgente.

## Pubblicazione su GitHub Pages

Il sito pubblico è esportato come file statici. Prima della build, `scripts/prepare-public-data.mjs` pubblica sotto `public/data/` soltanto le voci con stato `reviewed`; `draft` rimane nei dati versionati ma non è consultabile. La cartella è ignorata da Git e viene rigenerata a ogni `pnpm dev` o `pnpm build`.

Il workflow `.github/workflows/pages.yml` pubblica `out/` su GitHub Pages a ogni push su `main`. Per il repository `Ganavion/shenedaivan` il percorso del sito è `/shenedaivan/`.

## Pubblicazione e amministrazione

GitHub Pages ospita il sito pubblico statico. Il backoffice è l’app Next.js server-side in `admin/`, da distribuire come progetto Vercel separato impostando la Root Directory su `admin`. Prima di inserire credenziali, proteggere tutti i deployment con Vercel Authentication e concedere l’accesso solo al proprio account. La chiave della GitHub App resta sul server e il pulsante Pubblica crea un commit su `main`.

La configurazione del provider e della GitHub App è descritta in [admin/README.md](admin/README.md). Vedi [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md) per i dettagli tecnici.


## Quiz Shenedaivan

Il gioco pubblico è raggiungibile da /gioca/ e usa i dati condivisi in content/vocabulary/. I sorgenti autonomi sono in quiz-game/; il comando node quiz-game/build.mjs genera la pagina per GitHub Pages in public/gioca/index.html.
