# Architettura tecnica

## Applicazione

Il progetto usa Next.js App Router, React e TypeScript in un unico codice applicativo. Le route sono organizzate nel filesystem sotto `app/`: `/` è la home, `/vocabolario` consulta il lessico, `/frasi` mostra il frasario, `/grammatica` elenca i materiali e `/grammatica/[slug]` mostra un articolo.

Le pagine e gli articoli sono generati in HTML durante la build. GitHub Pages non esegue un runtime Node, quindi la ricerca è client-side: prima della build uno script copia i JSON in `public/data/`; il browser carica i file necessari, applica filtri e ordinamento per rilevanza, e mostra 60 risultati per pagina. Il confronto normalizza maiuscole e accenti. Una ricerca testuale può caricare tutti i gruppi alfabetici una volta sola; le ricerche successive usano la cache in memoria del browser.

La build usa `output: "export"` e `trailingSlash: true`. `basePath` viene impostato a `/shenedaivan` nel workflow per il project site GitHub Pages; `next/link` applica automaticamente il prefisso ai collegamenti interni. I fetch verso i JSON aggiungono lo stesso prefisso tramite `lib/site-path.ts`.

## Modello dei dati

Il modello dati v2 usa JSON e ID stabili con prefissi (`lex_`, `sense_`, `phr_`, `art_`). L’ID storico resta in `legacyId` e la provenienza in `provenance`. Le voci lessicali hanno lemma, varianti, sensi, categorie collegate alla tassonomia, etichette, traduzioni localizzate, esempi, note e riferimenti a frasi tramite ID Faukon. Frasi e articoli condividono stato editoriale, flag e nota di revisione e date ISO `createdAt`/`updatedAt`. Per i record legacy non si inventano date: i timestamp rimangono `null` finché non sono noti.

Vocabolario e frasario sono organizzati in file da 200 record. I blocchi mantengono le richieste GitHub Contents sotto il limite di 1 MB e circoscrivono i diff ai contenuti toccati. `content/languages.json` registra le lingue supportate; `content/taxonomies/` contiene le categorie grammaticali e le etichette controllate. Le traduzioni del vocabolario sono per senso e per lingua, senza duplicare la struttura quando si aggiungono altre localizzazioni. Gli articoli sono JSON: il titolo è nell’indice e nel file del documento, mentre il corpo Markdown è localizzabile.

Le nuove voci sono `draft` e il generatore dei dati pubblici include solo record `reviewed`. Il flag `needs_review` è indipendente dallo stato di pubblicazione e conserva la nota di controllo; il backoffice offre una coda dedicata e ordinamento per creazione e modifica.

`scripts/import-legacy.mjs` importa i dati Swift/RTF legacy. `scripts/migrate-content-v2.mjs` esegue la conversione editoriale una tantum e conserva gli originali RTF; è protetto contro la doppia esecuzione sui file già migrati.

## Area privata e pubblicazione Git

La directory Git è il repository `Ganavion/shenedaivan`; il sito pubblico viene distribuito da GitHub Actions. GitHub Pages serve solo file statici, quindi non può ospitare l’editor privato o un endpoint che scrive commit.

Disegno previsto:

1. L’editor privato sarà servito su un hostname/area protetta e verificherà la sessione sul server.
2. Le operazioni di salvataggio e pubblicazione saranno endpoint server autenticati; il browser non riceverà token Git.
3. La pubblicazione validerà il modello JSON/Markdown, mostrerà un riepilogo del diff, creerà un commit normale sul branch configurato e avvierà la build/deploy tramite il provider.
4. Il ripristino creerà un commit inverso, conservando la cronologia invece di riscriverla.

Per un hosting serverless, il collegamento al repository dovrà passare dalle API del provider o da una Git App con permessi limitati; il filesystem locale della funzione non è un archivio persistente. Se l’hosting sarà un server Node gestito direttamente, si potrà valutare un clone Git lato server con le stesse regole di autenticazione e autorizzazione.

## Tema e interfaccia

Il tema “Erbario linguistico” è costruito con CSS custom e variabili globali in `app/globals.css`: verde bosco per struttura e azioni, salvia per superfici secondarie, avorio caldo per lo sfondo e un accento ottone tenue. I titoli usano una famiglia serif disponibile nel sistema; il testo usa una sans serif di sistema. Non ci sono immagini remote, Tailwind o component library: il marchio botanico è SVG inline e gli ornamenti principali sono tracciati CSS.

Le griglie si adattano con breakpoint CSS a tablet e telefono; focus visibile, HTML semantico, label per i controlli e `prefers-reduced-motion` sono inclusi nella base.

## Backoffice online

`admin/` è un’app Next.js server-side separata, pensata per un progetto Vercel con Root Directory `admin`. Il sito pubblico in root mantiene `output: export` per GitHub Pages. La protezione di produzione e Preview va impostata in Vercel su **Vercel Authentication → All Deployments**, con accesso concesso solo all’account del proprietario. La configurazione non è nel codice e deve essere verificata prima di aggiungere credenziali.

L’API legge `content/vocabulary`, `content/phrases` e `content/articles` tramite una GitHub App installata esclusivamente su `Ganavion/shenedaivan` con permessi Repository Contents read/write e Metadata read-only. App ID, installation ID e chiave privata sono variabili server-side Vercel. Il browser riceve solo i contenuti editoriali, mai credenziali Git. L’editor permette di scegliere le categorie dalla tassonomia, collegare Faukon con un selettore di ID, assegnare stato/flag di revisione, aggiornare le traduzioni e ordinare le voci per data.

Alla pubblicazione, il server valida i file consentiti, crea blob/tree/commit e aggiorna `main` senza force push. Un singolo commit contiene tutti i file modificati; il workflow Pages pubblica poi l’aggiornamento. I dettagli di installazione sono in `admin/README.md`.
