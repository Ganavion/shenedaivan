"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Section = "vocabulary" | "phrases" | "articles" | "review" | "languages" | "translation-work";
type ContentSection = "vocabulary" | "phrases" | "articles";
type Localized = Record<string, { text: string | null; status: "draft" | "reviewed" | "missing" }>;
type Sense = { id: string; categories: string[]; labels: string[]; translations: Localized; examples: unknown[]; notes: Localized; references: { type: "phrase"; targetId: string | null; legacyNumber?: number }[]; legacyCategoryCodes?: string[] };
type Entry = { schemaVersion: 2; id: string; legacyId: string; lemma?: { languageId: "shenedaivan"; text: string }; variants?: { id: string; text: string; kind: string }[]; senses?: Sense[]; shenedaivan?: string; pronunciation?: string | null; translations?: Localized; status: "draft" | "reviewed"; review: { flag: "clear" | "needs_review"; note: string | null; lastReviewedAt: string | null }; timestamps: { createdAt: string | null; updatedAt: string | null }; provenance: Record<string, string> };
type Article = Entry & { slug: string; group: string; title: Localized; body: Localized; file: string };
type FileEntries = Record<string, Entry[]>;
type ArticleData = { index: { schemaVersion: number; entries: Omit<Article, "body">[] }; articles: Record<string, Article> };
type SectionData = FileEntries | ArticleData;
type ActiveLanguage = { id: string; bcp47?: string; labels: Record<string, string>; direction: "ltr" | "rtl"; contentEnabled?: boolean };
type LanguageCandidate = { id: string; name: string; englishName: string; direction: "ltr" | "rtl" };
type LanguageConfiguration = { active: ActiveLanguage[]; catalog: { source: { name: string; url: string; updatedAt: string; threshold: number }; languages: LanguageCandidate[] } };

const uiLocales = ["it", "en", "de", "es", "ru", "ar", "ja"];
const categories = ["noun", "adjective", "adverb", "verb", "pronoun", "conjunction", "preposition", "article", "proper_noun", "numeral", "interjection", "other"];
const labels: Record<string, string> = { noun: "Sostantivo", adjective: "Aggettivo", adverb: "Avverbio", verb: "Verbo", pronoun: "Pronome", conjunction: "Congiunzione", preposition: "Preposizione", article: "Articolo", proper_noun: "Nome proprio", numeral: "Numerale", interjection: "Interiezione", other: "Altro" };
const details: Record<Section, { label: string; title: string; description: string }> = {
  vocabulary: { label: "Vocabolario", title: "Le parole", description: "Modifica le voci e le traduzioni in tutte le lingue." },
  phrases: { label: "Frasi", title: "Le espressioni", description: "Rivedi le frasi Faukon e le loro traduzioni." },
  articles: { label: "Grammatica", title: "Regole e testi", description: "Modifica titoli e contenuti localizzati." },
  review: { label: "Da controllare", title: "Coda di revisione", description: "Voci segnalate per una verifica editoriale." },
  languages: { label: "Lingue", title: "Copertura linguistica", description: "Misura le traduzioni e le note disponibili per ogni lingua." },
  "translation-work": { label: "Traduzioni", title: "Completa le lingue", description: "Trova i sensi che hanno ancora informazioni da completare." },
};

function isArticles(value: SectionData | undefined): value is ArticleData { return Boolean(value && "index" in value); }
function text(value: Localized | undefined, locale: string) { return value?.[locale]?.text ?? ""; }
function stamp(entry: Entry): Entry { return { ...entry, timestamps: { ...entry.timestamps, updatedAt: new Date().toISOString() } }; }
function changedFiles(section: ContentSection, current: SectionData, original: SectionData) {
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
  const [drafts, setDrafts] = useState<Partial<Record<ContentSection, SectionData>>>({});
  const [originals, setOriginals] = useState<Partial<Record<ContentSection, SectionData>>>({});
  const [selectedId, setSelectedId] = useState(""); const [selectedSenseId, setSelectedSenseId] = useState(""); const [selectedArticle, setSelectedArticle] = useState("");
  const [translationSelection, setTranslationSelection] = useState(false);
  const [query, setQuery] = useState(""); const [sort, setSort] = useState("lemma"); const [locale, setLocale] = useState("it");
  const [editingLanguage, setEditingLanguage] = useState("it"); const [referenceLanguage, setReferenceLanguage] = useState("it"); const [workingLanguage, setWorkingLanguage] = useState("en");
  const [selectedCatalogLanguage, setSelectedCatalogLanguage] = useState(""); const [senseLanguageToAdd, setSenseLanguageToAdd] = useState("");
  const [languageConfiguration, setLanguageConfiguration] = useState<LanguageConfiguration>(); const [originalLanguageConfiguration, setOriginalLanguageConfiguration] = useState<LanguageConfiguration>();
  const [phraseQuery, setPhraseQuery] = useState(""); const [phraseOptions, setPhraseOptions] = useState<Entry[]>([]);
  const [notice, setNotice] = useState(""); const [busy, setBusy] = useState(false); const loaded = useRef(new Set<string>()); const languagesLoaded = useRef(false);
  const dataSection: ContentSection = section === "phrases" ? "phrases" : section === "articles" ? "articles" : "vocabulary";

  async function load(target: ContentSection, force = false) {
    if (loaded.current.has(target) && !force) return;
    setNotice("Caricamento…");
    try {
      const response = await fetch(`/api/content?section=${target}`, { cache: "no-store" });
      const data = await response.json() as SectionData & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Caricamento non riuscito.");
      setDrafts((value) => ({ ...value, [target]: data })); setOriginals((value) => ({ ...value, [target]: structuredClone(data) })); loaded.current.add(target);
      if (target === "articles" && isArticles(data)) setSelectedArticle(data.index.entries[0]?.slug ?? "");
      else if (!isArticles(data)) { const first = Object.values(data as FileEntries)[0]?.[0]; setSelectedId(first?.id ?? ""); setSelectedSenseId(first?.senses?.[0]?.id ?? ""); }
      setNotice("");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Caricamento non riuscito."); }
  }
  async function loadLanguages(force = false) {
    if (languagesLoaded.current && !force) return;
    try {
      const response = await fetch("/api/content?section=languages", { cache: "no-store" });
      const data = await response.json() as LanguageConfiguration & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Caricamento delle lingue non riuscito.");
      setLanguageConfiguration(data); setOriginalLanguageConfiguration(structuredClone(data)); languagesLoaded.current = true;
    } catch (error) { setNotice(error instanceof Error ? error.message : "Caricamento delle lingue non riuscito."); }
  }
  useEffect(() => { void load(dataSection); if (section === "languages" || section === "translation-work" || section === "vocabulary" || section === "review") void loadLanguages(); }, [dataSection, section]);
  useEffect(() => {
    let active = true;
    fetch("/api/content?section=phrases", { cache: "no-store" }).then((response) => response.json()).then((value: FileEntries) => {
      if (active) setPhraseOptions(Object.values(value).flat() as Entry[]);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => { if (section === "translation-work") setEditingLanguage(workingLanguage); }, [section, workingLanguage]);
  useEffect(() => { setTranslationSelection(false); }, [section]);

  const current = drafts[dataSection]; const entries = useMemo(() => flatten(current), [current]);
  const activeLanguages = (languageConfiguration?.active ?? []).filter((language) => language.id !== "shenedaivan" && language.contentEnabled !== false);
  const languageName = (id: string) => languageConfiguration?.active.find((language) => language.id === id)?.labels.it ?? languageConfiguration?.catalog.languages.find((language) => language.id === id)?.name ?? id;
  const allSenses = useMemo(() => entries.flatMap(({ path, entry }) => (entry.senses ?? []).map((sense, index) => ({ path, entry, sense, index }))), [entries]);
  const languageStats = useMemo(() => activeLanguages.map((language) => {
    const translated = allSenses.filter(({ sense }) => Boolean(sense.translations?.[language.id]?.text?.trim())).length;
    const noted = allSenses.filter(({ sense }) => Boolean(sense.notes?.[language.id]?.text?.trim())).length;
    return { ...language, translated, noted, total: allSenses.length };
  }), [activeLanguages, allSenses]);
  const filtered = useMemo(() => entries.filter(({ entry }) => section !== "review" || entry.review.flag === "needs_review")
    .filter(({ entry }) => { const searchable = `${entry.lemma?.text ?? entry.shenedaivan ?? ""} ${entry.legacyId} ${entry.senses?.map((sense) => [sense.translations.it?.text, sense.translations.en?.text, ...Object.values(sense.notes ?? {}).map((note) => note?.text)].join(" ")).join(" ") ?? Object.values(entry.translations ?? {}).map((v) => v?.text).join(" ")}`; return !query || searchable.toLocaleLowerCase().includes(query.toLocaleLowerCase()); })
    .sort((a, b) => sort === "created" ? (b.entry.timestamps.createdAt ?? "").localeCompare(a.entry.timestamps.createdAt ?? "") : sort === "updated" ? (b.entry.timestamps.updatedAt ?? "").localeCompare(a.entry.timestamps.updatedAt ?? "") : (a.entry.lemma?.text ?? a.entry.shenedaivan ?? "").localeCompare(b.entry.lemma?.text ?? b.entry.shenedaivan ?? "", "it")), [entries, section, query, sort]);
  const translationWorkItems = useMemo(() => allSenses.filter(({ sense }) => {
    const reference = sense.translations?.[referenceLanguage]?.text?.trim() || sense.notes?.[referenceLanguage]?.text?.trim();
    const targetTranslation = sense.translations?.[workingLanguage]?.text?.trim();
    const targetNote = sense.notes?.[workingLanguage]?.text?.trim();
    return Boolean(reference) && (!targetTranslation || !targetNote);
  }).filter(({ entry, sense }) => !query || `${entry.lemma?.text ?? ""} ${entry.legacyId} ${sense.translations?.[referenceLanguage]?.text ?? ""}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())), [allSenses, referenceLanguage, workingLanguage, query]);
  const active = entries.find((item) => item.entry.id === selectedId); const head = active?.entry; const activeSense = head?.senses?.find((sense) => sense.id === selectedSenseId) ?? head?.senses?.[0]; const articles = isArticles(current) ? current : undefined; const article = articles?.articles[`${selectedArticle}.json`];
  const contentDirty = !drafts[dataSection] || !originals[dataSection] ? [] : changedFiles(dataSection, drafts[dataSection]!, originals[dataSection]!);
  const languageDirty = languageConfiguration && originalLanguageConfiguration && JSON.stringify(languageConfiguration) !== JSON.stringify(originalLanguageConfiguration) ? [{ path: "content/languages.json", content: `${JSON.stringify(languageConfiguration.active, null, 2)}\n` }] : [];
  const dirty = [...contentDirty, ...languageDirty];
  const activeSenseLanguageIds = [...new Set(["en", ...Object.entries(activeSense?.translations ?? {}).filter(([, value]) => Boolean(value?.text?.trim()) || value?.status === "draft").map(([language]) => language), ...Object.entries(activeSense?.notes ?? {}).filter(([, value]) => Boolean(value?.text?.trim())).map(([language]) => language), editingLanguage])].filter((id) => id === "en" || id === "it" || activeLanguages.some((language) => language.id === id));
  const addableSenseLanguages = activeLanguages.filter((language) => !activeSenseLanguageIds.includes(language.id));

  function updateEntry(path: string, entry: Entry, edit: (copy: Entry) => Entry) {
    setDrafts((value) => { const files = value[dataSection] as FileEntries; return { ...value, [dataSection]: { ...files, [path]: files[path].map((item) => item.id === entry.id ? stamp(edit(structuredClone(item))) : item) } }; });
  }
  function updateSense(path: string, entry: Entry, edit: (sense: Sense) => Sense) {
    updateEntry(path, entry, (copy) => {
      const senses = copy.senses ?? [];
      if (senses.length) {
        const targetId = senses.some((sense) => sense.id === selectedSenseId) ? selectedSenseId : senses[0].id;
        return { ...copy, senses: senses.map((sense) => sense.id === targetId ? edit(sense) : sense) };
      }
      const sense: Sense = { id: `sense_${crypto.randomUUID().replaceAll("-", "")}`, categories: [], labels: [], translations: {}, examples: [], notes: {}, references: [] };
      const created = edit(sense); return { ...copy, senses: [created] };
    });
  }
  function addEntry() {
    const files = current as FileEntries; if (!files || isArticles(current)) return;
    const path = section === "phrases" ? Object.keys(files)[0] : Object.keys(files).find((name) => name.includes("daivanA")) ?? Object.keys(files)[0]; if (!path) return;
    const now = new Date().toISOString(); const id = `${section === "phrases" ? "phr" : "lex"}_${crypto.randomUUID().replaceAll("-", "")}`;
    const senseId = `sense_${crypto.randomUUID().replaceAll("-", "")}`;
    const entry: Entry = { schemaVersion: 2, id, legacyId: id, ...(section === "phrases" ? { shenedaivan: "" } : { lemma: { languageId: "shenedaivan", text: "" }, variants: [], senses: [{ id: senseId, categories: [], labels: [], translations: { en: { text: null, status: "draft" } }, examples: [], notes: {}, references: [] }] }), translations: {}, status: "draft", review: { flag: "clear", note: null, lastReviewedAt: null }, timestamps: { createdAt: now, updatedAt: now }, provenance: { sourceFile: "backoffice", sourceRecordId: id } };
    setDrafts((value) => ({ ...value, [dataSection]: { ...files, [path]: [...files[path], entry] } })); setSelectedId(id); setSelectedSenseId(senseId); setEditingLanguage("it"); setNotice("Nuova voce in bozza: inserisci la traduzione inglese obbligatoria e completa i dati prima di pubblicare.");
  }
  function setLocalized(target: Entry, path: string, field: "translations" | "title" | "body", language: string, value: string) {
    if (field === "title" || field === "body") {
      if (!articles || !article) return;
      const updated = { ...article, [field]: { ...article[field], [language]: { text: value || null, status: value ? "reviewed" : "missing" } }, timestamps: { ...article.timestamps, updatedAt: new Date().toISOString() } };
      const { body, ...meta } = updated;
      const index = field === "title" ? { ...articles.index, entries: articles.index.entries.map((item) => item.id === article.id ? meta : item) } : articles.index;
      setDrafts((state) => ({ ...state, articles: { ...articles, index, articles: { ...articles.articles, [`${selectedArticle}.json`]: updated } } }));
    } else updateEntry(path, target, (copy) => copy.senses?.length ? ({ ...copy, senses: copy.senses.map((sense) => {
      if (sense.id !== selectedSenseId) return sense;
      const previous = sense.translations[language];
      const status = value.trim() ? "reviewed" : previous?.text?.trim() || previous?.status === "draft" ? "draft" : previous?.status ?? "missing";
      return { ...sense, translations: { ...sense.translations, [language]: { text: value || null, status } } };
    }) }) : ({ ...copy, translations: { ...copy.translations, [language]: { text: value || null, status: value ? "reviewed" : "missing" } } }));
  }
  function setSenseNote(path: string, target: Entry, language: string, value: string) {
    updateSense(path, target, (sense) => ({ ...sense, translations: sense.translations.en?.text?.trim() ? sense.translations : { ...sense.translations, en: { text: null, status: "draft" } }, notes: { ...sense.notes, [language]: { text: value || null, status: value ? "reviewed" : "missing" } } }));
  }
  function addSenseLanguage(language: string) {
    if (!active?.path || !head || !activeSense) return;
    updateSense(active.path, head, (sense) => ({ ...sense, translations: { ...sense.translations, ...(sense.translations.en?.text?.trim() ? {} : { en: { text: null, status: "draft" as const } }), [language]: { text: null, status: "draft" } }, notes: { ...sense.notes, [language]: { text: null, status: "missing" } } }));
    setEditingLanguage(language);
  }
  function removeSenseLanguage(language: string) {
    if (!active?.path || !head) return;
    updateSense(active.path, head, (sense) => {
      const translations = { ...sense.translations }; const notes = { ...sense.notes };
      delete translations[language]; delete notes[language];
      return { ...sense, translations, notes };
    });
    setEditingLanguage(language === "it" ? "en" : "it");
  }
  function enableLanguage(language: LanguageCandidate) {
    if (!languageConfiguration || languageConfiguration.active.some((item) => item.id === language.id)) return;
    const labels = Object.fromEntries(uiLocales.map((ui) => [ui, ui === "it" ? language.name : language.englishName]));
    const active: ActiveLanguage = { id: language.id, bcp47: language.id, labels, direction: language.direction, contentEnabled: true };
    setLanguageConfiguration((value) => value ? { ...value, active: [...value.active.filter((item) => item.id !== "shenedaivan"), active, ...value.active.filter((item) => item.id === "shenedaivan")] } : value);
    setEditingLanguage(language.id); setNotice(`${language.name} è disponibile per le voci. Premi Pubblica per salvare il catalogo.`);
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
    try { const now = new Date(); const pad = (value: number) => String(value).padStart(2, "0"); const message = `backoffice-${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`; const response = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ files: dirty, message }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error ?? "Pubblicazione non riuscita."); if (contentDirty.length) setOriginals((value) => ({ ...value, [dataSection]: structuredClone(drafts[dataSection]!) })); if (languageDirty.length && languageConfiguration) setOriginalLanguageConfiguration(structuredClone(languageConfiguration)); setNotice(`Commit ${result.sha.slice(0, 7)} creato · ${message}.`); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Pubblicazione non riuscita."); } finally { setBusy(false); }
  }
  const contentPanel = section === "languages" ? (
    <section className="language-dashboard">
      <div className="language-dashboard-intro"><div><p className="admin-eyebrow">STATISTICHE · SENSI LESSICALI</p><h2>Una misura del lavoro svolto.</h2><p>Un senso è contato come tradotto o annotato quando il relativo campo contiene testo.</p></div>
        <div className="language-add"><label className="field"><span>Aggiungi una lingua supportata</span><select value={selectedCatalogLanguage} onChange={(event) => setSelectedCatalogLanguage(event.target.value)}><option value="">Scegli una lingua…</option>{(languageConfiguration?.catalog.languages ?? []).filter((language) => !activeLanguages.some((activeLanguage) => activeLanguage.id === language.id)).map((language) => <option value={language.id} key={language.id}>{language.name} · {language.englishName}</option>)}</select></label><button className="add-button" disabled={!selectedCatalogLanguage} onClick={() => { const candidate = languageConfiguration?.catalog.languages.find((language) => language.id === selectedCatalogLanguage); if (candidate) enableLanguage(candidate); setSelectedCatalogLanguage(""); }}>＋ Aggiungi lingua</button></div>
      </div>
      <div className="language-stats-grid">{languageStats.map((language) => <article className="language-stat-card" key={language.id}><div className="language-stat-heading"><div><strong>{languageName(language.id)}</strong><code>{language.id}</code></div><span>{language.translated.toLocaleString("it-IT")} / {language.total.toLocaleString("it-IT")}</span></div><div className="language-stat-caption">Sensi con traduzione</div><div className="language-meter"><span style={{ width: `${language.total ? language.translated / language.total * 100 : 0}%` }} /></div><div className="language-stat-heading language-stat-heading--notes"><span>Note compilate</span><strong>{language.noted.toLocaleString("it-IT")} / {language.total.toLocaleString("it-IT")}</strong></div><div className="language-meter language-meter--notes"><span style={{ width: `${language.total ? language.noted / language.total * 100 : 0}%` }} /></div><small>{language.total ? `${Math.round(language.translated / language.total * 100)}% dei sensi tradotti · ${Math.round(language.noted / language.total * 100)}% con nota` : "Nessun senso nel vocabolario"}</small></article>)}</div>
      {languageConfiguration?.catalog.source && <p className="language-source">Catalogo: <a href={languageConfiguration.catalog.source.url} target="_blank" rel="noreferrer">{languageConfiguration.catalog.source.name}</a> · aggiornato {languageConfiguration.catalog.source.updatedAt}. Catalano incluso su richiesta.</p>}
    </section>
  ) : section === "articles" ? (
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
        {uiLocales.map((language) => <div className="form-grid" key={language}>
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
          {(section === "vocabulary" || section === "phrases") && <button className="add-button" onClick={addEntry}>＋ Nuovo</button>}
        </div>
        <div className="record-list">{section === "translation-work" ? translationWorkItems.map(({ path, entry, sense, index }) => {
          const missingTranslation = !sense.translations?.[workingLanguage]?.text?.trim(); const missingNote = !sense.notes?.[workingLanguage]?.text?.trim();
          return <button key={`${entry.id}:${sense.id}`} className={`record-row ${selectedId === entry.id && selectedSenseId === sense.id ? "selected" : ""}`} onClick={() => { setSelectedId(entry.id); setSelectedSenseId(sense.id); setEditingLanguage(workingLanguage); setTranslationSelection(true); }}><strong>{entry.lemma?.text || "Voce senza lemma"} <small>· {index + 1}</small></strong><span>{sense.translations?.[referenceLanguage]?.text || sense.notes?.[referenceLanguage]?.text}</span><small>{[missingTranslation && "Traduzione mancante", missingNote && "Nota mancante"].filter(Boolean).join(" · ")} · {path.split("/").at(-1)}</small></button>;
        }) : filtered.map(({ path, entry }) => <button key={entry.id} className={`record-row ${selectedId === entry.id ? "selected" : ""}`} onClick={() => { setSelectedId(entry.id); setSelectedSenseId(entry.senses?.[0]?.id ?? ""); }}><strong>{entry.lemma?.text || entry.shenedaivan || "Nuova voce"}</strong><span>{entry.senses ? text(entry.senses[0]?.translations, "it") || text(entry.senses[0]?.translations, "en") : text(entry.translations, "it") || text(entry.translations, "en")}</span><small>{entry.status}{entry.review.flag === "needs_review" ? " · DA CONTROLLARE" : ""} · {path.split("/").at(-1)}</small></button>)}</div>
      </aside>
      <section className="detail-panel">
        {section === "translation-work" && <div className="translation-work-tools"><p className="admin-eyebrow">CONFRONTO E TRADUZIONE</p><div className="form-grid"><label className="field"><span>Lingua di riferimento</span><select value={referenceLanguage} onChange={(event) => { const next = event.target.value; setReferenceLanguage(next); if (next === workingLanguage) setWorkingLanguage(activeLanguages.find((language) => language.id !== next)?.id ?? "en"); }}>{activeLanguages.map((language) => <option value={language.id} key={language.id}>{languageName(language.id)}</option>)}</select></label><label className="field"><span>Lingua su cui lavoro</span><select value={workingLanguage} onChange={(event) => { const next = event.target.value; setWorkingLanguage(next); if (next === referenceLanguage) setReferenceLanguage(activeLanguages.find((language) => language.id !== next)?.id ?? "it"); }}>{activeLanguages.filter((language) => language.id !== referenceLanguage).map((language) => <option value={language.id} key={language.id}>{languageName(language.id)}</option>)}</select></label></div><small>{translationWorkItems.length.toLocaleString("it-IT")} sensi con traduzione o nota ancora da completare nella lingua di lavoro.</small></div>}
        {head && (section !== "translation-work" || translationSelection) ? <>
          <div className="detail-heading"><div><p className="detail-kicker">{section === "phrases" ? "FAUKON" : "VOCE LESSICALE"}</p><h2>{head.lemma?.text || head.shenedaivan || "Nuova voce"}</h2></div><code>{head.id}</code></div>
          {head.senses && head.senses.length > 1 && <div className="sense-picker"><label className="field"><span>Significato</span><select value={activeSense?.id ?? ""} onChange={(event) => setSelectedSenseId(event.target.value)}>{head.senses.map((sense, index) => <option value={sense.id} key={sense.id}>{index + 1}. {text(sense.translations, editingLanguage) || text(sense.translations, "en") || "Traduzione da inserire"}</option>)}</select></label></div>}
          <div className="form-grid">
            <label className="field wide"><span>{section === "phrases" ? "Frase Shenedaivan" : "Lemma Shenedaivan"}</span><input value={head.lemma?.text ?? head.shenedaivan ?? ""} onChange={(event) => updateEntry(active!.path, head, (copy) => copy.lemma ? { ...copy, lemma: { ...copy.lemma, text: event.target.value } } : { ...copy, shenedaivan: event.target.value })} /></label>
            {section === "phrases" && <label className="field"><span>Pronuncia</span><input value={head.pronunciation ?? ""} onChange={(event) => updateEntry(active!.path, head, (copy) => ({ ...copy, pronunciation: event.target.value || null }))} /></label>}
            {section === "phrases" && uiLocales.map((language) => <label className="field" key={language}><span>Traduzione · {language}</span><input value={text(head.translations, language)} onChange={(event) => setLocalized(head, active!.path, "translations", language, event.target.value)} /></label>)}
            {(section === "vocabulary" || section === "review" || section === "translation-work") && activeSense && <div className="field wide localized-sense-editor">
              <span>Lingue presenti in questo significato</span>
              <div className="language-switch-row"><select value={editingLanguage} onChange={(event) => setEditingLanguage(event.target.value)} aria-label="Lingua da modificare">{activeSenseLanguageIds.map((language) => <option value={language} key={language}>{languageName(language)}{language === "en" ? " · obbligatoria" : ""}</option>)}</select>
                {addableSenseLanguages.length > 0 && <div className="language-add-inline"><select value={senseLanguageToAdd} onChange={(event) => setSenseLanguageToAdd(event.target.value)} aria-label="Aggiungi lingua"><option value="">＋ Aggiungi un’altra lingua</option>{addableSenseLanguages.map((language) => <option key={language.id} value={language.id}>{languageName(language.id)}</option>)}</select><button type="button" className="add-button" disabled={!senseLanguageToAdd} onClick={() => { addSenseLanguage(senseLanguageToAdd); setSenseLanguageToAdd(""); }}>Aggiungi</button></div>}
                {editingLanguage !== "en" && editingLanguage !== "it" && <button type="button" className="remove-language" onClick={() => removeSenseLanguage(editingLanguage)}>Rimuovi lingua</button>}
              </div>
              <div className="form-grid localized-sense-fields"><label className="field"><span>Traduzione · {languageName(editingLanguage)}{editingLanguage === "en" ? " · obbligatoria" : ""}</span><input dir={languageConfiguration?.active.find((language) => language.id === editingLanguage)?.direction ?? "auto"} value={text(activeSense.translations, editingLanguage)} onChange={(event) => setLocalized(head, active!.path, "translations", editingLanguage, event.target.value)} /></label><label className="field"><span>Nota pubblica · {languageName(editingLanguage)}</span><textarea dir={languageConfiguration?.active.find((language) => language.id === editingLanguage)?.direction ?? "auto"} rows={4} value={text(activeSense.notes, editingLanguage)} onChange={(event) => setSenseNote(active!.path, head, editingLanguage, event.target.value)} placeholder="Spiegazione per chi sta imparando questa parola" /></label></div>
            </div>}
            {(section === "vocabulary" || section === "review" || section === "translation-work") && <div className="field wide"><span>Categoria grammaticale</span>{!activeSense?.categories.length && <small className="category-hint">Nessuna categoria assegnata: seleziona quella corretta.</small>}<div className="category-options">{categories.map((category) => <label key={category}><input type="checkbox" checked={activeSense?.categories.includes(category) ?? false} onChange={(event) => updateSense(active!.path, head, (sense) => ({ ...sense, categories: event.target.checked ? [...sense.categories, category] : sense.categories.filter((id) => id !== category) }))} /><span>{labels[category]}</span></label>)}</div></div>}
            {section === "vocabulary" && <label className="field wide"><span>Varianti (una per riga)</span><textarea rows={3} value={(head.variants ?? []).map((variant) => variant.text).join("\n")} onChange={(event) => updateEntry(active!.path, head, (copy) => ({ ...copy, variants: event.target.value.split("\n").map((line, index) => ({ id: copy.variants?.[index]?.id ?? `var_${crypto.randomUUID().replaceAll("-", "")}`, text: line.trim(), kind: "legacy_unclassified" })).filter((variant) => variant.text) }))} /></label>}
            {section === "vocabulary" && <div className="field wide"><span>Riferimenti Faukon · seleziona le frasi collegate</span><input value={phraseQuery} onChange={(event) => setPhraseQuery(event.target.value)} placeholder="Filtra per Shenedaivan, italiano o ID legacy" /><select multiple size={5} value={(activeSense?.references ?? []).flatMap((reference) => reference.targetId ? [reference.targetId] : [])} onChange={(event) => { const ids = [...event.currentTarget.selectedOptions].map((option) => option.value); updateSense(active!.path, head, (sense) => ({ ...sense, references: [...sense.references.filter((reference) => !reference.targetId), ...ids.map((targetId) => ({ type: "phrase" as const, targetId }))] })); }}>{phraseOptions.filter((phrase) => `${phrase.shenedaivan ?? ""} ${phrase.legacyId} ${text(phrase.translations, "it")}`.toLocaleLowerCase().includes(phraseQuery.toLocaleLowerCase())).map((phrase) => <option value={phrase.id} key={phrase.id}>{phrase.shenedaivan} · {text(phrase.translations, "it")} · {phrase.legacyId}</option>)}</select></div>}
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
      <div className="page-heading"><div><p className="admin-eyebrow">EDITOR · CONTENUTI</p><h1>{details[section].title}<span>.</span></h1><p>{details[section].description}</p></div><div className="content-count"><strong>{section === "articles" ? articles?.index.entries.length ?? "—" : section === "review" ? filtered.length : section === "translation-work" ? translationWorkItems.length : section === "languages" ? languageStats.length : entries.length}</strong><span>{section === "articles" ? "capitoli" : section === "phrases" ? "frasi" : section === "translation-work" ? "sensi da completare" : section === "languages" ? "lingue attive" : "voci"}</span></div></div>
      {notice && <div className="notice" role="status">{notice}</div>}
      {contentPanel}
      <footer className="publish-bar"><div className="publish-info"><span className={`draft-indicator ${dirty.length ? "unsaved" : ""}`} /><div><strong>{dirty.length ? `${dirty.length} file modificati` : "Tutto salvato"}</strong><small>La pubblicazione crea un commit Git. Le voci Bozza non appaiono nel sito.</small></div></div><button className="publish-button" disabled={!dirty.length || busy} onClick={() => void publish()}>{busy ? "Pubblico…" : "Pubblica"} ↗</button></footer>
    </div></section>
  </main>;
}
