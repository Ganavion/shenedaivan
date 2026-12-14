export const locales = ["it", "en", "de", "es", "ru", "ar", "ja"] as const;
export type Locale = (typeof locales)[number];

const english = {
  home: "Home",
  vocabulary: "Vocabulary",
  phrases: "Phrases",
  grammar: "Grammar",
  play: "Play",
  tagline: "A language to explore",
  footer: "A new language, carefully preserved and shared.",
  discoverLanguage: "Discover the language",
  planet: "The language of planet Thauran",
  heroTitle: "A new way\nto say the world.",
  heroLead: "Enter Shenedaivan: explore its words, discover its rules, and hear the voice of a language made to be flexible and precise.",
  searchPlaceholder: "Search a word or meaning…",
  search: "Search",
  searchHint: "Search in {language} and Shenedaivan.",
  featured: "A word to discover",
  seasonalWord: "In season",
  randomWordSource: "Random from the vocabulary",
  drawRandomWord: "Draw another random word",
  loadingRandomWord: "Choosing a word…",
  randomWordError: "Unable to draw a word. Please try again.",
  choosingSeasonalWord: "Choosing a seasonal word…",
  openEntry: "Open entry",
  startHere: "Start here",
  manyPaths: "One language, many paths.",
  exploreCopy: "Browse the lexicon or get to know the grammar at your own pace.",
  wordCount: "{count} entries · search {language}–Shenedaivan",
  grammarCount: "{count} chapters to explore",
  phraseCount: "{count} expressions · IT / EN",
  quote: "A language that can be precise, without asking you to be.",
  quoteCaption: "A principle of Shenedaivan",
  exploreWords: "Explore words",
  phraseTalk: "Expressions and conversation",
  phrasesTitle: "Shenedaivan phrases.",
  phraseDescription: "{count} phrases with translations and examples, to help you move from words to everyday use.",
  phraseSearch: "Search a phrase or translation…",
  searchingPhrases: "Searching phrases…",
  phrasesAvailable: "phrases available",
  searchPhrase: "Search for a phrase",
  searchPhraseCopy: "Enter a phrase or translation to explore the phrasebook.",
  noPhrase: "No phrases found",
  noPhraseCopy: "Try a different spelling or translation.",
  more: "Show more phrases",
  searchErrorPhrases: "Unable to load the phrase index.",
  searchErrorPhrasePart: "Unable to load a part of the phrasebook.",
  grammarEyebrow: "Rules, ideas and stories",
  grammarTitle: "The language takes shape.",
  grammarDescription: "A path through the structures of Shenedaivan and the stories that give it a world.",
  grammarRules: "Language rules",
  grammarTopics: "Topics and explorations",
  stories: "Stories",
  grammarRulesDescription: "From the basics to verb forms: chapters that explain how Shenedaivan works.",
  grammarTopicsDescription: "Themed lists and explorations of the language’s vocabulary and imagination.",
  storiesDescription: "Stories and texts that give Shenedaivan a voice.",
  chapters: "chapters",
  readChapter: "Read chapter",
  backGrammar: "Back to grammar and texts",
  story: "Story",
  exploration: "Exploration",
  searchWords: "Explore the words",
  vocabularyTitle: "The vocabulary.",
  vocabularyDescription: "Start with a language you know and find the Shenedaivan equivalent. Search in {language} or Shenedaivan.",
  fromLanguage: "Search in {language} and Shenedaivan",
  dictionarySearch: "Search the vocabulary",
  categoryFilter: "Filter by grammatical category",
  allCategories: "All categories",
  typeAdjective: "Adjective",
  typeAdverb: "Adverb",
  typeConjunction: "Conjunction",
  typeProper: "Proper noun",
  typePreposition: "Preposition",
  typePronoun: "Pronoun",
  typeNoun: "Noun",
  typeArticle: "Article",
  typeVerb: "Verb",
  browseLetters: "Or browse Shenedaivan entries by first letter",
  all: "All",
  searching: "Searching the vocabulary…",
  entryFound: "entry found",
  entriesFound: "entries found",
  entry: "entry",
  entries: "entries",
  startSearch: "Where shall we start?",
  startSearchCopy: "Search for a word or choose a first letter to explore the vocabulary.",
  noEntry: "No entries found",
  noEntryCopy: "Try another spelling or remove a filter.",
  loadMore: "Show more entries",
  loading: "Loading…",
  clearSearch: "Clear search",
  shVariant: "Variant:",
  examplesNotes: "Examples and notes",
  references: "Faukon references:",
  searchErrorManifest: "Unable to load the vocabulary index.",
  searchErrorChunk: "Unable to load part of the vocabulary.",
  it: "Italian",
  en: "English",
  de: "German",
  es: "Spanish",
  ru: "Russian",
  ar: "Arabic",
  ja: "Japanese",
  languageLabel: "Site language",
} as const;

export type MessageKey = keyof typeof english;
type Messages = Record<MessageKey, string>;

const translations: Record<Locale, Partial<Messages>> = {
  en: english,
  it: {
    ...english,
    home: "Home", vocabulary: "Vocabolario", phrases: "Frasi", grammar: "Grammatica", play: "Gioca",
    tagline: "Una lingua da esplorare", footer: "Una lingua nuova, custodita e raccontata con cura.", discoverLanguage: "Scopri la lingua",
    planet: "La lingua del pianeta Thauran", heroTitle: "Un nuovo modo\ndi dire il mondo.",
    heroLead: "Entra nello Shenedaivan: esplora le parole, scopri le regole e ascolta la voce di una lingua nata per essere flessibile e precisa.",
    searchPlaceholder: "Scrivi una parola o traduzione…", search: "Cerca", searchHint: "Cerca in {language} e Shenedaivan.",
    featured: "Una parola in evidenza", openEntry: "Apri la voce", startHere: "Comincia da qui", manyPaths: "Una lingua, molte strade.",
    exploreCopy: "Consulta il lessico o avvicinati alla grammatica seguendo il tuo ritmo.",
    wordCount: "{count} voci · ricerca {language}–Shenedaivan", grammarCount: "{count} capitoli per orientarsi",
    phraseCount: "{count} espressioni · IT / EN", quote: "Una lingua capace di essere precisa, senza obbligarti ad esserlo.", quoteCaption: "Un principio dello Shenedaivan",
    exploreWords: "Esplora le parole", phraseTalk: "Espressioni e conversazione", phrasesTitle: "Le frasi dello Shenedaivan.",
    phraseDescription: "{count} frasi con traduzioni ed esempi, raccolte per aiutarti a passare dalle parole all’uso.",
    phraseSearch: "Cerca una frase o una traduzione…", searchingPhrases: "Cerco nelle frasi…", phrasesAvailable: "frasi disponibili",
    searchPhrase: "Cerca una frase", searchPhraseCopy: "Scrivi una frase o una traduzione per esplorare il frasario.", noPhrase: "Nessuna frase trovata", noPhraseCopy: "Prova una forma diversa o una traduzione.", more: "Mostra altre frasi",
    searchErrorPhrases: "Non riesco a caricare l’indice delle frasi.", searchErrorPhrasePart: "Non riesco a caricare una parte del frasario.",
    grammarEyebrow: "Regole, idee e storie", grammarTitle: "La lingua prende forma.", grammarDescription: "Un percorso tra le strutture dello Shenedaivan e i contenuti che ne raccontano il mondo.",
    grammarRules: "Le regole della lingua", grammarTopics: "Temi e approfondimenti", stories: "Racconti",
    grammarRulesDescription: "Dalle basi alle forme verbali: i capitoli per capire come funziona lo Shenedaivan.",
    grammarTopicsDescription: "Liste tematiche e piccole esplorazioni del lessico e dell’immaginario della lingua.", storiesDescription: "Storie e testi che danno voce allo Shenedaivan.", chapters: "capitoli", readChapter: "Leggi il capitolo", backGrammar: "Torna a grammatica e testi", story: "Racconto", exploration: "Approfondimento",
    searchWords: "Esplora le parole", vocabularyTitle: "Il vocabolario.", vocabularyDescription: "Parti da una lingua che conosci e trova la parola corrispondente in Shenedaivan. Cerca in {language} o Shenedaivan.",
    fromLanguage: "Ricerca in {language} e Shenedaivan", dictionarySearch: "Cerca nel vocabolario", categoryFilter: "Filtra per categoria grammaticale", allCategories: "Tutte le categorie",
    typeAdjective: "Aggettivo", typeAdverb: "Avverbio", typeConjunction: "Congiunzione", typeProper: "Nome proprio", typePreposition: "Preposizione", typePronoun: "Pronome", typeNoun: "Sostantivo", typeArticle: "Articolo", typeVerb: "Verbo",
    browseLetters: "Oppure sfoglia le voci Shenedaivan per iniziale", all: "Tutte", searching: "Cerco nel vocabolario…", entryFound: "voce trovata", entriesFound: "voci trovate", startSearch: "Da dove iniziamo?", startSearchCopy: "Scrivi una parola o scegli un’iniziale per esplorare il vocabolario.", noEntry: "Nessuna voce trovata", noEntryCopy: "Prova una forma diversa o rimuovi un filtro.", loadMore: "Mostra altre voci", loading: "Caricamento…", clearSearch: "Cancella la ricerca", shVariant: "Variante:", examplesNotes: "Esempi e note", references: "Riferimenti Faukon:", searchErrorManifest: "Non riesco a caricare l’indice del vocabolario.", searchErrorChunk: "Non riesco a caricare una parte del vocabolario.",
    it: "Italiano", en: "Inglese", de: "Tedesco", es: "Spagnolo", ru: "Russo", ar: "Arabo", ja: "Giapponese", languageLabel: "Lingua del sito",
  },
  de: {
    ...english, home: "Startseite", vocabulary: "Wörterbuch", phrases: "Redewendungen", grammar: "Grammatik", play: "Spielen", tagline: "Eine Sprache zum Entdecken", footer: "Eine neue Sprache, sorgfältig bewahrt und erzählt.", discoverLanguage: "Die Sprache entdecken", planet: "Die Sprache des Planeten Thauran", heroTitle: "Eine neue Art,\ndie Welt zu sagen.", heroLead: "Entdecke Shenedaivan: seine Wörter, Regeln und die Stimme einer flexiblen, präzisen Sprache.", searchPlaceholder: "Wort oder Bedeutung suchen…", search: "Suchen", searchHint: "Suche auf {language} und Shenedaivan.", featured: "Ein Wort zum Entdecken", openEntry: "Eintrag öffnen", startHere: "Hier beginnen", manyPaths: "Eine Sprache, viele Wege.", exploreCopy: "Durchsuche den Wortschatz oder lerne die Grammatik in deinem Tempo kennen.", wordCount: "{count} Einträge · Suche {language}–Shenedaivan", grammarCount: "{count} Kapitel zum Entdecken", phraseCount: "{count} Ausdrücke · IT / EN", quote: "Eine Sprache, die präzise sein kann, ohne es von dir zu verlangen.", quoteCaption: "Ein Grundsatz von Shenedaivan", exploreWords: "Wörter entdecken", phraseTalk: "Ausdrücke und Gespräche", phrasesTitle: "Shenedaivan-Redewendungen.", phraseDescription: "{count} Redewendungen mit Übersetzungen und Beispielen.", phraseSearch: "Redewendung oder Übersetzung suchen…", searchingPhrases: "Redewendungen werden gesucht…", phrasesAvailable: "Redewendungen verfügbar", searchPhrase: "Redewendung suchen", searchPhraseCopy: "Gib eine Redewendung oder Übersetzung ein.", noPhrase: "Keine Redewendungen gefunden", noPhraseCopy: "Versuche eine andere Schreibweise oder Übersetzung.", more: "Mehr Redewendungen anzeigen", searchErrorPhrases: "Der Index der Redewendungen konnte nicht geladen werden.", searchErrorPhrasePart: "Ein Teil der Sammlung konnte nicht geladen werden.", grammarEyebrow: "Regeln, Ideen und Geschichten", grammarTitle: "Die Sprache nimmt Gestalt an.", grammarDescription: "Entdecke die Strukturen von Shenedaivan und die Geschichten seiner Welt.", grammarRules: "Sprachregeln", grammarTopics: "Themen und Vertiefungen", stories: "Geschichten", grammarRulesDescription: "Von den Grundlagen bis zu den Verbformen.", grammarTopicsDescription: "Themenlisten und Einblicke in Wortschatz und Vorstellungswelt.", storiesDescription: "Geschichten und Texte, die Shenedaivan eine Stimme geben.", chapters: "Kapitel", readChapter: "Kapitel lesen", backGrammar: "Zurück zu Grammatik und Texten", story: "Geschichte", exploration: "Vertiefung", searchWords: "Wörter entdecken", vocabularyTitle: "Das Wörterbuch.", vocabularyDescription: "Finde das Shenedaivan-Wort ausgehend von {language} oder Shenedaivan.", fromLanguage: "Suche auf {language} und Shenedaivan", dictionarySearch: "Wörterbuch durchsuchen", categoryFilter: "Nach Wortart filtern", allCategories: "Alle Kategorien", typeAdjective: "Adjektiv", typeAdverb: "Adverb", typeConjunction: "Konjunktion", typeProper: "Eigenname", typePreposition: "Präposition", typePronoun: "Pronomen", typeNoun: "Substantiv", typeArticle: "Artikel", typeVerb: "Verb", browseLetters: "Oder Shenedaivan-Einträge nach Anfangsbuchstaben durchsuchen", all: "Alle", searching: "Wörterbuch wird durchsucht…", entryFound: "Eintrag gefunden", entriesFound: "Einträge gefunden", startSearch: "Womit beginnen wir?", startSearchCopy: "Suche ein Wort oder wähle einen Anfangsbuchstaben.", noEntry: "Keine Einträge gefunden", noEntryCopy: "Versuche eine andere Schreibweise oder entferne einen Filter.", loadMore: "Mehr Einträge anzeigen", loading: "Wird geladen…", clearSearch: "Suche löschen", shVariant: "Variante:", examplesNotes: "Beispiele und Hinweise", references: "Faukon-Verweise:", searchErrorManifest: "Der Wörterbuchindex konnte nicht geladen werden.", searchErrorChunk: "Ein Teil des Wörterbuchs konnte nicht geladen werden.", it: "Italienisch", en: "Englisch", de: "Deutsch", es: "Spanisch", ru: "Russisch", ar: "Arabisch", ja: "Japanisch", languageLabel: "Seitensprache",
  },
  es: {
    ...english, home: "Inicio", vocabulary: "Vocabulario", phrases: "Frases", grammar: "Gramática", play: "Jugar", tagline: "Una lengua por explorar", footer: "Una lengua nueva, conservada y contada con cuidado.", discoverLanguage: "Descubre la lengua", planet: "La lengua del planeta Thauran", heroTitle: "Una nueva forma\nde decir el mundo.", heroLead: "Entra en Shenedaivan: explora sus palabras, descubre sus reglas y escucha la voz de una lengua flexible y precisa.", searchPlaceholder: "Busca una palabra o significado…", search: "Buscar", searchHint: "Busca en {language} y Shenedaivan.", featured: "Una palabra por descubrir", openEntry: "Abrir entrada", startHere: "Empieza aquí", manyPaths: "Una lengua, muchos caminos.", exploreCopy: "Consulta el léxico o descubre la gramática a tu ritmo.", wordCount: "{count} entradas · búsqueda {language}–Shenedaivan", grammarCount: "{count} capítulos para explorar", phraseCount: "{count} expresiones · IT / EN", quote: "Una lengua capaz de ser precisa sin obligarte a serlo.", quoteCaption: "Un principio de Shenedaivan", exploreWords: "Explora las palabras", phraseTalk: "Expresiones y conversación", phrasesTitle: "Frases de Shenedaivan.", phraseDescription: "{count} frases con traducciones y ejemplos.", phraseSearch: "Busca una frase o traducción…", searchingPhrases: "Buscando frases…", phrasesAvailable: "frases disponibles", searchPhrase: "Busca una frase", searchPhraseCopy: "Escribe una frase o traducción para explorar la colección.", noPhrase: "No se encontraron frases", noPhraseCopy: "Prueba otra forma o traducción.", more: "Mostrar más frases", searchErrorPhrases: "No se pudo cargar el índice de frases.", searchErrorPhrasePart: "No se pudo cargar una parte del repertorio.", grammarEyebrow: "Reglas, ideas e historias", grammarTitle: "La lengua toma forma.", grammarDescription: "Un recorrido por las estructuras de Shenedaivan y las historias de su mundo.", grammarRules: "Reglas de la lengua", grammarTopics: "Temas y lecturas", stories: "Relatos", grammarRulesDescription: "Desde los fundamentos hasta los verbos.", grammarTopicsDescription: "Listas temáticas y exploraciones del léxico y el imaginario.", storiesDescription: "Historias y textos que dan voz a Shenedaivan.", chapters: "capítulos", readChapter: "Leer capítulo", backGrammar: "Volver a gramática y textos", story: "Relato", exploration: "Ampliación", searchWords: "Explora las palabras", vocabularyTitle: "El vocabulario.", vocabularyDescription: "Encuentra la palabra Shenedaivan desde {language} o Shenedaivan.", fromLanguage: "Busca en {language} y Shenedaivan", dictionarySearch: "Buscar en el vocabulario", categoryFilter: "Filtrar por categoría gramatical", allCategories: "Todas las categorías", typeAdjective: "Adjetivo", typeAdverb: "Adverbio", typeConjunction: "Conjunción", typeProper: "Nombre propio", typePreposition: "Preposición", typePronoun: "Pronombre", typeNoun: "Sustantivo", typeArticle: "Artículo", typeVerb: "Verbo", browseLetters: "O explora Shenedaivan por su letra inicial", all: "Todas", searching: "Buscando en el vocabulario…", entryFound: "entrada encontrada", entriesFound: "entradas encontradas", startSearch: "¿Por dónde empezamos?", startSearchCopy: "Escribe una palabra o elige una inicial.", noEntry: "No se encontraron entradas", noEntryCopy: "Prueba otra forma o quita un filtro.", loadMore: "Mostrar más entradas", loading: "Cargando…", clearSearch: "Borrar búsqueda", shVariant: "Variante:", examplesNotes: "Ejemplos y notas", references: "Referencias Faukon:", searchErrorManifest: "No se pudo cargar el índice del vocabulario.", searchErrorChunk: "No se pudo cargar una parte del vocabulario.", it: "Italiano", en: "Inglés", de: "Alemán", es: "Español", ru: "Ruso", ar: "Árabe", ja: "Japonés", languageLabel: "Idioma del sitio",
  },
  ru: {
    ...english, home: "Главная", vocabulary: "Словарь", phrases: "Фразы", grammar: "Грамматика", play: "Играть", tagline: "Язык для открытий", footer: "Новый язык, бережно сохранённый и рассказанный.", discoverLanguage: "О языке", planet: "Язык планеты Тауран", heroTitle: "Новый способ\nрассказать о мире.", heroLead: "Откройте Shenedaivan: исследуйте слова, правила и голос гибкого и точного языка.", searchPlaceholder: "Введите слово или значение…", search: "Найти", searchHint: "Поиск на {language} и Shenedaivan.", featured: "Слово для знакомства", openEntry: "Открыть статью", startHere: "Начните здесь", manyPaths: "Один язык — много путей.", exploreCopy: "Изучайте словарь и грамматику в удобном темпе.", wordCount: "{count} слов · поиск {language}–Shenedaivan", grammarCount: "{count} глав", phraseCount: "{count} выражений · IT / EN", quote: "Язык может быть точным, не требуя этого от вас.", quoteCaption: "Принцип Shenedaivan", exploreWords: "Исследуйте слова", phraseTalk: "Выражения и общение", phrasesTitle: "Фразы Shenedaivan.", phraseDescription: "{count} фраз с переводами и примерами.", phraseSearch: "Найти фразу или перевод…", searchingPhrases: "Ищем фразы…", phrasesAvailable: "фраз доступно", searchPhrase: "Найти фразу", searchPhraseCopy: "Введите фразу или перевод.", noPhrase: "Фразы не найдены", noPhraseCopy: "Попробуйте другой вариант или перевод.", more: "Показать ещё фразы", searchErrorPhrases: "Не удалось загрузить список фраз.", searchErrorPhrasePart: "Не удалось загрузить часть сборника.", grammarEyebrow: "Правила, идеи и истории", grammarTitle: "Язык обретает форму.", grammarDescription: "Структура Shenedaivan и истории его мира.", grammarRules: "Правила языка", grammarTopics: "Темы и материалы", stories: "Рассказы", grammarRulesDescription: "От основ до форм глагола.", grammarTopicsDescription: "Тематические списки и исследование словаря и образов.", storiesDescription: "Истории и тексты, раскрывающие Shenedaivan.", chapters: "глав", readChapter: "Читать главу", backGrammar: "Назад к грамматике и текстам", story: "Рассказ", exploration: "Материал", searchWords: "Исследуйте слова", vocabularyTitle: "Словарь.", vocabularyDescription: "Найдите слово Shenedaivan через {language} или Shenedaivan.", fromLanguage: "Поиск на {language} и Shenedaivan", dictionarySearch: "Поиск в словаре", categoryFilter: "Фильтр по части речи", allCategories: "Все категории", typeAdjective: "Прилагательное", typeAdverb: "Наречие", typeConjunction: "Союз", typeProper: "Имя собственное", typePreposition: "Предлог", typePronoun: "Местоимение", typeNoun: "Существительное", typeArticle: "Артикль", typeVerb: "Глагол", browseLetters: "Или просматривайте слова Shenedaivan по первой букве", all: "Все", searching: "Ищем в словаре…", entryFound: "слово найдено", entriesFound: "слов найдено", startSearch: "С чего начнём?", startSearchCopy: "Введите слово или выберите первую букву.", noEntry: "Ничего не найдено", noEntryCopy: "Попробуйте другой вариант или снимите фильтр.", loadMore: "Показать ещё слова", loading: "Загрузка…", clearSearch: "Очистить поиск", shVariant: "Вариант:", examplesNotes: "Примеры и заметки", references: "Ссылки Faukon:", searchErrorManifest: "Не удалось загрузить индекс словаря.", searchErrorChunk: "Не удалось загрузить часть словаря.", it: "Итальянский", en: "Английский", de: "Немецкий", es: "Испанский", ru: "Русский", ar: "Арабский", ja: "Японский", languageLabel: "Язык сайта",
  },
  ar: {
    ...english, home: "الرئيسية", vocabulary: "المفردات", phrases: "العبارات", grammar: "القواعد", play: "العب", tagline: "لغة تستحق الاكتشاف", footer: "لغة جديدة نحفظها ونرويها بعناية.", discoverLanguage: "اكتشف اللغة", planet: "لغة كوكب ثوران", heroTitle: "طريقة جديدة\nلوصف العالم.", heroLead: "اكتشف Shenedaivan: استكشف كلماتها وقواعدها وصوت لغة مرنة ودقيقة.", searchPlaceholder: "ابحث عن كلمة أو معنى…", search: "بحث", searchHint: "ابحث بالـ{language} وShenedaivan.", featured: "كلمة للتعرّف عليها", openEntry: "افتح المدخل", startHere: "ابدأ من هنا", manyPaths: "لغة واحدة، طرق كثيرة.", exploreCopy: "تصفّح المفردات أو تعرّف إلى القواعد وفق وتيرتك.", wordCount: "{count} مدخل · بحث {language}–Shenedaivan", grammarCount: "{count} فصول للاستكشاف", phraseCount: "{count} تعبير · IT / EN", quote: "لغة يمكنها أن تكون دقيقة من دون أن تطلب منك ذلك.", quoteCaption: "مبدأ من Shenedaivan", exploreWords: "استكشف الكلمات", phraseTalk: "تعبيرات ومحادثة", phrasesTitle: "عبارات Shenedaivan.", phraseDescription: "{count} عبارة مع الترجمات والأمثلة.", phraseSearch: "ابحث عن عبارة أو ترجمة…", searchingPhrases: "جارٍ البحث عن العبارات…", phrasesAvailable: "عبارة متاحة", searchPhrase: "ابحث عن عبارة", searchPhraseCopy: "اكتب عبارة أو ترجمة لاستكشاف المجموعة.", noPhrase: "لم يتم العثور على عبارات", noPhraseCopy: "جرّب صيغة أو ترجمة أخرى.", more: "عرض عبارات أخرى", searchErrorPhrases: "تعذّر تحميل فهرس العبارات.", searchErrorPhrasePart: "تعذّر تحميل جزء من المجموعة.", grammarEyebrow: "قواعد وأفكار وحكايات", grammarTitle: "تتخذ اللغة شكلها.", grammarDescription: "استكشف بنية Shenedaivan والحكايات التي تمنحها عالماً.", grammarRules: "قواعد اللغة", grammarTopics: "موضوعات وتوسّع", stories: "حكايات", grammarRulesDescription: "من الأساسيات إلى صيغ الأفعال.", grammarTopicsDescription: "قوائم موضوعية واستكشاف للمفردات والخيال.", storiesDescription: "حكايات ونصوص تمنح Shenedaivan صوتاً.", chapters: "فصول", readChapter: "اقرأ الفصل", backGrammar: "العودة إلى القواعد والنصوص", story: "حكاية", exploration: "توسّع", searchWords: "استكشف الكلمات", vocabularyTitle: "المفردات.", vocabularyDescription: "اعثر على كلمة Shenedaivan باستخدام {language} أو Shenedaivan.", fromLanguage: "البحث بالـ{language} وShenedaivan", dictionarySearch: "ابحث في المفردات", categoryFilter: "التصفية حسب الفئة النحوية", allCategories: "كل الفئات", typeAdjective: "صفة", typeAdverb: "ظرف", typeConjunction: "حرف عطف", typeProper: "اسم علم", typePreposition: "حرف جر", typePronoun: "ضمير", typeNoun: "اسم", typeArticle: "أداة تعريف", typeVerb: "فعل", browseLetters: "أو تصفّح كلمات Shenedaivan حسب الحرف الأول", all: "الكل", searching: "جارٍ البحث في المفردات…", entryFound: "مدخل موجود", entriesFound: "مداخل موجودة", startSearch: "من أين نبدأ؟", startSearchCopy: "اكتب كلمة أو اختر الحرف الأول.", noEntry: "لم يتم العثور على مدخل", noEntryCopy: "جرّب صيغة أخرى أو أزل أحد عوامل التصفية.", loadMore: "عرض مداخل أخرى", loading: "جارٍ التحميل…", clearSearch: "مسح البحث", shVariant: "صيغة بديلة:", examplesNotes: "أمثلة وملاحظات", references: "مراجع Faukon:", searchErrorManifest: "تعذّر تحميل فهرس المفردات.", searchErrorChunk: "تعذّر تحميل جزء من المفردات.", it: "الإيطالية", en: "الإنجليزية", de: "الألمانية", es: "الإسبانية", ru: "الروسية", ar: "العربية", ja: "اليابانية", languageLabel: "لغة الموقع",
  },
  ja: {
    ...english, home: "ホーム", vocabulary: "語彙", phrases: "フレーズ", grammar: "文法", play: "遊ぶ", tagline: "探求する言語", footer: "大切に受け継がれ、語られる新しい言語。", discoverLanguage: "言語を知る", planet: "惑星タウランの言語", heroTitle: "世界を語る、\n新しい方法。", heroLead: "Shenedaivanへようこそ。柔軟で正確な言語の単語や規則、その響きを探求しましょう。", searchPlaceholder: "単語や意味を検索…", search: "検索", searchHint: "{language}とShenedaivanで検索します。", featured: "今日のことば", openEntry: "項目を開く", startHere: "ここから始める", manyPaths: "ひとつの言語、たくさんの道。", exploreCopy: "自分のペースで語彙や文法を調べましょう。", wordCount: "{count}項目 · {language}–Shenedaivan検索", grammarCount: "探索できる章：{count}", phraseCount: "表現：{count} · IT / EN", quote: "正確さを強いずに、正確でいられる言語。", quoteCaption: "Shenedaivanの理念", exploreWords: "ことばを探す", phraseTalk: "表現と会話", phrasesTitle: "Shenedaivanのフレーズ。", phraseDescription: "翻訳と例文付きのフレーズ：{count}件。", phraseSearch: "フレーズや訳を検索…", searchingPhrases: "フレーズを検索中…", phrasesAvailable: "件のフレーズ", searchPhrase: "フレーズを検索", searchPhraseCopy: "フレーズか訳を入力してください。", noPhrase: "フレーズが見つかりません", noPhraseCopy: "別の表現や訳を試してください。", more: "さらに表示", searchErrorPhrases: "フレーズ一覧を読み込めません。", searchErrorPhrasePart: "フレーズの一部を読み込めません。", grammarEyebrow: "規則、アイデア、物語", grammarTitle: "言語が形になる。", grammarDescription: "Shenedaivanの仕組みと、その世界を伝える物語をたどります。", grammarRules: "言語の規則", grammarTopics: "テーマと解説", stories: "物語", grammarRulesDescription: "基本から動詞の形まで。", grammarTopicsDescription: "語彙や想像の世界をテーマ別に探ります。", storiesDescription: "Shenedaivanに声を与える物語と文章。", chapters: "章", readChapter: "章を読む", backGrammar: "文法と文章に戻る", story: "物語", exploration: "解説", searchWords: "ことばを探す", vocabularyTitle: "語彙。", vocabularyDescription: "{language}またはShenedaivanから対応する語を探します。", fromLanguage: "{language}とShenedaivanで検索", dictionarySearch: "語彙を検索", categoryFilter: "文法カテゴリーで絞る", allCategories: "すべてのカテゴリー", typeAdjective: "形容詞", typeAdverb: "副詞", typeConjunction: "接続詞", typeProper: "固有名詞", typePreposition: "前置詞", typePronoun: "代名詞", typeNoun: "名詞", typeArticle: "冠詞", typeVerb: "動詞", browseLetters: "またはShenedaivanの頭文字から探す", all: "すべて", searching: "語彙を検索中…", entryFound: "件見つかりました", entriesFound: "件見つかりました", startSearch: "どこから始めますか？", startSearchCopy: "単語を入力するか、頭文字を選んでください。", noEntry: "見つかりませんでした", noEntryCopy: "別の表記を試すか、絞り込みを解除してください。", loadMore: "さらに表示", loading: "読み込み中…", clearSearch: "検索を消去", shVariant: "別形：", examplesNotes: "例とメモ", references: "Faukon参照：", searchErrorManifest: "語彙一覧を読み込めません。", searchErrorChunk: "語彙の一部を読み込めません。", it: "イタリア語", en: "英語", de: "ドイツ語", es: "スペイン語", ru: "ロシア語", ar: "アラビア語", ja: "日本語", languageLabel: "サイトの言語",
  },
};

type FeaturedMessageKey = "seasonalWord" | "randomWordSource" | "drawRandomWord" | "loadingRandomWord" | "randomWordError" | "choosingSeasonalWord";
const featuredTranslations: Partial<Record<Locale, Partial<Record<FeaturedMessageKey, string>>>> = {
  it: { seasonalWord: "In tema con il periodo", randomWordSource: "Parola casuale dal vocabolario", drawRandomWord: "Un’altra parola a caso", loadingRandomWord: "Scelgo una parola…", randomWordError: "Non riesco a estrarre una parola. Riprova.", choosingSeasonalWord: "Scelgo una parola di stagione…" },
  de: { seasonalWord: "Passend zur Jahreszeit", randomWordSource: "Zufallswort aus dem Wörterbuch", drawRandomWord: "Ein weiteres Zufallswort", loadingRandomWord: "Wort wird ausgewählt…", randomWordError: "Wort konnte nicht ausgewählt werden. Bitte erneut versuchen.", choosingSeasonalWord: "Saisonales Wort wird ausgewählt…" },
  es: { seasonalWord: "Según la temporada", randomWordSource: "Palabra aleatoria del vocabulario", drawRandomWord: "Otra palabra al azar", loadingRandomWord: "Eligiendo una palabra…", randomWordError: "No se pudo elegir una palabra. Inténtalo de nuevo.", choosingSeasonalWord: "Eligiendo una palabra de temporada…" },
  ru: { seasonalWord: "Слово по сезону", randomWordSource: "Случайное слово из словаря", drawRandomWord: "Ещё одно случайное слово", loadingRandomWord: "Выбираем слово…", randomWordError: "Не удалось выбрать слово. Попробуйте ещё раз.", choosingSeasonalWord: "Выбираем сезонное слово…" },
  ar: { seasonalWord: "كلمة تناسب الموسم", randomWordSource: "كلمة عشوائية من القاموس", drawRandomWord: "كلمة عشوائية أخرى", loadingRandomWord: "جارٍ اختيار كلمة…", randomWordError: "تعذّر اختيار كلمة. حاول مرة أخرى.", choosingSeasonalWord: "جارٍ اختيار كلمة موسمية…" },
  ja: { seasonalWord: "季節のことば", randomWordSource: "語彙からのランダムなことば", drawRandomWord: "別のことばをランダムに選ぶ", loadingRandomWord: "ことばを選んでいます…", randomWordError: "ことばを選べませんでした。もう一度お試しください。", choosingSeasonalWord: "季節のことばを選んでいます…" },
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function translate(locale: Locale, key: MessageKey, values?: Record<string, string | number>): string {
  let message = featuredTranslations[locale]?.[key as FeaturedMessageKey] ?? translations[locale][key] ?? english[key];
  if (values) {
    for (const [name, value] of Object.entries(values)) message = message.replaceAll(`{${name}}`, String(value));
  }
  return message;
}

export function vocabularyLanguage(locale: Locale): "it" | "en" {
  return locale === "it" ? "it" : "en";
}
