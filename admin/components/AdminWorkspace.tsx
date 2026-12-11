"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Section = "vocabulary" | "phrases" | "articles";
type Entry = {
  id: string;
  sh: string;
  it: string;
  en: string;
  pinji: string;
  source: string;
  falsevion?: string;
  grammarTypes?: string[];
  faukon?: number[];
};
type ArticleMeta = { slug: string; title: string; group: string; source: string; file: string };
type ArticleData = { index: ArticleMeta[]; articles: Record<string, string> };
type FileEntries = Record<string, Entry[]>;
type SectionData = FileEntries | ArticleData;

const sectionDetails: Record<Section, { label: string; eyebrow: string; title: string; description: string }> = {
  vocabulary: { label: "Vocabolario", eyebrow: "LESSICO", title: "Le parole", description: "Cerca una voce e aggiorna lemma, traduzioni e note." },
  phrases: { label: "Frasi", eyebrow: "FAUKA", title: "Le espressioni", description: "Rivedi le frasi e le loro traduzioni." },
  articles: { label: "Grammatica", eyebrow: "GRAMMATICA", title: "Regole e racconti", description: "Modifica i capitoli in Markdown e i relativi titoli." },
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("it").trim();
}

function relevance(entry: Entry, query: string) {
  const q = normalize(query);
  if (!q) return 0;
  const fields = [entry.sh, entry.falsevion ?? "", entry.it, entry.en, entry.pinji].map(normalize);
  if (fields[0] === q) return 0;
  if (fields[1] === q) return 1;
  if (fields[2] === q) return 2;
  if (fields[3] === q) return 3;
  if (fields[0].startsWith(q)) return 4;
  if (fields[1].startsWith(q)) return 5;
  if (fields[2].startsWith(q) || fields[3].startsWith(q)) return 6;
  const wordStart = fields.some((field) => field.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(q)));
  if (wordStart) return 7;
  const contains = fields.findIndex((field) => field.includes(q));
  return contains < 0 ? 99 : 8 + contains;
}

function isFileEntries(value: SectionData | undefined): value is FileEntries {
  return Boolean(value && !Array.isArray((value as ArticleData).index));
}

function entriesFrom(data: FileEntries | undefined): { path: string; entry: Entry }[] {
  if (!data) return [];
  return Object.entries(data).flatMap(([path, entries]) => entries.map((entry) => ({ path, entry })));
}

function nextId(entries: Entry[], source: string) {
  const last = entries.filter((entry) => entry.source === source).reduce((max, entry) => {
    const number = Number(entry.id.match(/-(\d+)$/)?.[1] ?? -1);
    return Number.isFinite(number) ? Math.max(max, number) : max;
  }, -1);
  return `${source}-${String(last + 1).padStart(5, "0")}`;
}

function fileSource(path: string) {
  return path.split("/").at(-1)?.replace(/\.json$/, "") ?? "daivanA";
}

function changedFiles(section: Section, current: SectionData, original: SectionData): { path: string; content: string }[] {
  if (section !== "articles") {
    const now = current as FileEntries;
    const before = original as FileEntries;
    return Object.entries(now)
      .filter(([path, value]) => JSON.stringify(value) !== JSON.stringify(before[path]))
      .map(([path, value]) => ({ path, content: `${JSON.stringify(value, null, 2)}\n` }));
  }
  const now = current as ArticleData;
  const before = original as ArticleData;
  const result = JSON.stringify(now.index) !== JSON.stringify(before.index)
    ? [{ path: "content/articles/index.json", content: `${JSON.stringify(now.index, null, 2)}\n` }]
    : [];
  for (const [path, content] of Object.entries(now.articles)) {
    if (content !== before.articles[path]) result.push({ path, content });
  }
  return result;
}

export default function AdminWorkspace() {
  const [section, setSection] = useState<Section>("vocabulary");
  const [drafts, setDrafts] = useState<Partial<Record<Section, SectionData>>>({});
  const [originals, setOriginals] = useState<Partial<Record<Section, SectionData>>>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [selectedArticle, setSelectedArticle] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPublish, setShowPublish] = useState(false);
  const loaded = useRef<Record<Section, boolean>>({ vocabulary: false, phrases: false, articles: false });

  async function load(target: Section, force = false) {
    if (loaded.current[target] && !force) return;
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch(`/api/content?section=${target}`, { cache: "no-store" });
      const data = await response.json() as SectionData & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Caricamento non riuscito.");
      setDrafts((value) => ({ ...value, [target]: data }));
      setOriginals((value) => ({ ...value, [target]: structuredClone(data) }));
      loaded.current[target] = true;
      if (target === "articles") {
        const articles = data as ArticleData;
        setSelectedArticle(articles.index[0]?.slug ?? "");
      } else {
        const files = data as FileEntries;
        setSelectedId(Object.values(files)[0]?.[0]?.id ?? "");
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Caricamento non riuscito.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(section); }, [section]);

  const entries = useMemo(() => isFileEntries(drafts[section]) ? entriesFrom(drafts[section] as FileEntries) : [], [drafts, section]);
  const filteredEntries = useMemo(() => {
    const query = normalize(search);
    return entries
      .map((item) => ({ ...item, rank: relevance(item.entry, query) }))
      .filter((item) => item.rank < 99)
      .sort((a, b) => a.rank - b.rank || a.entry.sh.localeCompare(b.entry.sh, "it"))
      .slice(0, 100);
  }, [entries, search]);
  const currentEntry = entries.find(({ entry }) => entry.id === selectedId);
  const articleData = drafts.articles as ArticleData | undefined;
  const activeArticle = articleData?.index.find((article) => article.slug === selectedArticle);
  const dirty = drafts[section] && originals[section] ? changedFiles(section, drafts[section]!, originals[section]!) : [];
  const totalWords = entries.length;

  function updateEntry(path: string, id: string, patch: Partial<Entry>) {
    setDrafts((value) => {
      const files = value[section] as FileEntries;
      return { ...value, [section]: { ...files, [path]: files[path].map((entry) => entry.id === id ? { ...entry, ...patch } : entry) } };
    });
  }

  function addEntry() {
    if (!isFileEntries(drafts[section])) return;
    const files = drafts[section] as FileEntries;
    const first = search.trim().slice(0, 1).toLocaleUpperCase("it");
    const targetPath = Object.keys(files).find((path) => files[path].some((entry) => entry.sh.trim().charAt(0).toLocaleUpperCase("it") === first))
      ?? Object.keys(files).find((path) => path.endsWith("daivanA.json") || path.endsWith("faukonA.json"))
      ?? Object.keys(files)[0];
    if (!targetPath) return;
    const source = fileSource(targetPath);
    const fileEntries = Object.values(files).flat();
    const isVocabulary = section === "vocabulary";
    const entry: Entry = {
      id: nextId(fileEntries, source), sh: search.trim(), it: "", en: "", pinji: "", source,
      ...(isVocabulary ? { falsevion: "", grammarTypes: [], faukon: [] } : {}),
    };
    setDrafts((value) => ({ ...value, [section]: { ...files, [targetPath]: [...files[targetPath], entry] } }));
    setSelectedId(entry.id);
    setSearch("");
    setNotice("Nuova scheda creata. Completa i campi e poi pubblica.");
  }

  function updateArticle(field: "title" | "group" | "content", value: string) {
    if (!articleData || !activeArticle) return;
    if (field === "content") {
      const path = `content/articles/${activeArticle.file}`;
      setDrafts((current) => ({ ...current, articles: { ...articleData, articles: { ...articleData.articles, [path]: value } } }));
      return;
    }
    setDrafts((current) => ({
      ...current,
      articles: {
        ...articleData,
        index: articleData.index.map((article) => article.slug === activeArticle.slug ? { ...article, [field]: value } : article),
      },
    }));
  }

  async function publish() {
    if (!dirty?.length) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: dirty, message: message.trim() || `Aggiorna ${sectionDetails[section].label.toLowerCase()} dal backoffice` }),
      });
      const result = await response.json() as { error?: string; url?: string; sha?: string; files?: string[] };
      if (!response.ok) throw new Error(result.error ?? "Pubblicazione non riuscita.");
      setOriginals((value) => ({ ...value, [section]: structuredClone(drafts[section]!) }));
      setNotice(`Commit ${result.sha?.slice(0, 7)} creato. GitHub Pages avvierà il nuovo deploy.`);
      setMessage("");
      setShowPublish(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Pubblicazione non riuscita.");
    } finally {
      setBusy(false);
    }
  }

  const detail = sectionDetails[section];

  return (
    <main className="admin-shell">
      <aside className="admin-rail">
        <a className="admin-brand" href="/" aria-label="Shenedaivan backoffice">
          <span className="admin-mark">✳</span>
          <span><strong>Shenedaivan</strong><small>AREA PRIVATA</small></span>
        </a>
        <div className="rail-label">CONTENUTI</div>
        <nav className="admin-nav" aria-label="Sezioni del backoffice">
          {(Object.keys(sectionDetails) as Section[]).map((key, index) => (
            <button key={key} className={section === key ? "active" : ""} onClick={() => { setSection(key); setSearch(""); setNotice(""); }}>
              <span className="nav-number">0{index + 1}</span>{sectionDetails[key].label}
            </button>
          ))}
        </nav>
        <div className="rail-note"><span className="status-dot" />
          <div><strong>Versionato con Git</strong><small>Ogni pubblicazione crea un commit reversibile.</small></div>
        </div>
        <a className="public-link" href="https://ganavion.github.io/shenedaivan/" target="_blank" rel="noreferrer">Apri il sito pubblico <span>↗</span></a>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="crumbs"><span>Backoffice</span><i>/</i><strong>{detail.label}</strong></div>
          <div className="top-status"><span className="status-dot" />Accesso protetto da Vercel</div>
        </header>

        <div className="admin-content">
          <div className="page-heading">
            <div><p className="admin-eyebrow">{detail.eyebrow} <span>·</span> EDITOR</p><h1>{detail.title}<span>.</span></h1><p>{detail.description}</p></div>
            <div className="content-count"><strong>{section === "articles" ? articleData?.index.length ?? "—" : totalWords.toLocaleString("it-IT")}</strong><span>{section === "vocabulary" ? "voci" : section === "phrases" ? "frasi" : "capitoli"}</span></div>
          </div>

          {notice && <div className={notice.startsWith("Commit") ? "notice success" : "notice"} role="status">{notice}</div>}

          {section !== "articles" ? (
            <div className="editor-layout">
              <aside className="record-panel">
                <div className="record-tools">
                  <label className="record-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={section === "vocabulary" ? "Cerca una parola…" : "Cerca una frase…"} /></label>
                  <button className="add-button" onClick={addEntry} disabled={!drafts[section]}>＋ <span>Nuovo</span></button>
                </div>
                <div className="record-list" aria-label="Risultati">
                  {loading && <p className="empty-state">Caricamento dei dati…</p>}
                  {!loading && notice.includes("collegamento GitHub") && <button className="retry-button" onClick={() => void load(section, true)}>Riprova il collegamento</button>}
                  {!loading && !notice.includes("collegamento GitHub") && filteredEntries.map(({ path, entry }) => (
                    <button className={`record-row ${selectedId === entry.id ? "selected" : ""}`} key={entry.id} onClick={() => setSelectedId(entry.id)}>
                      <strong>{entry.sh || "Nuova voce senza lemma"}</strong><span>{entry.it || entry.en || "Da completare"}</span>
                      <small>{path.split("/").at(-1)?.replace(".json", "")}</small>
                    </button>
                  ))}
                  {!loading && drafts[section] && filteredEntries.length === 0 && <p className="empty-state">Nessun risultato. Prova con un’altra parola.</p>}
                </div>
                <div className="list-footer">{filteredEntries.length}{search ? " risultati" : " voci mostrate"}{filteredEntries.length === 100 && " · restringi la ricerca"}</div>
              </aside>

              <section className="detail-panel">
                {loading ? <div className="editor-empty"><span>✳</span><p>Preparo il tuo spazio di lavoro…</p></div> : currentEntry ? (
                  <>
                    <div className="detail-heading"><div><p className="detail-kicker">{section === "vocabulary" ? "VOCE LESSICALE" : "ESPRESSIONE FAUKA"}</p><h2>{currentEntry.entry.sh || "Nuova scheda"}</h2></div><code>{currentEntry.entry.id}</code></div>
                    <div className="form-grid">
                      <label className="field wide"><span>{section === "vocabulary" ? "Lemma Shenedaivan" : "Frase Shenedaivan"}</span><input value={currentEntry.entry.sh} onChange={(event) => updateEntry(currentEntry.path, currentEntry.entry.id, { sh: event.target.value })} /></label>
                      {section === "vocabulary" && <label className="field"><span>Variante</span><input value={currentEntry.entry.falsevion ?? ""} onChange={(event) => updateEntry(currentEntry.path, currentEntry.entry.id, { falsevion: event.target.value })} /></label>}
                      <label className="field"><span>Traduzione italiana</span><input value={currentEntry.entry.it} onChange={(event) => updateEntry(currentEntry.path, currentEntry.entry.id, { it: event.target.value })} /></label>
                      <label className="field"><span>Traduzione inglese</span><input value={currentEntry.entry.en} onChange={(event) => updateEntry(currentEntry.path, currentEntry.entry.id, { en: event.target.value })} /></label>
                      {section === "vocabulary" && <label className="field"><span>Categoria grammaticale</span><input value={(currentEntry.entry.grammarTypes ?? []).join(", ")} onChange={(event) => updateEntry(currentEntry.path, currentEntry.entry.id, { grammarTypes: event.target.value.split(",").map((part) => part.trim()).filter(Boolean) })} placeholder="es. sos, con" /></label>}
                      {section === "vocabulary" && <label className="field"><span>Riferimenti Faukon</span><input value={(currentEntry.entry.faukon ?? []).join(", ")} onChange={(event) => updateEntry(currentEntry.path, currentEntry.entry.id, { faukon: event.target.value.split(",").map((part) => part.trim()).filter(Boolean).map(Number).filter(Number.isInteger) })} placeholder="numeri separati da virgola" /></label>}
                      <label className="field wide"><span>Note ed esempio</span><textarea rows={5} value={currentEntry.entry.pinji} onChange={(event) => updateEntry(currentEntry.path, currentEntry.entry.id, { pinji: event.target.value })} /></label>
                    </div>
                    <div className="record-meta"><span>File</span><code>{currentEntry.path}</code><span>Identificativo gestito automaticamente</span></div>
                  </>
                ) : <div className="editor-empty"><span>✳</span><p>{notice.includes("collegamento GitHub") ? "Collega GitHub per caricare le voci." : "Seleziona una voce o creane una nuova."}</p></div>}
              </section>
            </div>
          ) : (
            <div className="article-layout">
              <aside className="record-panel article-list">
                <div className="article-list-head"><strong>INDICE</strong><span>{articleData?.index.length ?? 0}</span></div>
                {loading && <p className="empty-state">Caricamento degli articoli…</p>}
                {articleData?.index.map((article) => <button key={article.slug} className={`record-row ${selectedArticle === article.slug ? "selected" : ""}`} onClick={() => setSelectedArticle(article.slug)}><strong>{article.title}</strong><span>{article.group}</span><small>{article.file}</small></button>)}
              </aside>
              <section className="detail-panel article-detail">
                {loading ? <div className="editor-empty"><span>✳</span><p>Preparo i capitoli…</p></div> : activeArticle && articleData ? <>
                  <div className="detail-heading"><div><p className="detail-kicker">CAPITOLO MARKDOWN</p><h2>{activeArticle.title}</h2></div><code>{activeArticle.slug}</code></div>
                  <div className="form-grid article-meta-fields">
                    <label className="field"><span>Titolo</span><input value={activeArticle.title} onChange={(event) => updateArticle("title", event.target.value)} /></label>
                    <label className="field"><span>Sezione</span><select value={activeArticle.group} onChange={(event) => updateArticle("group", event.target.value)}><option value="grammatica">Grammatica</option><option value="approfondimenti">Approfondimenti</option><option value="racconti">Racconti</option></select></label>
                  </div>
                  <label className="field markdown-field"><span>Contenuto <small>Markdown</small></span><textarea spellCheck={false} value={articleData.articles[`content/articles/${activeArticle.file}`] ?? ""} onChange={(event) => updateArticle("content", event.target.value)} /></label>
                  <div className="record-meta"><span>File</span><code>content/articles/{activeArticle.file}</code><span>Slug invariato per conservare i collegamenti pubblici</span></div>
                </> : <div className="editor-empty"><span>✳</span><p>Collega GitHub per caricare i capitoli.</p></div>}
              </section>
            </div>
          )}

          <footer className="publish-bar">
            <div className="publish-info"><span className={`draft-indicator ${dirty?.length ? "unsaved" : ""}`} />
              <div><strong>{dirty?.length ? `${dirty.length} file con modifiche` : "Tutto salvato"}</strong><small>{dirty?.length ? "Le modifiche restano in bozza fino alla pubblicazione." : "Le modifiche pubblicate diventano commit Git."}</small></div>
            </div>
            <button className="publish-button" disabled={!dirty?.length || busy} onClick={() => setShowPublish(true)}><span>Pubblica</span><b>↗</b></button>
          </footer>
        </div>
      </section>

      {showPublish && dirty?.length ? <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPublish(false); }}>
        <section className="publish-modal" role="dialog" aria-modal="true" aria-labelledby="publish-title">
          <button className="modal-close" aria-label="Chiudi" onClick={() => setShowPublish(false)}>×</button>
          <p className="admin-eyebrow">CONTROLLO MODIFICHE</p><h2 id="publish-title">Pronto per pubblicare?</h2>
          <p className="modal-copy">Creo un commit su <code>main</code>. Il sito pubblico si aggiornerà al termine della build GitHub Pages.</p>
          <div className="file-summary">{dirty.map((file) => <div key={file.path}><span>＋</span><code>{file.path}</code></div>)}</div>
          <label className="field"><span>Messaggio del commit</span><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder={`Aggiorna ${detail.label.toLowerCase()} dal backoffice`} maxLength={120} /></label>
          {notice && <p className="modal-error" role="alert">{notice}</p>}
          <div className="modal-actions"><button className="cancel-button" onClick={() => setShowPublish(false)} disabled={busy}>Annulla</button><button className="publish-button" onClick={() => void publish()} disabled={busy}>{busy ? "Pubblicazione…" : "Crea commit e pubblica"}<b>↗</b></button></div>
        </section>
      </div> : null}
    </main>
  );
}
