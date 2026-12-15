"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Section = "vocabulary" | "phrases" | "articles" | "review";
type Localized = Record<string, { text: string | null; status: "draft" | "reviewed" | "missing" }>;
type Sense = { id: string; categories: string[]; labels: string[]; translations: Localized; examples: unknown[]; notes: Localized; legacyNotes?: string; references: { type: "phrase"; targetId: string | null; legacyNumber?: number }[]; legacyCategoryCodes?: string[] };
type Entry = { schemaVersion: 2; id: string; legacyId: string; lemma?: { languageId: "shenedaivan"; text: string }; variants?: { id: string; text: string; kind: string }[]; senses?: Sense[]; shenedaivan?: string; pronunciation?: string | null; translations?: Localized; status: "draft" | "reviewed"; review: { flag: "clear" | "needs_review"; note: string | null; lastReviewedAt: string | null }; timestamps: { createdAt: string | null; updatedAt: string | null }; provenance: Record<string, string> };
type Article = Entry & { slug: string; group: string; title: Localized; body: Localized; file: string };
type FileEntries = Record<string, Entry[]>;
type ArticleData = { index: { schemaVersion: number; entries: Omit<Article, "body">[] }; articles: Record<string, Article> };
type SectionData = FileEntries | ArticleData;

const locales = ["it", "en", "de", "es", "ru", "ar", "ja"];
const categories = ["noun", "adjective", "adverb", "verb", "pronoun", "conjunction", "preposition", "article", "proper_noun", "numeral", "interjection", "other"];
const labels: Record<string, string> = { noun: "Sostantivo", adjective: "Aggettivo", adverb: "Avverbio", verb: "Verbo", pronoun: "Pronome", conjunction: "Congiunzione", preposition: "Preposizione", article: "Articolo", proper_noun: "Nome proprio", numeral: "Numerale", interjection: "Interiezione", other: "Altro" };
const details: Record<Section, { label: string; title: string; description: string }> = {
  vocabulary: { label: "Vocabolario", title: "Le parole", description: "Modifica le voci e le traduzioni in tutte le lingue." },
  phrases: { label: "Frasi", title: "Le espressioni", description: "Rivedi le frasi Faukon e le loro traduzioni." },
  articles: { label: "Grammatica", title: "Regole e testi", description: "Modifica titoli e contenuti localizzati." },
  review: { label: "Da controllare", title: "Coda di revisione", description: "Voci segnalate per una verifica editoriale." },
};

function isArticles(value: SectionData | undefined): value is ArticleData { return Boolean(value && "index" in value); }
function text(value: Localized | undefined, locale: string) { return value?.[locale]?.text ?? ""; }
function stamp(entry: Entry): Entry { return { ...entry, timestamps: { ...entry.timestamps, updatedAt: new Date().toISOString() } }; }
function changedFiles(section: Exclude<Section, "review">, current: SectionData, original: SectionData) {
  if (section !== "articles") {
    const now = current as FileEntries; const before = original as FileEntries;
    return Object.entries(now).filter(([path, value]) => JSON.stringify(value) !== JSON.stringify(before[path])).map(([path, value]) => ({ path, content: `${JSON.stringify(value, null, 2)}\n` }));
  }
  const now = current as ArticleData; const before = original as ArticleData; const files: { path: string; content: string }[] = [];
  if (JSON.stringify(now.index) !== JSON.stringify(before.index)) files.push({ path: "content/articles/index.json", content: `${JSON.stringify(now.index, null, 2)}\n` });
  for (const [file, article] of Object.entries(now.articles)) if (JSON.stringify(article) !== JSON.stringify(before.articles[file])) files.push({ path: `content/articles/${file}`, content: `${JSON.stringify(article, null, 2)}\n` });
  return files;
}
function flatten(data: SectionData | undefined) { return data && !isArticles(data) ? Object.entries(data).flatMap(([path, entries]) => entries.map((entry) => ({ path, entry }))) : []; }

export default function AdminWorkspace() {
  const [section, setSection] = useState<Section>("vocabulary");
  const [drafts, setDrafts] = useState<Partial<Record<Exclude<Section, "review">, SectionData>>>({});
  const [originals, setOriginals] = useState<Partial<Record<Exclude<Section, "review">, SectionData>>>({});
  const [selectedId, setSelectedId] = useState(""); const [selectedArticle, setSelectedArticle] = useState("");
  const [query, setQuery] = useState(""); const [sort, setSort] = useState("lemma"); const [locale, setLocale] = useState("it");
  const [phraseQuery, setPhraseQuery] = useState(""); const [phraseOptions, setPhraseOptions] = useState<Entry[]>([]);
  const [notice, setNotice] = useState(""); const [busy, setBusy] = useState(false); const loaded = useRef(new Set<string>());
  const dataSection = section === "review" ? "vocabulary" : section;

  async function load(target: Exclude<Section, "review">, force = false) {
    if (loaded.current.has(target) && !force) return;
    setNotice("Caricamento…");
    try {
      const response = await fetch(`/api/content?section=${target}`, { cache: "no-store" });
      const data = await response.json() as SectionData & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Caricamento non riuscito.");
      setDrafts((value) => ({ ...value, [target]: data })); setOriginals((value) => ({ ...value, [target]: structuredClone(data) })); loaded.current.add(target);
      if (target === "articles" && isArticles(data)) setSelectedArticle(data.index.entries[0]?.slug ?? "");
      else if (!isArticles(data)) setSelectedId(Object.values(data as FileEntries)[0]?.[0]?.id ?? "");
      setNotice("");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Caricamento non riuscito."); }
  }
  useEffect(() => { void load(dataSection); }, [dataSection]);
  useEffect(() => {
    let active = true;
    fetch("/api/content?section=phrases", { cache: "no-store" }).then((response) => response.json()).then((value: FileEntries) => {
      if (active) setPhraseOptions(Object.values(value).flat() as Entry[]);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const current = drafts[dataSection]; const entries = useMemo(() => flatten(current), [current]);
  const filtered = useMemo(() => entries.filter(({ entry }) => section !== "review" || entry.review.flag === "needs_review")
    .filter(({ entry }) => { const searchable = isArticles(current) ? "" : `${entry.lemma?.text ?? entry.shenedaivan ?? ""} ${entry.legacyId} ${entry.senses?.map((sense) => [sense.translations.it?.text, sense.translations.en?.text, sense.legacyNotes].join(" ")).join(" ") ?? Object.values(entry.translations ?? {}).map((v) => v?.text).join(" ")}`; return !query || searchable.toLocaleLowerCase().includes(query.toLocaleLowerCase()); })
    .sort((a, b) => sort === "created" ? (b.entry.timestamps.createdAt ?? "").localeCompare(a.entry.timestamps.createdAt ?? "") : sort === "updated" ? (b.entry.timestamps.updatedAt ?? "").localeCompare(a.entry.timestamps.updatedAt ?? "") : (a.entry.lemma?.text ?? a.entry.shenedaivan ?? "").localeCompare(b.entry.lemma?.text ?? b.entry.shenedaivan ?? "", "it")), [entries, section, query, sort, current]);
  const active = entries.find((item) => item.entry.id === selectedId); const articles = isArticles(current) ? current : undefined; const article = articles?.articles[`${selectedArticle}.json`];
  const dirty = !drafts[dataSection] || !originals[dataSection] ? [] : changedFiles(dataSection, drafts[dataSection]!, originals[dataSection]!);

  function updateEntry(path: string, entry: Entry, edit: (copy: Entry) => Entry) {
    setDrafts((value) => { const files = value[dataSection] as FileEntries; return { ...value, [dataSection]: { ...files, [path]: files[path].map((item) => item.id === entry.id ? stamp(edit(structuredClone(item))) : item) } }; });
  }
  function updateSense(path: string, entry: Entry, edit: (sense: Sense) => Sense) {
    updateEntry(path, entry, (copy) => {
      const senses = copy.senses ?? [];
      if (senses.length) return { ...copy, senses: senses.map((sense, index) => index ? sense : edit(sense)) };
      const sense: Sense = { id: `sense_${crypto.randomUUID().replaceAll("-", "")}`, categories: [], labels: [], translations: {}, examples: [], notes: {}, references: [] };
      return { ...copy, senses: [edit(sense)] };
    });
  }
  function addEntry() {
    const files = current as FileEntries; if (!files || isArticles(current)) return;
    const path = section === "phrases" ? Object.keys(files)[0] : Object.keys(files).find((name) => name.includes("daivanA")) ?? Object.keys(files)[0]; if (!path) return;
    const now = new Date().toISOString(); const id = `${section === "phrases" ? "phr" : "lex"}_${crypto.randomUUID().replaceAll("-", "")}`;
    const entry: Entry = { schemaVersion: 2, id, legacyId: id, ...(section === "phrases" ? { shenedaivan: "" } : { lemma: { languageId: "shenedaivan", text: "" }, variants: [], senses: [{ id: `sense_${crypto.randomUUID().replaceAll("-", "")}`, categories: [], labels: [], translations: {}, examples: [], notes: {}, references: [] }] }), translations: {}, status: "draft", review: { flag: "clear", note: null, lastReviewedAt: null }, timestamps: { createdAt: now, updatedAt: now }, provenance: { sourceFile: "backoffice", sourceRecordId: id } };
    setDrafts((value) => ({ ...value, [dataSection]: { ...files, [path]: [...files[path], entry] } })); setSelectedId(id); setNotice("Nuova voce in bozza: completa i dati e imposta lo stato su Revisionata quando pronta.");
  }
  function setLocalized(target: Entry, path: string, field: "translations" | "title" | "body", language: string, value: string) {
    if (field === "title" || field === "body") {
      if (!articles || !article) return;
      const updated = { ...article, [field]: { ...article[field], [language]: { text: value || null, status: value ? "reviewed" : "missing" } }, timestamps: { ...article.timestamps, updatedAt: new Date().toISOString() } };
      const { body, ...meta } = updated;
      const index = field === "title" ? { ...articles.index, entries: articles.index.entries.map((item) => item.id === article.id ? meta : item) } : articles.index;
      setDrafts((state) => ({ ...state, articles: { ...articles, index, articles: { ...articles.articles, [`${selectedArticle}.json`]: updated } } }));
    } else updateEntry(path, target, (copy) => copy.senses?.length ? ({ ...copy, senses: copy.senses.map((sense, index) => index ? sense : ({ ...sense, translations: { ...sense.translations, [language]: { text: value || null, status: value ? "reviewed" : "missing" } } })) }) : ({ ...copy, translations: { ...copy.translations, [language]: { text: value || null, status: value ? "reviewed" : "missing" } } }));
  }
  function updateArticleMeta(field: "status" | "group", value: string) {
    if (!articles || !article) return;
    const updated = { ...article, [field]: value, timestamps: { ...article.timestamps, updatedAt: new Date().toISOString() } };
    const { body, ...meta } = updated;
    const index = { ...articles.index, entries: articles.index.entries.map((item) => item.id === article.id ? meta : item) };
    setDrafts((state) => ({ ...state, articles: { ...articles, index, articles: { ...articles.articles, [`${selectedArticle}.json`]: updated } } }));
  }
  async function publish() {
    if (!dirty.length) return; setBusy(true); setNotice("");
    try { const now = new Date(); const pad = (value: number) => String(value).padStart(2, "0"); const message = `backoffice-${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`; const response = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ files: dirty, message }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Pubblicazione non riuscita."); setOriginals((value) => ({ ...value, [dataSection]: structuredClone(drafts[dataSection]!) })); setNotice(`Commit ${result.sha.slice(0, 7)} creato · ${message}.`); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Pubblicazione non riuscita."); } finally { setBusy(false); }
  }
  const activeSense = active?.entry.senses?.[0]; const head = active?.entry;
  const contentPanel = section === "articles" ? (
    <div className="article-layout">
      <aside className="record-panel article-list">
        {articles?.index.entries.map((item) => <button key={item.id} className={`record-row ${selectedArticle === item.slug ? "selected" : ""}`} onClick={() => setSelectedArticle(item.slug)}><strong>{text(item.title, locale) || item.slug}</strong><span>{item.status} · {item.group}</span></button>)}
      </aside>
      {article && <section className="detail-panel article-detail">
        <div className="detail-heading"><div><p className="detail-kicker">CAPITOLO</p><h2>{text(article.title, locale) || article.slug}</h2></div><code>{article.id}</code></div>
        <div className="form-grid">
          <label className="field"><span>Stato</span><select value={article.status} onChange={(event) => updateArticleMeta("status", event.target.value)}><option value="draft">Bozza</option><option value="reviewed">Revisionata</option></select></label>
          <label className="field"><span>Gruppo</span><select value={article.group} onChange={(event) => updateArticleMeta("group", event.target.value)}><option value="grammatica">Grammatica</option><option value="approfondimenti">Approfondimenti</option><option value="racconti">Racconti</option></select></label>
        </div>
        {locales.map((language) => <div className="form-grid" key={language}>
          <label className="field"><span>Titolo · {language}</span><input value={text(article.title, language)} onChange={(event) => setLocalized(article, "", "title", language, event.target.value)} /></label>
          <label className="field wide"><span>Contenuto · {language}</span><textarea rows={8} value={text(article.body, language)} onChange={(event) => setLocalized(article, "", "body", language, event.target.value)} /></label>
        </div>)}
      </section>}
    </div>
  ) : (
    <div className="editor-layout">
      <aside className="record-panel">
        <div className="record-tools">
          <label className="record-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca…" /></label>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Ordina voci"><option value="lemma">Lemma</option><option value="created">Creazione</option><option value="updated">Ultima modifica</option></select>
          {section !== "review" && <button className="add-button" onClick={addEntry}>＋ Nuovo</button>}
        </div>
        <div className="record-list">{filtered.map(({ path, entry }) => <button key={entry.id} className={`record-row ${selectedId === entry.id ? "selected" : ""}`} onClick={() => setSelectedId(entry.id)}><strong>{entry.lemma?.text || entry.shenedaivan || "Nuova voce"}</strong><span>{entry.senses ? text(entry.senses[0]?.translations, "it") || text(entry.senses[0]?.translations, "en") : text(entry.translations, "it") || text(entry.translations, "en")}</span><small>{entry.status}{entry.review.flag === "needs_review" ? " · DA CONTROLLARE" : ""} · {path.split("/").at(-1)}</small></button>)}</div>
      </aside>
      <section className="detail-panel">
        {head ? <>
          <div className="detail-heading"><div><p className="detail-kicker">{section === "phrases" ? "FAUKON" : "VOCE LESSICALE"}</p><h2>{head.lemma?.text || head.shenedaivan || "Nuova voce"}</h2></div><code>{head.id}</code></div>
          <div className="form-grid">
            <label className="field wide"><span>{section === "phrases" ? "Frase Shenedaivan" : "Lemma Shenedaivan"}</span><input value={head.lemma?.text ?? head.shenedaivan ?? ""} onChange={(event) => updateEntry(active!.path, head, (copy) => copy.lemma ? { ...copy, lemma: { ...copy.lemma, text: event.target.value } } : { ...copy, shenedaivan: event.target.value })} /></label>
            {section === "phrases" && <label className="field"><span>Pronuncia</span><input value={head.pronunciation ?? ""} onChange={(event) => updateEntry(active!.path, head, (copy) => ({ ...copy, pronunciation: event.target.value || null }))} /></label>}
            {locales.map((language) => <label className="field" key={language}><span>Traduzione · {language}</span><input value={section === "phrases" ? text(head.translations, language) : text(activeSense?.translations, language)} onChange={(event) => setLocalized(head, active!.path, "translations", language, event.target.value)} /></label>)}
            {(section === "vocabulary" || section === "review") && <div className="field wide"><span>Categoria grammaticale</span>{!activeSense?.categories.length && <small className="category-hint">Nessuna categoria assegnata: seleziona quella corretta.</small>}<div className="category-options">{categories.map((category) => <label key={category}><input type="checkbox" checked={activeSense?.categories.includes(category) ?? false} onChange={(event) => updateSense(active!.path, head, (sense) => ({ ...sense, categories: event.target.checked ? [...sense.categories, category] : sense.categories.filter((id) => id !== category) }))} /><span>{labels[category]}</span></label>)}</div></div>}
            {section === "vocabulary" && <label className="field wide"><span>Varianti (una per riga)</span><textarea rows={3} value={(head.variants ?? []).map((variant) => variant.text).join("\n")} onChange={(event) => updateEntry(active!.path, head, (copy) => ({ ...copy, variants: event.target.value.split("\n").map((line, index) => ({ id: copy.variants?.[index]?.id ?? `var_${crypto.randomUUID().replaceAll("-", "")}`, text: line.trim(), kind: "legacy_unclassified" })).filter((variant) => variant.text) }))} /></label>}
            {section === "vocabulary" && <div className="field wide"><span>Riferimenti Faukon · seleziona le frasi collegate</span><input value={phraseQuery} onChange={(event) => setPhraseQuery(event.target.value)} placeholder="Filtra per Shenedaivan, italiano o ID legacy" /><select multiple size={5} value={(activeSense?.references ?? []).flatMap((reference) => reference.targetId ? [reference.targetId] : [])} onChange={(event) => { const ids = [...event.currentTarget.selectedOptions].map((option) => option.value); updateSense(active!.path, head, (sense) => ({ ...sense, references: [...sense.references.filter((reference) => !reference.targetId), ...ids.map((targetId) => ({ type: "phrase" as const, targetId }))] })); }}>{phraseOptions.filter((phrase) => `${phrase.shenedaivan ?? ""} ${phrase.legacyId} ${text(phrase.translations, "it")}`.toLocaleLowerCase().includes(phraseQuery.toLocaleLowerCase())).map((phrase) => <option value={phrase.id} key={phrase.id}>{phrase.shenedaivan} · {text(phrase.translations, "it")} · {phrase.legacyId}</option>)}</select></div>}
            {section === "vocabulary" && <label className="field wide"><span>Note legacy</span><textarea rows={4} value={activeSense?.legacyNotes ?? ""} onChange={(event) => updateSense(active!.path, head, (sense) => ({ ...sense, legacyNotes: event.target.value }))} /></label>}
          </div>
          <div className="form-grid record-status-grid">
            <label className="field"><span>Stato editoriale</span><select value={head.status} onChange={(event) => updateEntry(active!.path, head, (copy) => ({ ...copy, status: event.target.value as Entry["status"], review: { ...copy.review, lastReviewedAt: event.target.value === "reviewed" ? new Date().toISOString() : copy.review.lastReviewedAt } }))}><option value="draft">Bozza · non pubblicata</option><option value="reviewed">Revisionata · pubblicabile</option></select></label>
            <label className="field"><span>Controllo qualità</span><select value={head.review.flag} onChange={(event) => updateEntry(active!.path, head, (copy) => ({ ...copy, review: { ...copy.review, flag: event.target.value as Entry["review"]["flag"] } }))}><option value="clear">Nessun controllo richiesto</option><option value="needs_review">Da controllare</option></select></label>
            <label className="field wide"><span>Nota per il revisore</span><textarea rows={3} value={head.review.note ?? ""} onChange={(event) => updateEntry(active!.path, head, (copy) => ({ ...copy, review: { ...copy.review, note: event.target.value || null } }))} /></label>
          </div>
          <div className="record-meta"><span>Creato</span><code>{head.timestamps.createdAt ?? "Data storica non disponibile"}</code><span>Ultima modifica</span><code>{head.timestamps.updatedAt ?? "Data storica non disponibile"}</code><span>Legacy ID</span><code>{head.legacyId}</code></div>
        </> : <div className="editor-empty"><span>✳</span><p>Seleziona una voce.</p></div>}
      </section>
    </div>
  );

  return <main className="admin-shell">
    <aside className="admin-rail"><a className="admin-brand" href="/"><span className="admin-mark">✳</span><span><strong>Shenedaivan</strong><small>AREA PRIVATA</small></span></a><div className="rail-label">CONTENUTI</div><nav className="admin-nav" aria-label="Sezioni">{(Object.keys(details) as Section[]).map((key) => <button key={key} className={section === key ? "active" : ""} onClick={() => { setSection(key); setQuery(""); setNotice(""); }}><span className="nav-number">·</span>{details[key].label}</button>)}</nav><div className="rail-note"><span className="status-dot"/><div><strong>Versionato con Git</strong><small>Ogni pubblicazione crea un commit reversibile.</small></div></div><a className="public-link" href="https://ganavion.github.io/shenedaivan/" target="_blank" rel="noreferrer">Apri il sito pubblico ↗</a></aside>
    <section className="admin-main"><header className="admin-topbar"><div className="crumbs"><span>Backoffice</span><i>/</i><strong>{details[section].label}</strong></div><span className="top-status">Accesso protetto da Vercel</span></header><div className="admin-content">
      <div className="page-heading"><div><p className="admin-eyebrow">EDITOR · CONTENUTI</p><h1>{details[section].title}<span>.</span></h1><p>{details[section].description}</p></div><div className="content-count"><strong>{section === "articles" ? articles?.index.entries.length ?? "—" : section === "review" ? filtered.length : entries.length}</strong><span>{section === "articles" ? "capitoli" : section === "phrases" ? "frasi" : "voci"}</span></div></div>
      {notice && <div className="notice" role="status">{notice}</div>}
      {contentPanel}
      <footer className="publish-bar"><div className="publish-info"><span className={`draft-indicator ${dirty.length ? "unsaved" : ""}`} /><div><strong>{dirty.length ? `${dirty.length} file modificati` : "Tutto salvato"}</strong><small>La pubblicazione crea un commit Git. Le voci Bozza non appaiono nel sito.</small></div></div><button className="publish-button" disabled={!dirty.length || busy} onClick={() => void publish()}>{busy ? "Pubblico…" : "Pubblica"} ↗</button></footer>
    </div></section>
  </main>;
}
