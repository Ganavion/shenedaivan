# Architettura tecnica

## Applicazione

Il progetto usa Next.js App Router, React e TypeScript in un unico codice applicativo. Le route sono organizzate nel filesystem sotto `app/`: `/` è la home, `/vocabolario` consulta il lessico, `/frasi` mostra il frasario, `/grammatica` elenca i materiali e `/grammatica/[slug]` mostra un articolo.

Le pagine sono componenti server e possono essere generate in HTML durante la build. La ricerca è un componente client leggero che invia query all’endpoint Node `GET /api/vocabulary`; l’endpoint filtra i JSON sul server e restituisce pagine di risultati, così il dizionario completo non entra nel bundle JavaScript scaricato dal visitatore. Il confronto normalizza maiuscole e accenti.

La build include esplicitamente gli archivi JSON e Markdown nel file tracing di Next.js, necessario quando il codice server li legge dal filesystem in produzione. L’applicazione richiede un runtime Node.js per l’API di ricerca; non è configurata come esportazione statica pura.

## Modello dei dati

Le voci del vocabolario sono JSON con identificativo, lemma (`sh`), traduzioni (`it`, `en`), riferimenti Faukon, esempi/note (`pinji`), variante (`falsevion`), categorie grammaticali e file sorgente. Ogni RTF alfabetico genera un JSON separato per mantenere diff Git circoscritti. Le frasi `Fauka` sono in JSON separati. Le regole, gli approfondimenti e i racconti sono Markdown UTF-8 accompagnati da un indice JSON.

`scripts/import-legacy.mjs` è il convertitore d’importazione iniziale. Estrae il testo RTF con `textutil`, interpreta i record Swift nominati e scrive i nuovi formati. I file sorgente originali non vengono sovrascritti.

## Area privata e pubblicazione Git

La directory non ha ancora `.git` né un remote. Il flusso **Pubblica** dipende anche dal provider Git e dall’hosting scelti; per questo non viene simulato con una scrittura locale non persistente.

Disegno previsto:

1. L’editor privato sarà servito su un hostname/area protetta e verificherà la sessione sul server.
2. Le operazioni di salvataggio e pubblicazione saranno endpoint server autenticati; il browser non riceverà token Git.
3. La pubblicazione validerà il modello JSON/Markdown, mostrerà un riepilogo del diff, creerà un commit normale sul branch configurato e avvierà la build/deploy tramite il provider.
4. Il ripristino creerà un commit inverso, conservando la cronologia invece di riscriverla.

Per un hosting serverless, il collegamento al repository dovrà passare dalle API del provider o da una Git App con permessi limitati; il filesystem locale della funzione non è un archivio persistente. Se l’hosting sarà un server Node gestito direttamente, si potrà valutare un clone Git lato server con le stesse regole di autenticazione e autorizzazione.

## Tema e interfaccia

Il tema “Erbario linguistico” è costruito con CSS custom e variabili globali in `app/globals.css`: verde bosco per struttura e azioni, salvia per superfici secondarie, avorio caldo per lo sfondo e un accento ottone tenue. I titoli usano una famiglia serif disponibile nel sistema; il testo usa una sans serif di sistema. Non ci sono immagini remote, Tailwind o component library: il marchio botanico è SVG inline e gli ornamenti principali sono tracciati CSS.

Le griglie si adattano con breakpoint CSS a tablet e telefono; focus visibile, HTML semantico, label per i controlli e `prefers-reduced-motion` sono inclusi nella base.
