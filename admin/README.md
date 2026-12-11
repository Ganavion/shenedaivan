# Backoffice Shenedaivan

App Next.js server-side per aggiornare i dati della repository `Ganavion/shenedaivan`. È un progetto Vercel separato dal sito statico GitHub Pages; configurare la **Root Directory** Vercel come `admin`.

## Protezione obbligatoria

Prima di aggiungere le credenziali GitHub:

1. In Vercel abilita **Deployment Protection → Vercel Authentication → All Deployments**. La protezione deve includere anche l’URL di produzione.
2. Concedi accesso al progetto solo al tuo account Vercel. Non creare Shareable Links.
3. Verifica una volta l’URL in una finestra privata: deve chiedere l’accesso Vercel prima di mostrare l’app.

La pagina `robots: noindex` non è un controllo di accesso. La sicurezza dipende dalla protezione Vercel attiva su tutte le route, incluse `/api/content` e `/api/publish`.

## GitHub App

Crea una GitHub App personale e installala **solo** sulla repository `shenedaivan`, con questi permessi:

- Repository permissions: **Contents: Read and write**
- Repository permissions: **Metadata: Read-only** (permesso automatico richiesto da GitHub)
- Nessun permesso per Issues, Actions, Administration, Webhooks o account utente

Genera una chiave privata e configura in Vercel, per Production e Preview, le variabili server-side seguenti. Non usare il prefisso `NEXT_PUBLIC_` e non inserirle nel repository:

- `GITHUB_APP_ID`
- `GITHUB_APP_PRIVATE_KEY` (PEM completo; gli a-capo possono essere inseriti come `\\n`)
- `GITHUB_APP_INSTALLATION_ID`
- `GITHUB_OWNER=Ganavion`
- `GITHUB_REPOSITORY=shenedaivan`
- `GITHUB_BASE_BRANCH=main`

La chiave privata non è necessaria in locale per mostrare l’interfaccia; senza credenziali l’API resta disattivata. Il token di installazione viene creato dal server, limitato a questa repository, e non arriva mai al browser.

## Pubblicazione

Il backoffice legge gli ultimi file del branch `main`, consente di cercare e modificare le voci, le frasi e i capitoli Markdown. **Pubblica** mostra i file interessati e crea un singolo commit Git. La validazione rifiuta JSON non valido e percorsi al di fuori delle cartelle dei contenuti. Se `main` cambia durante la pubblicazione, il commit viene rifiutato per evitare di sovrascrivere modifiche recenti.

Il push creato dalla GitHub App avvia il workflow Pages esistente. Ogni aggiornamento resta un commit normale e può essere annullato con un revert.

Per avviare l’interfaccia durante lo sviluppo, dalla cartella `admin`:

```sh
pnpm install
pnpm dev
```
