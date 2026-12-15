(() => {
  const messages = window.SHENEDAIVAN_GAME_MESSAGES || {};
  const grammarQuestions = window.SHENEDAIVAN_GRAMMAR_QUIZ || [];
  const locales = ["it", "en", "de", "es", "ru", "ar", "ja"];
  const languageNames = { it: "Italiano", en: "English", de: "Deutsch", es: "Español", ru: "Русский", ar: "العربية", ja: "日本語" };
  const query = (selector) => document.querySelector(selector);
  const queryAll = (selector) => [...document.querySelectorAll(selector)];
  const norm = (value) => String(value ?? "").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ");
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(`shq-${key}`)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(`shq-${key}`, JSON.stringify(value)); } catch { /* local progress is optional */ } };
  const queryLocale = new URLSearchParams(location.search).get("lang");
  const storedLocale = read("language", null);
  const browserLocale = (navigator.languages || [navigator.language]).map((value) => value.toLowerCase().split("-")[0]).find((value) => locales.includes(value));
  let locale = locales.includes(queryLocale) ? queryLocale : locales.includes(storedLocale) ? storedLocale : browserLocale || "en";
  let all = [];
  let words = [];
  let xp = read("xp", 0);
  let streak = read("streak", 1);
  let saved = read("saved", []);
  let seen = read("seen", 0);
  let deck = [];
  let index = 0;
  let score = 0;
  let correctCount = 0;
  let locked = false;
  let lesson = "basics";
  let mode = "choice";
  let currentCorrect = "";
  let lastLesson = "basics";
  let lastMode = "choice";
  let dataStatusKey = "loadingData";

  function t(key, values = {}) {
    let text = messages[locale]?.[key] ?? messages.en?.[key] ?? key;
    for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{${name}}`, String(value));
    return text;
  }

  function vocabularyKey() { return locale === "it" ? "it" : "en"; }
  function currentLanguageName() { return languageNames[locale] || languageNames.en; }
  function currentBestKey() { return lesson === "grammar" ? `grammar-${mode}` : mode; }

  function applyLanguage() {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.title = t("pageTitle");
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = t("pageDescription");
    const selector = query("#gameLanguage");
    if (selector) { selector.value = locale; selector.setAttribute("aria-label", t("language")); }
    query(".nav")?.setAttribute("aria-label", t("learn"));
    queryAll('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
    queryAll('[data-i18n-aria]').forEach((element) => element.setAttribute("aria-label", t(element.dataset.i18nAria)));
    query("#dataStatus").textContent = dataStatusKey === "dataOk"
      ? `${t("dataOk")} · ${formatNumber(words.length)} ${t("entriesFound")}`
      : t(dataStatusKey);
    const search = query("#wordSearch");
    if (search) {
      search.placeholder = t("wordSearch", { language: currentLanguageName() });
      search.setAttribute("aria-label", t("searchWords"));
    }
    refreshWords();
    refreshStats();
    renderSaved();
  }

  function setLocale(next) {
    if (!locales.includes(next)) return;
    locale = next;
    write("language", locale);
    applyLanguage();
  }

  function setDataStatus(key) {
    dataStatusKey = key;
    query("#dataStatus").textContent = key === "dataOk"
      ? `${t("dataOk")} · ${formatNumber(words.length)} ${t("entriesFound")}`
      : t(key);
  }

  function refreshWords() {
    const key = vocabularyKey();
    words = all.filter((entry) => entry.sh && entry[key] && entry[key].trim());
  }

  function installData(entries) {
    const unique = new Map();
    const compatibleEntries = entries.map((entry) => {
      if (!entry?.lemma || !Array.isArray(entry.senses)) return entry;
      const translations = (language) => entry.senses.map((sense) => sense.translations?.[language]?.text ?? "").filter(Boolean).join("; ");
      return {
        id: entry.legacyId ?? entry.id,
        sh: entry.lemma.text,
        it: translations("it"),
        en: translations("en"),
        falsevion: (entry.variants ?? []).map((variant) => variant.text).filter(Boolean).join(", "),
        pinji: entry.senses.map((sense) => sense.notes?.it?.text ?? "").filter(Boolean).join("\n"),
        grammarTypes: [...new Set(entry.senses.flatMap((sense) => sense.legacyCategoryCodes ?? []))],
        faukon: entry.senses.flatMap((sense) => sense.references.map((reference) => reference.legacyNumber).filter(Number.isInteger)),
      };
    });
    for (const entry of compatibleEntries.filter((item) => item?.sh && item?.id)) {
      const key = norm(entry.sh);
      if (key && !unique.has(key)) unique.set(key, entry);
    }
    all = [...unique.values()];
    refreshWords();
    refreshStats();
  }

  function persist() {
    write("xp", xp); write("streak", streak); write("saved", saved); write("seen", seen);
    refreshStats();
  }

  function formatNumber(value) { return new Intl.NumberFormat(locale).format(value); }
  function best(key) { return read(`best-${key}`, 0); }

  function refreshStats() {
    query("#xpTop").textContent = `${formatNumber(xp)} XP`;
    query("#streakTop").textContent = formatNumber(streak);
    query("#streakSide").textContent = `${formatNumber(streak)} ${t(streak === 1 ? "streakDay" : "streakDays")}`;
    query("#profileXp").textContent = `${formatNumber(xp)} ${t("experience")}`;
    query("#learnedCount").textContent = `${formatNumber(seen)} ${t(seen === 1 ? "wordSeen" : "wordsSeen")}`;
    query("#sideProgress").style.width = `${Math.min(100, seen / Math.max(1, words.length) * 1800)}%`;
    const personalBest = best(currentBestKey());
    query("#bestScore").textContent = formatNumber(personalBest);
    query("#bestScoreSide").textContent = formatNumber(personalBest);
  }

  function toast(message) {
    const element = query("#toast");
    element.textContent = message;
    element.classList.add("show");
    window.setTimeout(() => element.classList.remove("show"), 2200);
  }

  function navigate(name) {
    query("#appShell").style.display = "grid";
    query("#quizScreen").classList.remove("active");
    queryAll(".screen").forEach((screen) => screen.classList.remove("active"));
    query(`#${name}Page`).classList.add("active");
    queryAll(".nav button").forEach((button) => button.classList.toggle("active", button.dataset.page === name));
    if (name === "words") renderWords(query("#wordSearch").value);
    if (name === "saved") renderSaved();
    if (name === "profile") renderWeek();
    window.scrollTo(0, 0);
  }

  function randomItems(pool, count, exclude = new Set()) {
    const items = pool.filter((item) => !exclude.has(norm(item.sh || item.id)));
    for (let cursor = items.length - 1; cursor > 0; cursor--) {
      const target = Math.floor(Math.random() * (cursor + 1));
      [items[cursor], items[target]] = [items[target], items[cursor]];
    }
    return items.slice(0, count);
  }

  function lessonPool(type) {
    if (type === "nature") return words.filter((entry) => /nature|natura|tree|albero|flower|fiore|leaf|foglia|water|acqua|sun|sole|moon|luna|wind|vento|animal|animale|earth|terra|sea|mare|sky|cielo|wood|bosco|plant|pianta|grass|erba|bird|uccello/i.test(`${entry.it} ${entry.en}`));
    if (type === "people") return words.filter((entry) => entry.grammarTypes?.includes("pro") || /person|persona|friend|amico|mother|madre|father|padre|family|famiglia|woman|donna|man|uomo|child|bambino|love|amore/i.test(`${entry.it} ${entry.en}`));
    if (type === "verbs") return words.filter((entry) => entry.grammarTypes?.includes("ver"));
    return words.filter((entry) => entry.grammarTypes?.some((part) => ["pro", "con", "num"].includes(part)));
  }

  function start(type = "basics", requestedMode = mode) {
    if (type === "grammar") {
      if (!grammarQuestions.length) { toast(t("grammarReady")); return; }
      lesson = "grammar";
      mode = requestedMode;
      deck = randomItems(grammarQuestions, 5);
    } else {
      if (!words.length) { toast(t("lessonReady")); return; }
      lesson = type;
      mode = requestedMode;
      const filtered = lessonPool(type);
      deck = randomItems(filtered.length >= 5 ? filtered : words, Math.min(5, words.length));
    }
    lastLesson = lesson;
    lastMode = mode;
    index = 0; score = 0; correctCount = 0; locked = false;
    if (lesson !== "grammar") seen += deck.length;
    persist();
    query("#appShell").style.display = "none";
    query("#quizScreen").classList.add("active");
    renderQuestion();
    window.scrollTo(0, 0);
  }

  function lessonName(type) { return t(type === "grammar" ? "grammar" : type); }

  function renderQuestion() {
    locked = false;
    if (index >= deck.length) { finish(); return; }
    const item = deck[index];
    const isGrammar = lesson === "grammar";
    const percent = index / deck.length * 100;
    if (isGrammar) {
      const question = item.question[locale] || item.question.en;
      const options = item.options.map((option) => option[locale] || option.en);
      currentCorrect = options[item.correct];
      const shuffled = options.map((label, originalIndex) => ({ label, correct: originalIndex === item.correct })).sort(() => Math.random() - .5);
      const answers = mode === "write"
        ? `<form id="answerForm" class="write-answer"><input id="typedAnswer" autocomplete="off" type="text" placeholder="${escapeHtml(t("answer"))}" aria-label="${escapeHtml(t("answer"))}" required><button class="primary" type="submit">${escapeHtml(t("check"))}</button></form>`
        : `<div class="answers">${shuffled.map((option, order) => `<button class="answer" data-answer="${order}"><span class="letter">${String.fromCharCode(65 + order)}</span>${escapeHtml(option.label)}</button>`).join("")}</div>`;
      query("#quizScreen").innerHTML = `<div class="quiz-top"><button class="close-quiz" id="exitQuiz" aria-label="${escapeHtml(t("exit"))}">×</button><div class="progress"><i style="width:${percent}%"></i></div><div class="quiz-meta">${index + 1}/${deck.length} · ${formatNumber(score)} ${escapeHtml(t("points"))}</div></div><div class="question-card"><div class="question-label">${escapeHtml(t(mode === "write" ? "questionWrite" : "grammarQuestion", { language: currentLanguageName() }))}</div><h2>${escapeHtml(question)}</h2>${answers}<div class="feedback" id="feedback"></div><div class="quiz-footer"><span>✦ <b>${escapeHtml(t("oneWord"))}</b></span><span>${escapeHtml(lessonName(lesson))}</span></div></div>`;
      query("#exitQuiz").onclick = () => navigate("home");
      if (mode === "write") {
        query("#answerForm").onsubmit = (event) => { event.preventDefault(); choose(query("#answerForm button"), { correct: norm(query("#typedAnswer").value) === norm(currentCorrect) }, currentCorrect, item); };
        query("#typedAnswer").focus();
      } else {
        queryAll(".answer").forEach((button, order) => button.onclick = () => choose(button, shuffled[order], currentCorrect, item));
      }
      return;
    }

    const reverse = Math.random() > .43;
    const langKey = vocabularyKey();
    currentCorrect = reverse ? item.sh : item[langKey];
    const prompt = reverse ? `<span class="question-word">${escapeHtml(item[langKey])}</span>` : `<span class="question-word">${escapeHtml(item.sh)}</span>`;
    const questionText = t(reverse ? "askSh" : "askMeaning", { word: prompt });
    const answerLang = reverse ? "Shenedaivan" : currentLanguageName();
    let answerArea;
    if (mode === "write") {
      answerArea = `<form id="answerForm" class="write-answer"><input id="typedAnswer" autocomplete="off" type="text" placeholder="${escapeHtml(t("answer"))}" aria-label="${escapeHtml(t("answer"))}" required><button class="primary" type="submit">${escapeHtml(t("check"))}</button></form>`;
    } else {
      const candidates = words.filter((entry) => norm(reverse ? entry.sh : entry[langKey]) !== norm(currentCorrect) && entry.id !== item.id);
      const options = [{ label: currentCorrect, correct: true }, ...randomItems(candidates, 3).map((entry) => ({ label: reverse ? entry.sh : entry[langKey], correct: false }))].sort(() => Math.random() - .5);
      answerArea = `<div class="answers">${options.map((option, order) => `<button class="answer" data-answer="${order}"><span class="letter">${String.fromCharCode(65 + order)}</span>${escapeHtml(option.label)}</button>`).join("")}</div>`;
      currentCorrect = options.find((option) => option.correct).label;
      window.setTimeout(() => queryAll(".answer").forEach((button, order) => button.onclick = () => choose(button, options[order], currentCorrect)), 0);
    }
    query("#quizScreen").innerHTML = `<div class="quiz-top"><button class="close-quiz" id="exitQuiz" aria-label="${escapeHtml(t("exit"))}">×</button><div class="progress"><i style="width:${percent}%"></i></div><div class="quiz-meta">${index + 1}/${deck.length} · ${formatNumber(score)} ${escapeHtml(t("points"))}</div></div><div class="question-card"><div class="question-label">${escapeHtml(t(mode === "write" ? "questionWrite" : "questionChoice", { language: answerLang }))}</div><h2>${questionText}</h2>${answerArea}<div class="feedback" id="feedback"></div><div class="quiz-footer"><span>✦ <b>${escapeHtml(t("oneWord"))}</b></span><span>${escapeHtml(lessonName(lesson))}</span></div></div>`;
    query("#exitQuiz").onclick = () => navigate("home");
    if (mode === "write") {
      query("#answerForm").onsubmit = (event) => {
        event.preventDefault();
        const answer = query("#typedAnswer").value;
        const accepted = currentCorrect.split(/\s*(?:;|\/|,)\s*/).map(norm);
        choose(query("#answerForm button"), { correct: accepted.includes(norm(answer)) }, currentCorrect);
      };
      query("#typedAnswer").focus();
    }
  }

  function choose(button, option, correct, grammarItem) {
    if (locked) return;
    locked = true;
    const buttons = queryAll(".answer");
    buttons.forEach((element) => { element.disabled = true; });
    if (button.classList.contains("answer")) button.classList.add(option.correct ? "correct" : "wrong");
    if (!option.correct && buttons.length) {
      buttons.forEach((element) => { if (element.textContent.trim().slice(1).trim() === correct) element.classList.add("correct"); });
    }
    if (option.correct) { correctCount++; score += lesson === "grammar" ? (mode === "write" ? 30 : 15) : mode === "write" ? 20 : 10; }
    if (query("#typedAnswer")) query("#typedAnswer").disabled = true;
    if (query("#answerForm button")) query("#answerForm button").disabled = true;
    const explanation = grammarItem ? grammarItem.explanation[locale] || grammarItem.explanation.en : "";
    const feedback = query("#feedback");
    feedback.className = `feedback show ${option.correct ? "good" : "bad"}`;
    feedback.innerHTML = `<span>${option.correct ? escapeHtml(t("correct")) : `${escapeHtml(t("almost"))} ${escapeHtml(t("answerWas"))} <b>${escapeHtml(correct)}</b>.`}${explanation ? `<small class="feedback-note">${escapeHtml(explanation)}</small>` : ""}</span><button class="primary continue" id="continue">${index === deck.length - 1 ? escapeHtml(t("finish")) : escapeHtml(t("continue"))}</button>`;
    query("#continue").onclick = () => { index++; renderQuestion(); };
  }

  function finish() {
    const earned = score + (correctCount === deck.length ? 10 : 0);
    xp += earned;
    const key = currentBestKey();
    const previousBest = best(key);
    const record = earned > previousBest;
    if (record) write(`best-${key}`, earned);
    persist();
    const percent = Math.round(correctCount / Math.max(1, deck.length) * 100);
    query("#quizScreen").innerHTML = `<div class="result"><div class="trophy">${percent === 100 ? "🏆" : "🌟"}</div><div class="eyebrow">${escapeHtml(t("completed"))}</div><h2>${percent === 100 ? escapeHtml(t("perfect")) : escapeHtml(t("great"))}</h2><p>${escapeHtml(t("progressCopy"))}</p>${record ? `<p class="new-record">${escapeHtml(t("newRecord"))}</p>` : ""}<div class="result-stats"><div><b>${correctCount}/${deck.length}</b><small>${escapeHtml(t("rightAnswers"))}</small></div><div><b>+${formatNumber(earned)}</b><small>${escapeHtml(t("earned"))}</small></div><div><b>${formatNumber(Math.max(previousBest, earned))}</b><small>${escapeHtml(t("bestResult"))}</small></div></div><button class="primary" id="backHome">${escapeHtml(t("back"))}</button> <button class="mini-cta" id="again">${escapeHtml(t("again"))}</button></div>`;
    query("#backHome").onclick = () => navigate("home");
    query("#again").onclick = () => start(lastLesson, lastMode);
  }

  function renderWords(query = "") {
    const language = vocabularyKey();
    const normalized = norm(query);
    const rows = words.filter((entry) => !normalized || norm(entry.sh).includes(normalized) || norm(entry[language]).includes(normalized)).slice(0, 80);
    query("#wordList").innerHTML = rows.length ? rows.map((entry) => `<div class="word-row"><strong>${escapeHtml(entry.sh)}</strong><span>${escapeHtml(entry[language])}</span><button class="save-word ${saved.includes(entry.id) ? "saved" : ""}" data-save="${escapeHtml(entry.id)}" aria-label="${escapeHtml(t(saved.includes(entry.id) ? "removeSavedWord" : "saveWord"))}">${saved.includes(entry.id) ? "★" : "☆"}</button></div>`).join("") : `<div class="empty">${escapeHtml(words.length ? t("noWords") : t("loadingWords"))}</div>`;
    queryAll('[data-save]').forEach((button) => button.onclick = () => {
      const id = button.dataset.save;
      saved = saved.includes(id) ? saved.filter((value) => value !== id) : [...saved, id];
      persist(); renderWords(query("#wordSearch").value);
      if (saved.includes(id)) toast(t("addedSaved"));
    });
  }

  function renderSaved() {
    if (!query("#savedList")) return;
    const language = vocabularyKey();
    const entries = saved.map((id) => all.find((entry) => entry.id === id)).filter((entry) => entry && entry[language]);
    query("#savedList").innerHTML = entries.length ? entries.map((entry) => `<div class="word-row"><strong>${escapeHtml(entry.sh)}</strong><span>${escapeHtml(entry[language])}</span><button class="mini-cta" data-remove="${escapeHtml(entry.id)}">${escapeHtml(t("remove"))}</button></div>`).join("") : `<div class="empty">${escapeHtml(t("emptySaved"))}</div>`;
    queryAll('[data-remove]').forEach((button) => button.onclick = () => { saved = saved.filter((id) => id !== button.dataset.remove); persist(); renderSaved(); });
  }

  function renderWeek() {
    const weekdays = locale === "it" ? ["L", "M", "M", "G", "V", "S", "D"] : locale === "ja" ? ["月", "火", "水", "木", "金", "土", "日"] : ["M", "T", "W", "T", "F", "S", "S"];
    query("#profileWeek").innerHTML = weekdays.map((day, index) => `<div class="day ${index === 0 ? "today" : ""}"><span>${day}</span><i>${index === 0 ? "✓" : "·"}</i></div>`).join("");
  }

  async function loadPublishedData() {
    const liveBase = new URL("../data/", window.location.href).href.replace(/\/$/, "");
    try {
      const response = await fetch(`${liveBase}/manifest.json`, { cache: "no-store" });
      if (!response.ok) throw new Error("manifest");
      const manifest = await response.json();
      const files = manifest.vocabulary;
      if (!Array.isArray(files) || !files.length) throw new Error("manifest");
      const lists = await Promise.all(files.map(async (file) => {
        const part = await fetch(`${liveBase}/vocabulary/${encodeURIComponent(file)}`, { cache: "no-store" });
        if (!part.ok) throw new Error("vocabulary");
        return part.json();
      }));
      installData(lists.flat());
      setDataStatus("dataOk");
    } catch (error) {
      const fallback = window.SHENEDAIVAN_VOCABULARY || [];
      if (fallback.length) {
        installData(fallback);
        setDataStatus("dataFallback");
        console.warn("Could not load live vocabulary; using the included copy.", error);
      } else {
        setDataStatus("dataError");
        console.error("Could not load Shenedaivan vocabulary.", error);
      }
    }
  }

  queryAll(".nav button").forEach((button) => button.onclick = () => navigate(button.dataset.page));
  query("#gameLanguage").onchange = (event) => setLocale(event.target.value);
  query("#startLesson").onclick = () => start("basics", mode);
  queryAll(".unit").forEach((element) => element.onclick = () => start(element.dataset.lesson, mode));
  queryAll(".mode-button").forEach((button) => button.onclick = () => {
    mode = button.dataset.mode;
    queryAll(".mode-button").forEach((candidate) => candidate.classList.toggle("active", candidate === button));
    refreshStats();
  });
  query("#practiceAgain").onclick = () => start("basics", mode);
  query("#allUnits").onclick = () => toast(t("allUnits"));
  query("#wordSearch").oninput = (event) => renderWords(event.target.value);
  query("#resetProgress").onclick = () => {
    if (!confirm(t("resetConfirm"))) return;
    xp = 0; streak = 1; seen = 0; saved = [];
    ["choice", "write", "grammar-choice", "grammar-write"].forEach((key) => { try { localStorage.removeItem(`shq-best-${key}`); } catch { /* optional */ } });
    persist(); toast(t("resetDone"));
  };
  applyLanguage();
  loadPublishedData();
})();
