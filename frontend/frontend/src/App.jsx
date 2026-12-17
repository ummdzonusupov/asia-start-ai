import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import './index.css';

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

const SUBJECTS = [
  'Общий вопрос',
  'Алгебра и Геометрия',
  'Физика',
  'Химия и Биология',
  'Русский язык и Литература',
  'Английский язык',
  'История'
];

const TRANSLATE_LANGUAGES = [
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'Английский (English)' },
  { code: 'zh', label: 'Китайский (中文)' },
  { code: 'ky', label: 'Кыргызский (Кыргызча)' },
  { code: 'ko', label: 'Корейский (한국어)' }
];

const FORMULA_BUTTONS = [
  {
    id: 'alg-7-9',
    label: 'Формулы 7–9 кл. (Алгебра)',
    subject: 'Алгебра и Геометрия',
    prompt:
      'Собери основные формулы по алгебре за 7–9 классы: формулы сокращённого умножения, свойства степеней и корней, квадратное уравнение и дискриминант, формулу n-го члена и суммы арифметической и геометрической прогрессий.'
  },
  {
    id: 'geom-7-9',
    label: 'Формулы 7–9 кл. (Геометрия)',
    subject: 'Алгебра и Геометрия',
    prompt:
      'Дай главные формулы по геометрии за 7–9 классы: площади треугольника, параллелограмма, ромба, трапеции и круга, теорема Пифагора, синусов и косинусов, длина окружности.'
  },
  {
    id: 'phys-7-9',
    label: 'Формулы 7–9 кл. (Физика)',
    subject: 'Физика',
    prompt:
      'Собери ключевые формулы по физике за 7–9 классы: скорость, плотность, сила тяжести и Архимеда, давление, работа и мощность, кинетическая и потенциальная энергия, закон Ома, количество теплоты.'
  },
  {
    id: 'tasks-7-9',
    label: 'Примеры задач 7–9 кл.',
    subject: 'Алгебра и Геометрия',
    prompt:
      'Предложи 4 интересных учебных примера задач для 7–9 классов (по алгебре, геометрии и физике) с пошаговым разбором и проверкой ответа.'
  },
  {
    id: 'practice-task',
    label: 'Задача с проверкой',
    subject: 'Физика',
    prompt:
      'Дай одну учебную задачу среднего уровня по физике или алгебре для 7–9 класса, но сначала напиши только условие и подсказку, а решение скрыто — пусть ученик попробует решить сам.'
  }
];

const BG_FORMULAS = [
  '(a + b)² = a² + 2ab + b²',
  'a² - b² = (a - b)(a + b)',
  'D = b² - 4ac',
  'x = (-b ± √D) / 2a',
  'a² + b² = c²',
  'S = v · t',
  'F = m · a',
  'ρ = m / V',
  'I = U / R',
  'E = m · c²',
  'S = πr²',
  'P = A / t'
];

function cleanTextForSpeech(rawText) {
  return rawText
    .replace(/\$\$[\s\S]*?\$\$/g, ' формула ')
    .replace(/\$[^$\n]+\$/g, ' формула ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`~>]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function SchoolLogo({ size = 'medium' }) {
  return (
    <div className={`school-emblem ${size}`} title="Частная школа Азия-Старт">
      <svg viewBox="0 0 240 120" className="school-logo-svg" aria-label="Частная школа Азия-Старт">
        <path
          d="M 24 94 C 46 34, 88 22, 126 28"
          fill="none"
          stroke="#111827"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M 52 94 C 66 44, 92 26, 126 28"
          fill="none"
          stroke="#111827"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <polygon points="122,20 139,29 121,36 125,28" fill="#dc2626" />
        <path
          d="M 14 78 Q 46 58 76 76"
          fill="none"
          stroke="#dc2626"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <text
          x="108"
          y="63"
          fill="#dc2626"
          fontSize="13.5"
          fontWeight="700"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          частная школа
        </text>
        <text
          x="74"
          y="93"
          fill="#111827"
          fontSize="30"
          fontWeight="700"
          fontFamily="system-ui, -apple-system, sans-serif"
          letterSpacing="-0.5"
        >
          зия-Старт
        </text>
      </svg>
    </div>
  );
}

function createInitialChats() {
  return [
    {
      id: 'chat-1',
      title: 'Формулы сокращённого умножения',
      subject: 'Алгебра и Геометрия',
      messages: [
        {
          id: 'msg-welcome-1',
          role: 'ai',
          text: 'Привет! Я ИИ-помощник частной школы «Азия-Старт». Выбери тему, нажми кнопку с формулами 7–9 классов или задачами, воспользуйся переводчиком (английский, китайский, кыргызский, корейский) или напиши свой вопрос.'
        }
      ]
    }
  ];
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [chats, setChats] = useState(() => {
    try {
      const saved = localStorage.getItem('asia_start_chats_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return createInitialChats();
  });
  const [activeChatId, setActiveChatId] = useState(() => chats[0].id);
  const [subject, setSubject] = useState(chats[0].subject || SUBJECTS[0]);
  const [question, setQuestion] = useState('');
  const [quickQuestion, setQuickQuestion] = useState('');
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('Все предметы');
  const [chatOnlyMode, setChatOnlyMode] = useState(false);

  const [translatorOpen, setTranslatorOpen] = useState(false);
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('ru');
  const [sourceText, setSourceText] = useState('');

  const [pinnedAnswers, setPinnedAnswers] = useState(() => {
    try {
      const saved = localStorage.getItem('asia_start_pinned_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [pinnedModalOpen, setPinnedModalOpen] = useState(false);
  const [pinnedSearch, setPinnedSearch] = useState('');
  const [pinnedSubjectFilter, setPinnedSubjectFilter] = useState('Все предметы');

  const [speakingId, setSpeakingId] = useState(null);
  const speechSessionRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('asia_start_chats_v1', JSON.stringify(chats));
    } catch {}
  }, [chats]);

  useEffect(() => {
    try {
      localStorage.setItem('asia_start_pinned_v1', JSON.stringify(pinnedAnswers));
    } catch {}
  }, [pinnedAnswers]);

  const stopSpeech = () => {
    speechSessionRef.current += 1;
    setSpeakingId(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

  const getMessageKey = (msg, index) =>
    msg.id || `${activeChat.id}-msg-${index}`;

  const handleListenMessage = (msg, index) => {
    const key = getMessageKey(msg, index);

    if (speakingId === key) {
      stopSpeech();
      return;
    }

    stopSpeech();
    const currentSession = speechSessionRef.current;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    const plain = cleanTextForSpeech(msg.text);
    if (!plain) return;

    const utterance = new SpeechSynthesisUtterance(plain);
    utterance.lang = 'ru-RU';
    utterance.onstart = () => {
      if (speechSessionRef.current === currentSession) {
        setSpeakingId(key);
      }
    };
    utterance.onend = () => {
      if (speechSessionRef.current === currentSession) {
        setSpeakingId(null);
      }
    };
    utterance.onerror = () => {
      if (speechSessionRef.current === currentSession) {
        setSpeakingId(null);
      }
    };

    setSpeakingId(key);
    window.speechSynthesis.speak(utterance);
  };

  const filteredChats = chats.filter((chat) => {
    const matchesSubject =
      subjectFilter === 'Все предметы' || chat.subject === subjectFilter;

    const query = searchQuery.trim().toLowerCase();
    if (!query) return matchesSubject;

    const inTitle = chat.title.toLowerCase().includes(query);
    const inSubject = chat.subject.toLowerCase().includes(query);
    const inMessages = chat.messages.some((m) =>
      m.text.toLowerCase().includes(query)
    );

    return matchesSubject && (inTitle || inSubject || inMessages);
  });

  const filteredPinned = pinnedAnswers.filter((item) => {
    const matchesSubject =
      pinnedSubjectFilter === 'Все предметы' || item.subject === pinnedSubjectFilter;

    const query = pinnedSearch.trim().toLowerCase();
    if (!query) return matchesSubject;

    const inText = item.text.toLowerCase().includes(query);
    const inChatTitle = (item.chatTitle || '').toLowerCase().includes(query);
    const inSubject = (item.subject || '').toLowerCase().includes(query);

    return matchesSubject && (inText || inChatTitle || inSubject);
  });

  const isMessagePinned = (msg, index) => {
    const key = getMessageKey(msg, index);
    return pinnedAnswers.some((item) => item.id === key);
  };

  const handleTogglePin = (msg, index) => {
    const key = getMessageKey(msg, index);
    setPinnedAnswers((prev) => {
      const exists = prev.some((item) => item.id === key);
      if (exists) {
        return prev.filter((item) => item.id !== key);
      }
      const prevUserMsg =
        index > 0 && activeChat.messages[index - 1]?.role === 'user'
          ? activeChat.messages[index - 1].text
          : activeChat.title;

      return [
        {
          id: key,
          chatId: activeChat.id,
          chatTitle: prevUserMsg || activeChat.title,
          subject: activeChat.subject || subject,
          text: msg.text,
          pinnedAt: new Date().toLocaleDateString('ru-RU')
        },
        ...prev
      ];
    });
  };

  const handleRemovePinned = (id) => {
    setPinnedAnswers((prev) => prev.filter((item) => item.id !== id));
  };

  const handleGoToPinnedChat = (item) => {
    stopSpeech();
    const targetChat = chats.find((c) => c.id === item.chatId);
    if (targetChat) {
      setActiveChatId(targetChat.id);
      if (targetChat.subject) setSubject(targetChat.subject);
    }
    setPinnedModalOpen(false);
  };

  const handleSelectChat = (chat) => {
    stopSpeech();
    setActiveChatId(chat.id);
    if (chat.subject) setSubject(chat.subject);
  };

  const handleNewChat = () => {
    stopSpeech();
    const chosenSubj =
      subjectFilter !== 'Все предметы' ? subjectFilter : subject;
    const newId = `chat-${Date.now()}`;
    const newChat = {
      id: newId,
      title: 'Новый урок',
      subject: chosenSubj,
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'ai',
          text: `Новый чат открыт. Текущий предмет: ${chosenSubj}. Задай вопрос или выбери формулы/задачи.`
        }
      ]
    };
    setChats((prev) => [newChat, ...prev]);
    setActiveChatId(newId);
    setSubject(chosenSubj);
    setSearchQuery('');
  };

  const handleDeleteChat = (e, chatId) => {
    e.stopPropagation();
    if (activeChatId === chatId) stopSpeech();
    setChats((prev) => {
      const filtered = prev.filter((c) => c.id !== chatId);
      if (filtered.length === 0) {
        const fallback = createInitialChats();
        setActiveChatId(fallback[0].id);
        return fallback;
      }
      if (activeChatId === chatId) {
        setActiveChatId(filtered[0].id);
      }
      return filtered;
    });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSubjectFilter('Все предметы');
  };

  const sendQuestion = async (rawQuestion, chosenSubject, displayLabel = null) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || loading) return;

    const shownText = displayLabel || trimmed;
    const currentChatId = activeChat.id;
    const userMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      text: shownText,
      subject: chosenSubject
    };

    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== currentChatId) return chat;
        const isDefaultTitle =
          chat.title === 'Новый урок' || chat.messages.length <= 1;
        const nextTitle = isDefaultTitle
          ? shownText.slice(0, 34) + (shownText.length > 34 ? '…' : '')
          : chat.title;
        return {
          ...chat,
          title: nextTitle,
          subject: chosenSubject,
          messages: [...chat.messages, userMessage]
        };
      })
    );

    setQuestion('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, subject: chosenSubject })
      });

      const data = await response.json();
      const botMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'ai',
        text: data.answer || data.error || 'Произошла ошибка'
      };

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === currentChatId
            ? { ...chat, messages: [...chat.messages, botMessage] }
            : chat
        )
      );
    } catch {
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === currentChatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    id: `msg-err-${Date.now()}`,
                    role: 'ai',
                    text: 'Не удалось подключиться к серверу.'
                  }
                ]
              }
            : chat
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = (e) => {
    e.preventDefault();
    sendQuestion(question, subject);
  };

  const handleQuickAsk = (e) => {
    e.preventDefault();
    if (!quickQuestion.trim() || loading) return;
    sendQuestion(quickQuestion, subject);
    setQuickQuestion('');
  };

  const handleQuickAction = (item) => {
    setSubject(item.subject);
    sendQuestion(item.prompt, item.subject);
  };

  const handleSwapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
  };

  const handleTranslateSubmit = (e) => {
    e.preventDefault();
    const textToTranslate = sourceText.trim();
    if (!textToTranslate || loading) return;

    const fromObj = TRANSLATE_LANGUAGES.find((l) => l.code === sourceLang);
    const toObj = TRANSLATE_LANGUAGES.find((l) => l.code === targetLang);
    const fromName = fromObj ? fromObj.label : sourceLang;
    const toName = toObj ? toObj.label : targetLang;

    const prompt = [
      `Переведи текст с языка «${fromName}» на язык «${toName}».`,
      'Если в исходном тексте или переводе есть китайский язык, обязательно укажи иероглифы и пиньинь (с тонами).',
      'Если есть кыргызский язык, сохрани правильные буквы (ө, ү, ң).',
      'Если есть корейский язык, укажи хангыль и романизацию (транскрипцию латиницей).',
      'Кратко поясни ключевые слова или особенности перевода для ученика 7–9 класса.',
      `Текст для перевода:\n"""${textToTranslate}"""`
    ].join('\n');

    const badgeText = `Перевод (${fromName} → ${toName}): ${textToTranslate}`;
    sendQuestion(prompt, 'Английский язык', badgeText);
    setSourceText('');
  };

  const isFiltered =
    searchQuery.trim() !== '' || subjectFilter !== 'Все предметы';

  return (
    <div className={`workspace-root ${chatOnlyMode ? 'chat-only-active' : ''}`}>
      {showSplash && (
        <div className="splash-screen" onClick={() => setShowSplash(false)}>
          <div className="splash-card">
            <SchoolLogo size="large" />
            <div className="splash-subtitle">ЧАСТНАЯ ШКОЛА</div>
            <h2 className="splash-title">АЗИЯ-СТАРТ</h2>
            <div className="splash-loader">
              <span />
            </div>
          </div>
        </div>
      )}

      {!chatOnlyMode && (
        <div className="formulas-bg" aria-hidden="true">
          {BG_FORMULAS.map((formula, idx) => (
            <span key={idx} className={`formula-item f-${idx % 6}`}>
              {formula}
            </span>
          ))}
        </div>
      )}

      {!chatOnlyMode && (
        <aside className="history-sidebar">
          <div className="sidebar-top">
            <SchoolLogo size="medium" />
            <div className="school-meta">
              <span className="school-name">Азия-Старт</span>
              <span className="school-tag">
                Чатов: {filteredChats.length} из {chats.length}
              </span>
            </div>
          </div>

          <button type="button" className="new-chat-btn" onClick={handleNewChat}>
            + Новый чат
          </button>

          <div className="history-filters">
            <div className="search-input-wrap">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по темам и ответам..."
                className="history-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => setSearchQuery('')}
                  title="Очистить поиск"
                >
                  ×
                </button>
              )}
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="history-filter-select"
            >
              <option value="Все предметы">Все предметы</option>
              {SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>

            {isFiltered && (
              <button
                type="button"
                className="reset-filters-btn"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </button>
            )}
          </div>

          <div className="history-list">
            {filteredChats.length === 0 ? (
              <div className="history-empty">
                Ничего не найдено по вашему запросу.
              </div>
            ) : (
              filteredChats.map((chat) => (
                <div
                  key={chat.id}
                  className={`history-item ${chat.id === activeChat.id ? 'active' : ''}`}
                  onClick={() => handleSelectChat(chat)}
                >
                  <div className="history-item-main">
                    <span className="history-title">{chat.title}</span>
                    <span className="history-subject">{chat.subject}</span>
                  </div>
                  {chats.length > 1 && (
                    <button
                      type="button"
                      className="delete-chat-btn"
                      onClick={(e) => handleDeleteChat(e, chat.id)}
                      title="Удалить чат"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>
      )}

      <div className={`app-container ${chatOnlyMode ? 'expanded' : ''}`}>
        {!chatOnlyMode && (
          <header className="header">
            <div className="header-brand">
              <SchoolLogo size="small" />
              <div>
                <h1>Азия-Старт · ИИ-Помощник</h1>
                <p className="header-hint">Формулы 7–9 классов, задачи и разбор тем</p>
              </div>
            </div>

            <div className="header-controls">
              <button
                type="button"
                className={`translator-toggle-btn ${translatorOpen ? 'active' : ''}`}
                onClick={() => setTranslatorOpen((prev) => !prev)}
              >
                Переводчик (EN / 中文 / KY / KO)
              </button>

              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="subject-select"
              >
                {SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="pinned-open-btn"
                onClick={() => setPinnedModalOpen(true)}
                title="Открыть закреплённые ответы"
              >
                Закреплённые
                {pinnedAnswers.length > 0 && (
                  <span className="pinned-count">{pinnedAnswers.length}</span>
                )}
              </button>
            </div>
          </header>
        )}

        {!chatOnlyMode && translatorOpen && (
          <form onSubmit={handleTranslateSubmit} className="translator-panel">
            <div className="translator-row">
              <select
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="lang-select"
                aria-label="Исходный язык"
              >
                {TRANSLATE_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    Из: {lang.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="swap-lang-btn"
                onClick={handleSwapLanguages}
                title="Поменять языки местами"
              >
                ⇄
              </button>

              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="lang-select"
                aria-label="Язык перевода"
              >
                {TRANSLATE_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    В: {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="translator-input-row">
              <input
                type="text"
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Введи слово или фразу на английском, китайском, кыргызском или корейском..."
                className="translator-input"
              />
              <button
                type="submit"
                disabled={loading || !sourceText.trim()}
                className="translator-submit-btn"
              >
                Перевести
              </button>
            </div>
          </form>
        )}

        {!chatOnlyMode && (
          <section className="quick-bar">
            {FORMULA_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                type="button"
                className="quick-btn"
                disabled={loading}
                onClick={() => handleQuickAction(btn)}
              >
                {btn.label}
              </button>
            ))}

            <form onSubmit={handleQuickAsk} className="quick-ask-form">
              <input
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="Быстрый вопрос..."
                className="quick-ask-input"
              />
              <button
                type="submit"
                className="quick-ask-btn"
                disabled={loading || !quickQuestion.trim()}
              >
                →
              </button>
            </form>
          </section>
        )}

        <main className="chat-window">
          <div className="chat-top-actions">
            {chatOnlyMode && (
              <button
                type="button"
                className="pinned-open-btn compact"
                onClick={() => setPinnedModalOpen(true)}
              >
                Закреплённые
                {pinnedAnswers.length > 0 && (
                  <span className="pinned-count">{pinnedAnswers.length}</span>
                )}
              </button>
            )}
            <button
              type="button"
              className="expand-chat-btn"
              onClick={() => setChatOnlyMode((prev) => !prev)}
              title={chatOnlyMode ? 'Вернуть панель и меню' : 'Развернуть только чат'}
            >
              {chatOnlyMode ? '⤡ Свернуть' : '⤢ Только чат'}
            </button>
          </div>

          {activeChat.messages.map((msg, index) => {
            const msgKey = getMessageKey(msg, index);
            const pinned = msg.role === 'ai' && isMessagePinned(msg, index);
            const isSpeaking = speakingId === msgKey;

            return (
              <div key={msgKey} className={`message ${msg.role}`}>
                {msg.role === 'user' && <span className="badge">{msg.subject}</span>}
                {msg.role === 'ai' ? (
                  <>
                    <div className="message-ai-header">
                      <span className="ai-label">Азия-Старт ИИ</span>
                      <button
                        type="button"
                        className={`pin-msg-btn ${pinned ? 'pinned' : ''}`}
                        onClick={() => handleTogglePin(msg, index)}
                        title={pinned ? 'Открепить ответ' : 'Закрепить ответ'}
                      >
                        {pinned ? 'Закреплено' : 'Закрепить'}
                      </button>
                    </div>
                    <div className="message-text markdown-body">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                    <div className="message-ai-footer">
                      <button
                        type="button"
                        className={`listen-msg-btn ${isSpeaking ? 'speaking' : ''}`}
                        onClick={() => handleListenMessage(msg, index)}
                      >
                        {isSpeaking ? '■ Стоп' : '🔊 Озвучить'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="message-text">{msg.text}</div>
                )}
              </div>
            );
          })}
          {loading && <div className="message ai loading">Думаю над ответом...</div>}
        </main>

        <form onSubmit={handleAsk} className="input-form">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Задай вопрос по теме, попроси формулу или пример задачи..."
          />
          <button type="submit" disabled={loading}>
            Спросить
          </button>
        </form>
      </div>

      {pinnedModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setPinnedModalOpen(false)}
        >
          <div
            className="pinned-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pinned-modal-header">
              <div>
                <h2>Закреплённые ответы</h2>
                <p className="pinned-modal-sub">
                  Показано: {filteredPinned.length} из {pinnedAnswers.length}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPinnedModalOpen(false)}
                title="Закрыть"
              >
                ×
              </button>
            </div>

            <div className="pinned-modal-filters">
              <div className="search-input-wrap pinned-search-box">
                <input
                  type="text"
                  value={pinnedSearch}
                  onChange={(e) => setPinnedSearch(e.target.value)}
                  placeholder="Поиск по закреплённым ответам и темам..."
                  className="history-search-input"
                />
                {pinnedSearch && (
                  <button
                    type="button"
                    className="clear-search-btn"
                    onClick={() => setPinnedSearch('')}
                    title="Очистить"
                  >
                    ×
                  </button>
                )}
              </div>

              <select
                value={pinnedSubjectFilter}
                onChange={(e) => setPinnedSubjectFilter(e.target.value)}
                className="pinned-subject-select"
              >
                <option value="Все предметы">Все предметы</option>
                {SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>

              {(pinnedSearch.trim() !== '' ||
                pinnedSubjectFilter !== 'Все предметы') && (
                <button
                  type="button"
                  className="reset-filters-btn"
                  onClick={() => {
                    setPinnedSearch('');
                    setPinnedSubjectFilter('Все предметы');
                  }}
                >
                  Сбросить
                </button>
              )}
            </div>

            <div className="pinned-modal-list">
              {pinnedAnswers.length === 0 ? (
                <div className="history-empty">
                  Пока нет закреплённых ответов. Нажми «Закрепить» над любым ответом ИИ в чате.
                </div>
              ) : filteredPinned.length === 0 ? (
                <div className="history-empty">
                  По выбранному фильтру ничего не найдено.
                </div>
              ) : (
                filteredPinned.map((item) => (
                  <div key={item.id} className="pinned-card">
                    <div className="pinned-card-top">
                      <div className="pinned-card-meta">
                        <span className="pinned-subject-badge">{item.subject}</span>
                        <span className="pinned-topic">{item.chatTitle}</span>
                        {item.pinnedAt && (
                          <span className="pinned-date">{item.pinnedAt}</span>
                        )}
                      </div>
                      <div className="pinned-card-actions">
                        {chats.some((c) => c.id === item.chatId) && (
                          <button
                            type="button"
                            className="pinned-goto-btn"
                            onClick={() => handleGoToPinnedChat(item)}
                          >
                            К чату
                          </button>
                        )}
                        <button
                          type="button"
                          className="pinned-unpin-btn"
                          onClick={() => handleRemovePinned(item.id)}
                        >
                          Открепить
                        </button>
                      </div>
                    </div>

                    <div className="message-text markdown-body pinned-card-body">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {item.text}
                      </ReactMarkdown>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}