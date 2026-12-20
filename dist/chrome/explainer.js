(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RepoExplainerCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_README_CHARS = 400000;
  const MAX_COMMANDS = 8;

  const RESERVED_OWNERS = new Set([
    'about', 'account', 'apps', 'blog', 'changelog', 'codespaces', 'collections', 'contact',
    'copilot', 'customer-stories', 'dashboard', 'docs', 'education', 'enterprise', 'enterprises',
    'events', 'explore', 'features', 'feedback', 'git-guides', 'home', 'issues', 'join', 'login',
    'logout', 'marketplace', 'mobile', 'new', 'non-profit', 'notifications', 'open-source',
    'organizations', 'orgs', 'password_reset', 'pricing', 'pulls', 'readme', 'releases',
    'resources', 'search', 'security', 'sessions', 'settings', 'signup', 'site', 'solutions',
    'sponsors', 'stars', 'status', 'team', 'topics', 'trending', 'users', 'watching', 'welcome',
    'why-github',
  ]);

  const TYPES = {
    awesome: {
      label: 'подборка полезных ссылок',
      benefit: 'Помогает быстро находить стоящие инструменты и материалы по теме, не собирая ссылки вручную.',
      noRun: 'Это подборка ссылок: запускать ничего не нужно. Просто откройте README и выбирайте, что почитать.',
    },
    extension: {
      label: 'расширение для браузера',
      benefit: 'Расширяет возможности браузера: ставится за пару кликов и добавляет нужную функцию прямо на открытые сайты.',
      noRun: 'В README нет команд запуска. Обычно расширение ставят из магазина браузера или загружают как распакованное: в Chrome — через chrome://extensions, в Firefox — через about:debugging.',
    },
    bot: {
      label: 'бот для мессенджера',
      benefit: 'Автоматизирует рутину в переписке: отвечает на команды и делает то, что обычно приходится повторять вручную.',
      noRun: 'В README нет инструкции по запуску. Обычно боту нужен токен из настроек мессенджера и команда вроде python bot.py или npm start — поищите раздел про настройку.',
    },
    cli: {
      label: 'консольная утилита',
      benefit: 'Экономит время в терминале: выполняет за вас операции, которые иначе пришлось бы делать вручную или в несколько программ.',
      noRun: 'В README нет инструкции по запуску, а по файлам проект похож на консольную утилиту. Поищите раздел Installation или Releases — там обычно есть готовая команда установки.',
    },
    library: {
      label: 'библиотека',
      benefit: 'Чтобы не писать всё с нуля: подключаете готовый код и сразу получаете нужные функции.',
      noRun: 'Это библиотека: отдельно запускать её не нужно — её подключают к своему проекту. Готовых команд установки в README не нашлось, поэтому загляните в раздел Installation.',
    },
    framework: {
      label: 'фреймворк',
      benefit: 'Даёт готовый каркас: разработчик пишет только логику задачи, а рутину берёт на себя фреймворк.',
      noRun: 'Готовых команд запуска в README нет. Обычно фреймворк подключают через менеджер пакетов — поищите раздел Getting Started или Installation.',
    },
    webapp: {
      label: 'веб-приложение',
      benefit: 'Даёт готовый интерфейс в браузере: открыли — и пользуетесь, без сложной установки.',
      noRun: 'В README нет инструкции по запуску, а по файлам проект похож на веб-приложение. Обычно ему нужен сервер или сборка — поищите раздел Development или Getting Started.',
    },
    server: {
      label: 'серверная часть / API',
      benefit: 'Служит основой для сайта или приложения: принимает запросы и отдаёт данные.',
      noRun: 'В README нет инструкции по запуску сервера. Обычно нужны зависимости и команда старта — поищите раздел Usage, Development или Getting Started.',
    },
    ml: {
      label: 'ML-проект',
      benefit: 'Помогает работать с данными и моделями машинного обучения — от экспериментов до готовых пайплайнов.',
      noRun: 'В README нет команд запуска. Обычно такие проекты запускают из ноутбуков или скриптов — поищите раздел Usage или examples.',
    },
    mobile: {
      label: 'мобильное приложение',
      benefit: 'Даёт готовое приложение для телефона — можно запустить на Android или iOS.',
      noRun: 'В README нет команд запуска. Обычно мобильные приложения собирают через Android Studio, Xcode или Flutter — поищите раздел Getting Started.',
    },
    game: {
      label: 'игра',
      benefit: 'Нужна для развлечения: запустили — и можно играть.',
      noRun: 'В README нет инструкции по запуску. Поищите раздел с управлением или сборкой — либо готовую сборку в Releases.',
    },
    configs: {
      label: 'набор конфигов',
      benefit: 'Помогает быстро привести рабочее окружение к удобному виду: скопировали конфиги — и всё как надо.',
      noRun: 'Это набор конфигов, а не программа: запускать ничего не нужно. Скопируйте или слинкуйте нужные файлы в своё окружение.',
    },
    tutorial: {
      label: 'учебный проект',
      benefit: 'Помогает разобраться в теме на живых примерах: удобно учиться и повторять за автором.',
      noRun: 'В README нет команд запуска — скорее всего, примеры запускаются по ходу чтения. Начните с первого примера в README.',
    },
    project: {
      label: 'проект',
      benefit: 'Решает конкретную задачу, описанную в README.',
      noRun: 'В README нет инструкции по запуску, а по файлам проекта стек не угадывается. Загляните в раздел Contributing или к автору репозитория.',
    },
  };

  // ---------- URL parsing ----------

  function safeDecode(value) {
    try {
      return decodeURIComponent(value);
    } catch (err) {
      return value;
    }
  }

  function parseRepoFromUrl(url) {
    let parsed;
    try {
      parsed = new URL(String(url), 'https://github.com');
    } catch (err) {
      return null;
    }
    if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') return null;
    const segments = parsed.pathname.split('/').filter(Boolean).map(safeDecode);
    if (segments.length < 2) return null;
    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, '');
    const rest = segments.slice(2);
    if (RESERVED_OWNERS.has(owner.toLowerCase())) return null;
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner)) return null;
    if (!/^[A-Za-z0-9._-]+$/.test(repo) || /^\.+$/.test(repo)) return null;
    if (rest.length > 0 && rest[0] !== 'tree') return null;
    return { owner, repo };
  }

  // ---------- text helpers ----------

  function decodeEntities(value) {
    const named = {
      amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–',
      hellip: '…', laquo: '«', raquo: '»', copy: '©', reg: '®', trade: '™', middot: '·',
      bull: '•', check: '✓', times: '×', rarr: '→', larr: '←', harr: '↔',
    };
    return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
      if (code[0] === '#') {
        const isHex = code[1].toLowerCase() === 'x';
        const num = isHex ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        if (Number.isFinite(num) && num > 0 && num <= 0x10ffff) {
          try {
            return String.fromCodePoint(num);
          } catch (err) {
            return match;
          }
        }
        return match;
      }
      const decoded = named[code.toLowerCase()];
      return decoded !== undefined ? decoded : match;
    });
  }

  function cleanInline(input) {
    if (input === null || input === undefined) return '';
    let s = String(input);
    s = s.replace(/<!--[\s\S]*?-->/g, ' ');
    s = s.replace(/<picture\b[\s\S]*?<\/picture>/gi, ' ');
    s = s.replace(/<img\b[^>]*>/gi, ' ');
    s = s.replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g, ' ');
    s = s.replace(/!\[[^\]]*\]\[[^\]]*\]/g, ' ');
    s = s.replace(/\[\s*\]\((?:[^()]|\([^()]*\))*\)/g, ' ');
    s = s.replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, '$1');
    s = s.replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1');
    s = s.replace(/\[\^[^\]]+\]/g, '');
    s = s.replace(/(`+)([\s\S]*?)\1/g, (match, ticks, code) => code.trim());
    s = s.replace(/<https?:\/\/[^>]+>/gi, ' ');
    s = s.replace(/<br\s*\/?>/gi, ' ');
    s = s.replace(/<\/?[a-zA-Z][^>]*>/g, ' ');
    s = s.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '$2');
    s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '$1');
    s = s.replace(/(^|[^\w*])\*(?=\S)([^*\n]*?\S)\*(?!\*)/g, '$1$2');
    s = s.replace(/\s+\*(?=\s|$)/g, '');
    s = decodeEntities(s);
    s = s.replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
    return s;
  }

  function truncateAtWord(text, maxChars) {
    if (text.length <= maxChars) return text;
    const slice = text.slice(0, Math.max(1, maxChars - 1));
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace > maxChars * 0.55 ? slice.slice(0, lastSpace) : slice;
    return cut.replace(/[\s,;:—–-]+$/, '') + '…';
  }

  function sentenceSplit(text) {
    return String(text || '')
      .split(/(?<=[.!?…])\s+(?=[A-ZА-ЯЁ0-9«"'(])/u)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  function shortenText(text, maxSentences, maxChars) {
    const sentences = sentenceSplit(text);
    let out = '';
    let count = 0;
    for (const sentence of sentences) {
      if (count >= maxSentences) break;
      const candidate = out ? out + ' ' + sentence : sentence;
      if (candidate.length > maxChars) {
        if (!out) out = truncateAtWord(sentence, maxChars);
        break;
      }
      out = candidate;
      count++;
    }
    return out || truncateAtWord(String(text || '').trim(), maxChars);
  }

  function ensureSentenceEnd(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return '';
    return /[.!?…»)]$/.test(trimmed) ? trimmed : trimmed + '.';
  }

  function wrapQuote(text) {
    let t = String(text || '').trim();
    if (!t) return '';
    let ending = '';
    if (/[.!?…]$/.test(t)) {
      ending = t.slice(-1);
      t = t.slice(0, -1).trimEnd();
    }
    const tail = ending === '!' || ending === '?' || ending === '…' ? ending : '.';
    return '«' + t + '»' + tail;
  }

  function pluralRu(n, forms) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }

  // ---------- Markdown parsing ----------

  function normalizeFenceLang(info) {
    const first = String(info || '').trim().split(/\s+/)[0] || '';
    return first
      .toLowerCase()
      .replace(/^\{\.?/, '')
      .replace(/\}$/, '')
      .replace(/^language-/, '')
      .replace(/^lang-/, '');
  }

  function parseMarkdown(raw) {
    const source = String(raw || '')
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/<!--[\s\S]*?-->/g, '');

    const lines = source.split('\n');
    const blocks = [];
    let para = [];
    let list = null;
    let fence = null;

    function flushPara() {
      if (!para.length) return;
      const text = cleanInline(para.join(' '));
      para = [];
      if (text) blocks.push({ type: 'paragraph', text });
    }

    function flushList() {
      if (!list) return;
      const items = [];
      for (const rawItem of list.items) {
        if (/^\s*\[[^\]]+\]\((?:[^()]|\([^()]*\))*\)\s*$/.test(rawItem)) continue;
        if (/^\s*!\[[^\]]*\]\([^)]*\)\s*$/.test(rawItem)) continue;
        const text = cleanInline(rawItem).replace(/^\[[ xX]\]\s+/, '').trim();
        if (text) items.push(text);
      }
      list = null;
      if (items.length) blocks.push({ type: 'list', items });
    }

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];

      if (fence) {
        const close = rawLine.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
        if (close && close[1][0] === fence.char && close[1].length >= fence.len) {
          blocks.push({ type: 'code', lang: fence.lang, code: fence.lines.join('\n') });
          fence = null;
        } else {
          fence.lines.push(rawLine);
        }
        continue;
      }

      const openFence = rawLine.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (openFence) {
        flushPara();
        flushList();
        fence = {
          char: openFence[1][0],
          len: openFence[1].length,
          lang: normalizeFenceLang(openFence[2]),
          lines: [],
        };
        continue;
      }

      let line = rawLine;
      const quoteMatch = line.match(/^ {0,3}(?:>\s?)+/);
      if (quoteMatch) line = line.slice(quoteMatch[0].length);

      if (!line.trim()) {
        flushPara();
        flushList();
        continue;
      }

      const nextLine = i + 1 < lines.length ? lines[i + 1] : '';
      if (
        para.length === 0 &&
        !list &&
        !/^\s*([-*+]|\d+[.)])\s+/.test(line) &&
        !/^\s*\|.*\|\s*$/.test(line) &&
        nextLine &&
        /^ {0,3}(=+|-+)\s*$/.test(nextLine) &&
        line.trim().length > 0 &&
        !/^ {0,3}<\/?[a-zA-Z]/.test(line.trim())
      ) {
        const text = cleanInline(line);
        if (text) blocks.push({ type: 'heading', level: nextLine.trim()[0] === '=' ? 1 : 2, text });
        i++;
        continue;
      }

      if (/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
        flushPara();
        flushList();
        continue;
      }

      const atx = line.match(/^ {0,3}(#{1,6})(?:\s+|$)(.*)$/);
      if (atx) {
        flushPara();
        flushList();
        const text = cleanInline(atx[2].replace(/[\s#]+$/, ''));
        if (text) blocks.push({ type: 'heading', level: atx[1].length, text });
        continue;
      }

      const htmlHeading = line.match(/^ {0,3}<h([1-6])[^>]*>([\s\S]*?)<\/h\1>\s*$/i);
      if (htmlHeading) {
        flushPara();
        flushList();
        const text = cleanInline(htmlHeading[2]);
        if (text) blocks.push({ type: 'heading', level: Number(htmlHeading[1]), text });
        continue;
      }

      const listItem = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
      if (listItem) {
        flushPara();
        if (!list) list = { type: 'list', items: [] };
        list.items.push(listItem[3]);
        continue;
      }

      if (list && /^(?: {2,}|\t)\S/.test(line)) {
        list.items[list.items.length - 1] += ' ' + line.trim();
        continue;
      }

      if (/^\s*\|.*\|\s*$/.test(line)) {
        flushPara();
        flushList();
        continue;
      }

      if (/^\s*<\/?[a-zA-Z][^>]*>\s*$/.test(line)) {
        flushPara();
        flushList();
        continue;
      }

      if (list) flushList();
      para.push(line.trim());
    }

    if (fence) blocks.push({ type: 'code', lang: fence.lang, code: fence.lines.join('\n') });
    flushPara();
    flushList();
    return blocks;
  }

  function splitSections(blocks) {
    const sections = [{ heading: null, blocks: [] }];
    for (const block of blocks) {
      if (block.type === 'heading') sections.push({ heading: block, blocks: [] });
      else sections[sections.length - 1].blocks.push(block);
    }
    return sections;
  }

  function collectSubtreeBlocks(sections, index) {
    const baseLevel = sections[index].heading.level;
    const out = sections[index].blocks.slice();
    for (let j = index + 1; j < sections.length; j++) {
      if (sections[j].heading.level <= baseLevel) break;
      out.push(...sections[j].blocks);
    }
    return out;
  }

  // ---------- content extraction ----------

  function pickIntro(blocks) {
    const candidates = [];
    for (const block of blocks) {
      if (block.type === 'paragraph') candidates.push(block.text);
      else if (block.type === 'list') {
        for (const item of block.items) if (item.length >= 50) candidates.push(item);
      }
      if (candidates.length >= 24) break;
    }
    let best = null;
    let bestScore = -Infinity;
    candidates.forEach((text, index) => {
      const len = text.length;
      if (len < 20) return;
      let score = Math.min(len, 280) / 20 + Math.max(0, 10 - index) * 0.8;
      if (/\b(is|are) (a|an|the)\b/i.test(text)) score += 5;
      if (/\b(this|the) (project|repo|repository|tool|library|app|application|package|bot|extension|framework|plugin|cli|sdk|template|boilerplate)\b/i.test(text)) score += 5;
      if (/\b(provides?|allows?|helps?|lets?|enables?|makes?|designed|built|written|created)\b/i.test(text)) score += 4;
      if (/[а-яё]/i.test(text) && /\b(это|проект|позволяет|помогает|инструмент|библиотека|расширение|бот|приложение|утилита|сервис|шаблон)\b/i.test(text)) score += 8;
      if (/(table of contents|содержание|оглавление)/i.test(text)) score -= 40;
      if (/^(license|copyright|mit license|apache|contributing|we welcome|pull requests?|see |read |check out|for more|note:|warning:|requirements?:|prerequisites?:|documentation|docs\b)/i.test(text)) score -= 25;
      if (/(installation|quick ?start|getting started|установка|запуск|быстрый старт)/i.test(text) && len < 90) score -= 20;
      if (/https?:\/\//.test(text)) score -= 4;
      if (/[.!?…]$/.test(text)) score += 2;
      if (len < 30) score -= 3;
      if (score > bestScore) {
        bestScore = score;
        best = text;
      }
    });
    return best && bestScore > -5 ? best : null;
  }

  function detectType({ name, description, intro, topics }) {
    const text = [name, description, intro, (topics || []).join(' ')].join('\n').toLowerCase();
    const nameLower = String(name || '').toLowerCase();
    const topicList = (topics || []).map((t) => String(t).toLowerCase());
    const scores = {};
    const add = (key, value) => {
      scores[key] = (scores[key] || 0) + value;
    };

    if (/^awesome[-_. ]/.test(nameLower)) add('awesome', 8);
    if (/\bawesome[- ]list|\bcurated list\b|\blist of awesome\b|подборк[аи][^.\n]{0,30}(ссыл|ресурс|инструмент)/.test(text)) add('awesome', 7);
    if (topicList.some((t) => /^awesome/.test(t))) add('awesome', 3);

    if (/\b(browser|chrome|firefox|edge|safari|opera)[ -](extension|add-?on|plugin)\b|\b(extension|add-?on) for (chrome|firefox|browsers?)\b|расширени[ея][^.\n]{0,40}(браузер|chrome|firefox)/.test(text)) add('extension', 8);
    if (topicList.some((t) => /extension|addon|add-on|userscript|^chrome-|^firefox-/.test(t))) add('extension', 5);

    if (/\b(telegram|discord|slack|whatsapp|vk|viber|matrix)[ -]?bot\b|\bbot for (telegram|discord|slack|whatsapp|vk)\b|телеграм[- ]?бот|чат[- ]?бот/.test(text)) add('bot', 8);
    if (topicList.some((t) => /^(telegram|discord|slack|whatsapp|vk|chat)?[- ]?bot$|telegram-bot|discord-bot/.test(t))) add('bot', 5);

    if (/\bcommand[- ]line\b|\bcli\b|\bterminal (app|tool|file manager|browser|client|utility)\b|\bconsole (app|tool|utility)\b|консольн(ая|ой|ую) (утилита|программа)|командн(ая|ой) строк/.test(text)) add('cli', 6);
    if (topicList.some((t) => /^(cli|command-line|terminal|console)$/.test(t))) add('cli', 4);
    if (/[-_]cli$/.test(nameLower)) add('cli', 4);

    if (/\bframework\b|фреймворк/.test(text)) add('framework', 6);
    if (topicList.some((t) => /framework/.test(t))) add('framework', 3);

    if (/\blibrary\b|\bsdk\b|\bpackage for\b|\bmodule for\b|\bclient for\b|библиотек/.test(text)) add('library', 4);
    if (topicList.some((t) => /^(library|sdk|package|module)$/.test(t))) add('library', 3);

    if (/\b(rest|graphql|http|web|api)[ -](api|server|service)\b|\bbackend\b|\bback-end\b|\bapi server\b|\bmicroservices?\b|\bweb server\b|\bserver for\b|бэкенд|серверн(ая|ой) часть/.test(text)) add('server', 5);
    if (topicList.some((t) => /backend|api-server|rest-api|graphql-server|server/.test(t))) add('server', 2);

    if (/\bweb[ -](app|application|service|client|dashboard)\b|\bwebsite\b|\blanding page\b|\bdashboard\b|веб[- ]?(приложени|сервис|сайт)|\bсайт\b/.test(text)) add('webapp', 5);
    if (topicList.some((t) => /^(webapp|website|dashboard|web-app|web-application)$/.test(t))) add('webapp', 2);

    if (/\b(machine learning|deep learning|neural network|llm|large language model|pytorch|tensorflow|data science|ai model|ml model)\b|нейросет|машинное обучение/.test(text)) add('ml', 5);
    if (topicList.some((t) => /machine-learning|deep-learning|llm|pytorch|tensorflow|neural-network/.test(t))) add('ml', 4);

    if (/\b(android|ios|mobile)[ -](app|application)\b|\bflutter app\b|\breact native app\b|мобильн(ое|ого) приложени/.test(text)) add('mobile', 6);
    if (topicList.some((t) => /^(flutter|react-native|android-app|ios-app)$/.test(t))) add('mobile', 3);

    if (/\b(game|gamedev|roguelike|arcade)\b|игр(а|у|ы|овой)/.test(text)) add('game', 4);
    if (topicList.some((t) => /^(game|games|gamedev|game-development)$/.test(t))) add('game', 4);

    if (/\bdotfiles\b|\bconfig(uration)? files\b|набор конфиг|мои конфиги/.test(text)) add('configs', 7);
    if (topicList.some((t) => /^(dotfiles|config|configs|configuration)$/.test(t))) add('configs', 4);

    if (/\btutorial\b|\bcourse\b|\bworkshop\b|\blearning\b|\bexercises\b|учебн|туториал|\bкурс\b/.test(text)) add('tutorial', 3);
    if (topicList.some((t) => /^(tutorial|tutorials|course|learning|exercises)$/.test(t))) add('tutorial', 2);

    const order = ['awesome', 'extension', 'bot', 'cli', 'framework', 'library', 'server', 'webapp', 'ml', 'mobile', 'game', 'configs', 'tutorial'];
    let bestKey = 'project';
    let bestScore = 2;
    for (const key of order) {
      const value = scores[key] || 0;
      if (value > bestScore) {
        bestScore = value;
        bestKey = key;
      }
    }
    return Object.assign({ key: bestKey }, TYPES[bestKey]);
  }

  function extractFeatures(blocks, sections) {
    const listCandidates = [];
    const paraCandidates = [];
    const seen = new Set();

    function addCandidate(target, rawText) {
      let text = String(rawText || '').trim();
      if (!text) return;
      if (/^(see|read|check|visit|follow|watch|view|look at|refer to|подробнее|читайте|смотрите)\s+(the\s+)?(\[|docs?\b|documentation\b|wiki\b|more\b|below\b|above\b|also\b|here\b|https?:)/i.test(text)) return;
      if (/^https?:\/\//i.test(text)) return;
      text = shortenText(text, 1, 130);
      if (text.length < 8) return;
      const norm = text.toLowerCase();
      if (seen.has(norm)) return;
      seen.add(norm);
      target.push(text);
    }

    for (let i = 0; i < sections.length; i++) {
      const heading = sections[i].heading;
      if (!heading) continue;
      const title = heading.text.toLowerCase();
      if (/(\bnew\b|latest|recent|upcoming|release|what'?s new|changelog|history|roadmap|todo|planned|known issues)/i.test(title)) continue;
      if (!/(feature|highlight|why\b|motivation|purpose|use cases?|what .*do|capabilit|возможност|особенност|зачем|цел[ьи]|что умеет|преимуществ)/i.test(title)) continue;
      if (/(comparison|vs\.?\s|benchmark|alternatives?)/i.test(title)) continue;
      const subtree = collectSubtreeBlocks(sections, i);
      for (const block of subtree) {
        if (block.type === 'list') {
          for (const item of block.items) addCandidate(listCandidates, item);
        } else if (block.type === 'paragraph') {
          addCandidate(paraCandidates, block.text);
        }
      }
    }

    let pool = listCandidates;
    if (!pool.length) pool = paraCandidates.slice(0, 3);

    if (!pool.length) {
      let stop = false;
      for (const block of blocks) {
        if (block.type === 'heading') {
          if (block.level >= 2) break;
          continue;
        }
        if (block.type === 'list') {
          for (const item of block.items) {
            addCandidate(pool, item);
            if (pool.length >= 6) {
              stop = true;
              break;
            }
          }
        }
        if (stop) break;
      }
    }

    if (!pool.length) return [];

    const ranked = pool
      .map((text, index) => {
        const words = text.split(/\s+/).length;
        let score = Math.min(words, 12);
        if (text.length < 25) score -= 4;
        if (words < 3) score -= 5;
        if (/^(fast|simple|easy|small|lightweight|secure|modern|free|open[- ]source|быстро|просто|удобно)[.!]?$/i.test(text)) score -= 6;
        return { text, index, score };
      })
      .sort((a, b) => b.score - a.score || a.index - b.index);

    return ranked.slice(0, 3).sort((a, b) => a.index - b.index).map((entry) => entry.text);
  }

  // ---------- run instructions ----------

  const SHELL_LANGS = new Set([
    'bash', 'sh', 'shell', 'zsh', 'console', 'terminal', 'shellsession', 'fish', 'powershell',
    'pwsh', 'ps', 'ps1', 'cmd', 'bat', 'batch', 'dos', 'ksh',
  ]);

  const NON_SHELL_LANGS = new Set([
    'js', 'javascript', 'jsx', 'ts', 'typescript', 'tsx', 'json', 'jsonc', 'json5', 'yaml', 'yml',
    'toml', 'xml', 'html', 'htm', 'css', 'scss', 'sass', 'less', 'py', 'python', 'pycon', 'rb',
    'ruby', 'go', 'rs', 'rust', 'java', 'kotlin', 'kt', 'swift', 'c', 'h', 'cpp', 'c++', 'cc', 'cxx',
    'hpp', 'csharp', 'cs', 'php', 'sql', 'ini', 'env', 'dotenv', 'dockerfile', 'docker', 'makefile',
    'make', 'md', 'markdown', 'diff', 'patch', 'graphql', 'gql', 'vue', 'svelte', 'astro', 'lua', 'r',
    'dart', 'scala', 'clojure', 'ex', 'exs', 'erl', 'hs', 'elm', 'proto', 'tf', 'hcl', 'gradle',
    'groovy', 'properties', 'conf', 'text', 'txt', 'plain', 'plaintext', 'log', 'csv', 'tsv', 'nginx',
    'apache', 'regex', 'http',
  ]);

  const CMD_NAMES = [
    'git', 'npm', 'npx', 'pnpm', 'yarn', 'bun', 'bunx', 'node', 'deno', 'pip', 'pip3', 'pipx',
    'python', 'python3', 'py', 'uv', 'poetry', 'conda', 'mamba', 'micromamba', 'virtualenv',
    'source', 'go', 'cargo', 'rustup', 'docker', 'docker-compose', 'make', 'cmake', 'ninja', 'meson',
    'dotnet', 'mvn', 'mvnw', 'gradle', 'gradlew', 'bundle', 'gem', 'composer', 'php', 'ruby', 'rails',
    'java', 'javac', 'flutter', 'dart', 'pod', 'xcodebuild', 'brew', 'apt', 'apt-get', 'yum', 'dnf',
    'apk', 'pacman', 'choco', 'scoop', 'winget', 'curl', 'wget', 'chmod', 'chown', 'cd', 'pushd',
    'popd', 'mkdir', 'cp', 'mv', 'rm', 'export', 'set', 'echo', 'pre-commit', 'hugo', 'jekyll',
    'mkdocs', 'sphinx-build', 'quartz', 'streamlit', 'gradio', 'jupyter', 'jupyter-lab',
    'jupyter-notebook', 'uvicorn', 'gunicorn', 'flask', 'fastapi', 'django-admin', 'celery',
    'ngrok', 'ssh', 'scp', 'tar', 'unzip', 'ln', 'touch', 'which', 'code', 'bash', 'sh', 'zsh',
    'fish', 'pwsh', 'powershell', 'nvm', 'fnm', 'volta', 'corepack', 'wasm-pack', 'trunk', 'just',
    'task', 'invoke', 'vite', 'next', 'nuxt', 'expo', 'eas', 'ng', 'tsc', 'eslint', 'prettier',
    'husky', 'kubectl', 'helm', 'terraform', 'ansible', 'ansible-playbook', 'psql', 'mysql', 'ollama',
    'torchrun', 'accelerate', 'deepspeed', 'dvc', 'mlflow', 'wandb', 'airflow', 'dbt', 'hexo', 'gh',
    'glab', 'az', 'gcloud', 'aws', 'firebase', 'supabase', 'vercel', 'netlify', 'wrangler', 'railway',
    'flyctl', 'heroku', 'zig', 'sbt', 'lein', 'stack', 'cabal', 'mix', 'rebar3', 'opam', 'dune',
    'swift', 'clang', 'gcc', 'g++', 'bazel', 'turbo', 'nx', 'lerna', 'tsx', 'ts-node', 'nodemon',
    'pm2', 'webpack', 'rollup', 'esbuild', 'parcel', 'storybook', 'playwright', 'cypress', 'gulp',
    'grunt', 'air', 'reflex', 'sqlc', 'buf', 'protoc',
  ];

  const CMD_RE = new RegExp(
    '^(?:[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|\'[^\']*\'|\\S*)\\s+)*' +
      '(?:sudo\\s+)?(?:' +
      CMD_NAMES.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') +
      ')(?=\\s|$|[;|&])',
    'i'
  );

  const OUTPUT_FIRST_WORDS = new Set([
    'added', 'audited', 'booting', 'building', 'built', 'cached', 'changed', 'collecting',
    'compiled', 'compiling', 'created', 'done', 'downloading', 'error', 'example', 'found', 'http',
    'https', 'info', 'installed', 'installing', 'listening', 'loading', 'local', 'localhost',
    'network', 'note', 'now', 'open', 'output', 'packages', 'press', 'ready', 'removed',
    'requirement', 'requirements', 'resolved', 'running', 'server', 'serving', 'starting',
    'success', 'successfully', 'to', 'up', 'usage', 'using', 'version', 'visit', 'waiting',
    'warning', 'watching', '✓', '✔', '➜', 'info', 'succeeded', 'failed',
  ]);

  function normalizeLang(lang) {
    return String(lang || '').toLowerCase().replace(/^\{\.?/, '').replace(/\}$/, '');
  }

  function looksLikeCommandLine(line) {
    if (!line) return false;
    if (CMD_RE.test(line)) return true;
    if (/^(?:\.{1,2}[\\/]|~?\/)[^\s]+/.test(line)) return true;
    if (/^\.\s+\S/.test(line)) return true;
    if (/^(?:Set|Get|New|Start|Stop|Invoke|Install|Enable|Update|Remove|Add|Import|Export|Test|Restart|Clear|Write|Out)-[A-Za-z]+/.test(line)) return true;
    if (/^\$env:[A-Za-z_]+/i.test(line)) return true;
    return false;
  }

  function extractCommandsFromCodeBlock(block) {
    const lang = normalizeLang(block.lang);
    const shellLang = SHELL_LANGS.has(lang);
    if (!shellLang && NON_SHELL_LANGS.has(lang)) return [];

    const lines = String(block.code || '').replace(/\r/g, '').split('\n');
    const strongPromptRe = /^(?:\$|❯|➜)\s+/;
    const caretPromptRe = /^>\s+/;
    const psPromptRe = /^PS\s+[^>]*>\s+/i;
    const nonEmpty = lines.map((line) => line.trim()).filter(Boolean);
    const hasStrongPrompt = nonEmpty.some((line) => strongPromptRe.test(line) || psPromptRe.test(line));
    const onlyCaretPrompts = !hasStrongPrompt && nonEmpty.length > 0 && nonEmpty.every((line) => caretPromptRe.test(line));
    const hasPrompt = hasStrongPrompt || onlyCaretPrompts;
    const promptRe = onlyCaretPrompts ? caretPromptRe : strongPromptRe;
    const commands = [];

    for (const rawLine of lines) {
      let line = rawLine.trim();
      if (!line) continue;

      if (hasPrompt) {
        const match = line.match(promptRe) || line.match(psPromptRe);
        if (!match) continue;
        line = line.slice(match[0].length).trim();
      } else {
        if (caretPromptRe.test(line)) continue;
        line = line.replace(strongPromptRe, '').replace(psPromptRe, '').trim();
      }

      if (!line || line.startsWith('#') || line.startsWith('//')) continue;
      if (/^(?:\.\.\.|…)$/.test(line)) continue;

      if (!shellLang) {
        if (!looksLikeCommandLine(line)) continue;
      } else if (!looksLikeCommandLine(line)) {
        const first = line.split(/\s+/)[0];
        const firstChar = line[0];
        const lowerFirst = first.toLowerCase();
        if (OUTPUT_FIRST_WORDS.has(lowerFirst)) continue;
        if (firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase()) continue;
        if (!/^(?:\.{1,2}[\\/]|~?\/|\/[^\s]+|[a-z_][\w.+-]*)$/.test(first)) continue;
        if (/^(?:v?\d+\.\d+|https?:\/\/)/i.test(line)) continue;
      }

      line = line.replace(/\s+#.*$/, '').trim();
      if (!line) continue;
      if (/^(?:cd|pushd)\s+\.\.?$/.test(line)) continue;
      commands.push(line);
    }

    return commands;
  }

  function dedupeCommands(commands) {
    const out = [];
    const seen = new Set();
    for (const command of commands) {
      const key = command.trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(key);
    }
    return out;
  }

  function isNonRunHeading(text) {
    return /(contribut|licen[cs]e|credits|acknowledg|\bfaq\b|troubleshoot|\btesting\b|\btests?\b|changelog|authors|code of conduct|\bsecurity\b|\bsupport\b|\bcontact\b|developer|hacking|compile|compiling|from source|benchmark|\brelease\b|\bupdate\b|\bupgrad|\bdependenc|\brequirements?\b|\bprerequisites?\b|\bchecksums?\b|\bverif|\bgpg\b|лиценз|контрибьют|тестирован)/i.test(String(text || ''));
  }

  function runHeadingPriority(text) {
    const title = String(text || '').toLowerCase();
    if (isNonRunHeading(title)) return 0;
    if (/\b(quick ?start|getting started|get started|install(ation|ing)?|set ?up|run|running|start|starting|usage|using|запуск|установк|быстрый старт|использовани|как запустить|как установить|начало работы)\b/i.test(title)) return 1;
    if (/\b(build|building|develop(ment)?|local(ly)?|deploy(ment)?|сборк|разработк|деплой)\b/i.test(title)) return 2;
    return 0;
  }

  function collectRunBlocks(sections, index) {
    const baseLevel = sections[index].heading.level;
    const out = sections[index].blocks.slice();
    let skipLevel = null;
    for (let j = index + 1; j < sections.length; j++) {
      const heading = sections[j].heading;
      if (heading.level <= baseLevel) break;
      if (skipLevel !== null) {
        if (heading.level > skipLevel) continue;
        skipLevel = null;
      }
      if (isNonRunHeading(heading.text)) {
        skipLevel = heading.level;
        continue;
      }
      out.push(...sections[j].blocks);
    }
    return out;
  }

  function extractRunCommands(blocks, sections) {
    for (const priority of [1, 2]) {
      const collected = [];
      for (let i = 0; i < sections.length; i++) {
        const heading = sections[i].heading;
        if (!heading || runHeadingPriority(heading.text) !== priority) continue;
        const subtree = collectRunBlocks(sections, i);
        for (const block of subtree) {
          if (block.type !== 'code') continue;
          collected.push(...extractCommandsFromCodeBlock(block));
          if (collected.length >= MAX_COMMANDS * 3) break;
        }
      }
      const commands = dedupeCommands(collected).slice(0, MAX_COMMANDS);
      if (commands.length) return { commands, priority };
    }

    const collected = [];
    for (const section of sections) {
      if (section.heading && section.heading.level > 1) continue;
      for (const block of section.blocks) {
        if (block.type === 'code') collected.push(...extractCommandsFromCodeBlock(block));
      }
    }
    const commands = dedupeCommands(collected).slice(0, MAX_COMMANDS);
    return { commands, priority: commands.length ? 1 : 0 };
  }

  function normalizeTree(tree) {
    const files = [];
    const dirs = [];
    if (tree && Array.isArray(tree.files)) {
      for (const file of tree.files) {
        if (typeof file === 'string' && file) files.push(file.replace(/^\/+/, ''));
      }
    }
    if (tree && Array.isArray(tree.dirs)) {
      for (const dir of tree.dirs) {
        if (typeof dir === 'string' && dir) dirs.push(dir.replace(/^\/+/, '').replace(/\/+$/, ''));
      }
    }
    return { files, dirs };
  }

  const IGNORED_DIRS = /^(examples?|samples?|docs?|documentation|website|demo|demos|fixtures?|tests?|e2e|playground|node_modules|vendor|third[-_]party)$/i;

  function findShallowest(files, basename, maxDepth) {
    const limit = typeof maxDepth === 'number' ? maxDepth : 1;
    const target = basename.toLowerCase();
    let best = null;
    for (const file of files) {
      const parts = file.split('/');
      if (parts[parts.length - 1].toLowerCase() !== target) continue;
      const dirs = parts.slice(0, -1);
      if (dirs.length > limit) continue;
      if (dirs.some((dir) => IGNORED_DIRS.test(dir))) continue;
      if (!best || dirs.length < best.depth) best = { path: file, dir: dirs.join('/'), depth: dirs.length };
    }
    return best;
  }

  function findNotebook(files) {
    return files.find((file) => /\.ipynb$/i.test(file) && !/(^|\/)(\.ipynb_checkpoints|node_modules|site-packages|venv|\.venv)\//i.test(file)) || null;
  }

  function inferRunCommands({ tree, packageJson }) {
    const normalized = normalizeTree(tree);
    const rootFiles = normalized.files.filter((file) => !file.includes('/'));
    const rootSet = new Set(rootFiles.map((file) => file.toLowerCase()));
    const lowerSet = new Set(normalized.files.map((file) => file.toLowerCase()));
    const note = 'Это вывод по файлам репозитория: точные шаги могут отличаться — загляните в README или CONTRIBUTING.';
    const plan = (commands, text, extraNote) => ({
      commands,
      text,
      note: extraNote === undefined ? note : extraNote,
    });

    const composeFile = ['docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml'].find((name) => rootSet.has(name));
    if (composeFile) {
      return plan(['docker compose up --build'], 'В README нет готовых команд, но в проекте есть Docker Compose — скорее всего, запуск такой:');
    }

    const pkg = findShallowest(normalized.files, 'package.json');
    if (pkg) {
      const dir = pkg.dir;
      const hasLocal = (name) => lowerSet.has((dir ? dir + '/' + name : name).toLowerCase());
      const pm = hasLocal('pnpm-lock.yaml') ? 'pnpm' : hasLocal('yarn.lock') ? 'yarn' : hasLocal('bun.lockb') || hasLocal('bun.lock') ? 'bun' : 'npm';
      const install = pm === 'yarn' ? 'yarn install' : pm === 'pnpm' ? 'pnpm install' : pm === 'bun' ? 'bun install' : 'npm install';
      const prefix = dir ? ['cd ' + dir] : [];
      const scripts = packageJson && typeof packageJson === 'object' && packageJson.scripts && typeof packageJson.scripts === 'object' ? packageJson.scripts : null;

      if (scripts) {
        const chosen = ['dev', 'start', 'serve', 'preview'].find((name) => typeof scripts[name] === 'string' && scripts[name].trim());
        if (chosen) {
          const run = pm === 'npm' ? (chosen === 'start' ? 'npm start' : 'npm run ' + chosen) : pm === 'yarn' ? 'yarn ' + chosen : pm === 'pnpm' ? 'pnpm ' + chosen : 'bun run ' + chosen;
          return plan(prefix.concat([install, run]), 'В README нет готовых команд, поэтому собрал запуск по package.json:');
        }
      } else if (!packageJson) {
        return plan(
          prefix.concat([install]),
          'В README нет готовых команд, но проект на Node.js — зависимости ставятся так:',
          'Не удалось прочитать package.json, поэтому точную команду запуска подскажет раздел scripts в нём (обычно npm run dev или npm start).'
        );
      }
    }

    const hasPython = ['requirements.txt', 'pyproject.toml', 'setup.py', 'pipfile', 'poetry.lock', 'uv.lock', 'environment.yml', 'environment.yaml'].some((name) => rootSet.has(name));
    if (hasPython) {
      const commands = [];
      let runner = '';
      let manager = 'pip';
      if (rootSet.has('poetry.lock')) {
        commands.push('poetry install');
        runner = 'poetry run';
        manager = 'poetry';
      } else if (rootSet.has('pipfile')) {
        commands.push('pipenv install');
        runner = 'pipenv run';
        manager = 'pipenv';
      } else if (rootSet.has('uv.lock')) {
        commands.push('uv sync');
        runner = 'uv run';
        manager = 'uv';
      } else {
        if (rootSet.has('requirements.txt')) commands.push('pip install -r requirements.txt');
        if (rootSet.has('pyproject.toml') || rootSet.has('setup.py')) commands.push('pip install -e .');
        if (!commands.length) {
          const condaFile = rootSet.has('environment.yml') ? 'environment.yml' : rootSet.has('environment.yaml') ? 'environment.yaml' : null;
          if (condaFile) {
            commands.push('conda env create -f ' + condaFile);
            manager = 'conda';
          }
        }
      }
      if (!commands.length) commands.push('pip install -r requirements.txt');

      const python = (cmd) => (runner ? runner + ' ' + cmd : cmd);
      let runCmd = null;
      if (rootSet.has('manage.py')) runCmd = python('python manage.py runserver');
      else if (rootSet.has('main.py')) runCmd = python('python main.py');
      else if (rootSet.has('app.py')) runCmd = python('python app.py');
      else if (rootSet.has('bot.py')) runCmd = python('python bot.py');
      else if (rootSet.has('run.py')) runCmd = python('python run.py');
      else if (rootSet.has('server.py')) runCmd = python('python server.py');
      else if (rootSet.has('cli.py')) runCmd = python('python cli.py');
      else {
        const pkgMain = normalized.files.find((file) => {
          const parts = file.split('/');
          return parts.length === 2 && parts[1].toLowerCase() === '__main__.py' && !IGNORED_DIRS.test(parts[0]) && !/^(notebooks?|scripts?)$/i.test(parts[0]);
        });
        if (pkgMain) runCmd = python('python -m ' + pkgMain.split('/')[0]);
      }

      const notebook = findNotebook(normalized.files);
      if (runCmd) return plan(commands.concat([runCmd]), 'В README нет готовых команд, поэтому собрал запуск по файлам проекта:');
      if (notebook) return plan(commands.concat(['jupyter notebook']), 'В README нет готовых команд, но в проекте есть Jupyter-ноутбуки — запустить их можно так:');
      if (manager === 'conda') {
        return plan(commands, 'В README нет готовых команд, но окружение можно собрать через Conda:', 'После создания окружения активируйте его (conda activate <имя>) и запустите нужный скрипт — точной команды в README нет.');
      }
      return plan(commands, 'В README нет готовых команд, но зависимости можно поставить так:', 'Готовой команды запуска в README нет — возможно, проект запускается через entry point или скрипт из папки examples.');
    }

    const notebook = findNotebook(normalized.files);
    if (notebook) {
      return plan(['jupyter notebook'], 'В README нет готовых команд, но в проекте есть Jupyter-ноутбуки — открыть их можно так:', 'Если для ноутбуков нужны библиотеки, установите их по инструкции из README.');
    }

    if (rootSet.has('go.mod')) {
      if (rootSet.has('main.go')) return plan(['go run .'], 'В README нет готовых команд, поэтому собрал запуск по файлам проекта:');
      const cmdMain = normalized.files.find((file) => /^cmd\/[^/]+\/main\.go$/i.test(file));
      if (cmdMain) {
        const cmdName = cmdMain.split('/')[1];
        return plan(['go run ./cmd/' + cmdName], 'В README нет готовых команд, поэтому собрал запуск по файлам проекта:');
      }
    }

    if (rootSet.has('cargo.toml')) {
      if (lowerSet.has('src/main.rs') || normalized.files.some((file) => /^src\/bin\/[^/]+\.rs$/i.test(file))) {
        return plan(['cargo run'], 'В README нет готовых команд, поэтому собрал запуск по файлам проекта:');
      }
    }

    if (rootSet.has('makefile') || rootSet.has('gnumakefile')) {
      return plan(['make'], 'В README нет готовых команд, но в проекте есть Makefile — обычно сборка и запуск начинаются так:');
    }

    if (rootSet.has('index.html')) {
      return { commands: [], text: 'В README нет инструкции по запуску. Похоже, это статическая страница: просто откройте index.html в браузере.', note: '' };
    }

    return null;
  }

  function needsPackageJsonFor(readme, tree) {
    const blocks = parseMarkdown(readme || '');
    const sections = splitSections(blocks);
    if (extractRunCommands(blocks, sections).commands.length) return null;
    const normalized = normalizeTree(tree);
    const rootSet = new Set(normalized.files.filter((file) => !file.includes('/')).map((file) => file.toLowerCase()));
    if (['docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml'].some((name) => rootSet.has(name))) return null;
    const pkg = findShallowest(normalized.files, 'package.json');
    return pkg ? pkg.path : null;
  }

  // ---------- public API ----------

  function buildExplanation(input) {
    const options = input || {};
    const repo = options.repo || {};
    const owner = repo.owner || '';
    const name = repo.name || repo.repo || 'repo';
    const tree = normalizeTree(options.tree);
    const readme = typeof options.readme === 'string' ? options.readme.slice(0, MAX_README_CHARS) : '';
    const blocks = parseMarkdown(readme);
    const sections = splitSections(blocks);

    const description = cleanInline(repo.description || '');
    const introRaw = pickIntro(blocks);
    const intro = introRaw ? shortenText(introRaw, 2, 300) : '';
    const topics = Array.isArray(repo.topics) ? repo.topics.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim()) : [];
    const language = typeof repo.language === 'string' && repo.language.trim() ? repo.language.trim() : null;
    const type = detectType({ name, description, intro, topics });
    const lead = description || intro;

    const whatParts = [`${name} — это ${type.label}.`];
    if (lead) whatParts.push(`Описание от автора: ${wrapQuote(shortenText(lead, 2, 320))}`);
    if (language) whatParts.push(`Основной язык — ${language}.`);
    if (!lead) {
      const fileCount = tree.files.length;
      const topDirs = tree.dirs
        .filter((dir) => !dir.includes('/') && !dir.startsWith('.') && !/^(node_modules|vendor|dist|build)$/i.test(dir))
        .slice(0, 4);
      const stats = fileCount
        ? `В репозитории ${fileCount} ${pluralRu(fileCount, ['файл', 'файла', 'файлов'])}${topDirs.length ? `, основные папки — ${topDirs.join(', ')}` : ''}.`
        : '';
      whatParts.push(stats ? `Подробного описания нет — ${stats.charAt(0).toLowerCase()}${stats.slice(1)}` : 'Подробного описания нет: README пустой или отсутствует.');
    }
    const whatText = whatParts.join(' ').replace(/\s+/g, ' ').trim();

    const features = type.key === 'awesome' || type.key === 'configs' ? [] : extractFeatures(blocks, sections);
    let whyText;
    if (features.length) {
      whyText = type.key === 'project' ? 'Судя по README, проект умеет вот что:' : type.benefit;
    } else if (type.key === 'project') {
      whyText = lead
        ? 'Судя по описанию выше, у проекта есть конкретная задача. Отдельного списка возможностей в README нет — детали стоит смотреть в коде и примерах.'
        : 'В README мало подробностей: нет ни описания, ни списка возможностей. Стоит заглянуть в код и примеры.';
    } else {
      whyText = type.benefit;
    }

    let how;
    if (type.key === 'awesome' || type.key === 'configs') {
      how = { text: type.noRun, commands: [], note: '' };
    } else {
      const extracted = extractRunCommands(blocks, sections);
      if (extracted.commands.length) {
        how = {
          text: extracted.priority === 2 ? 'В README есть инструкция по сборке или локальному запуску — вот команды:' : 'В README есть готовая инструкция — вот команды:',
          commands: extracted.commands,
          note: '',
        };
      } else {
        const inferred = inferRunCommands({ tree, packageJson: options.packageJson || null });
        how = inferred && (inferred.commands.length || inferred.text) ? inferred : { text: type.noRun, commands: [], note: '' };
      }
    }

    const meta = {
      owner: owner || null,
      name,
      fullName: owner ? `${owner}/${name}` : name,
      language,
      stars: typeof repo.stars === 'number' && Number.isFinite(repo.stars) ? repo.stars : null,
      license: typeof repo.license === 'string' && repo.license && repo.license !== 'NOASSERTION' ? repo.license : null,
      topics: topics.slice(0, 6),
      htmlUrl: repo.htmlUrl || (owner ? `https://github.com/${owner}/${name}` : null),
      archived: Boolean(repo.archived),
    };

    return {
      version: 1,
      type: type.key,
      meta,
      points: {
        what: whatText,
        why: { text: whyText, bullets: features },
        how,
      },
    };
  }

  return {
    parseRepoFromUrl,
    parseMarkdown,
    buildExplanation,
    extractRunCommands,
    extractFeatures,
    needsPackageJsonFor,
    inferRunCommands,
    detectType,
    cleanInline,
    ensureSentenceEnd,
    TYPES,
  };
});
