(function () {
  'use strict';

  const Core = globalThis.RepoExplainerCore;
  if (!Core || globalThis.__repoExplainerLoaded) return;
  globalThis.__repoExplainerLoaded = true;

  const CACHE_PREFIX = 'repo-explainer:v1:';
  const CACHE_TTL = 30 * 60 * 1000;
  const MAX_README_CHARS = 400000;
  const TOKEN_STORAGE_KEY = 'githubPersonalAccessToken';
  const HEADER_SELECTOR = '[data-testid="repo-header-actions"], ul.pagehead-actions';
  const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif';

  const ICON_TRIGGER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><path d="M8.5 10.5h7"/><path d="M8.5 14h4.5"/></svg>';
  const ICON_SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2c.62 4.08 2.72 6.18 6.8 6.8-4.08.62-6.18 2.72-6.8 6.8-.62-4.08-2.72-6.18-6.8-6.8 4.08-.62 6.18-2.72 6.8-6.8Z"/><path d="M19 14.6c.32 2 1.4 3.08 3.4 3.4-2 .32-3.08 1.4-3.4 3.4-.32-2-1.4-3.08-3.4-3.4 2-.32 3.08-1.4 3.4-3.4Z" opacity=".88"/><path d="M5.4 15.6c.26 1.56 1.04 2.34 2.6 2.6-1.56.26-2.34 1.04-2.6 2.6-.26-1.56-1.04-2.34-2.6-2.6 1.56-.26 2.34-1.04 2.6-2.6Z" opacity=".88"/></svg>';
  const ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg>';
  const ICON_KEY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8.7-8.7 2 2-2 2 1.5 1.5-2 2-1.5-1.5-3.9 3.9"/></svg>';
  const ICON_ALERT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/></svg>';
  const ICON_STAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.6 2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.44 6.19 20.5 7.3 14.03 2.6 9.45l6.5-.95L12 2.6Z"/></svg>';
  const ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const ICON_REFRESH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.9-3.9L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.9 3.9L20 15"/><path d="M20 20v-5h-5"/></svg>';

  const TRIGGER_CSS = `
    :host { display: inline-flex; align-items: center; margin: 0; padding: 0; vertical-align: middle; }
    :host([data-variant="fab"]) { display: block; }
    .trigger {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      height: 28px; margin: 0; padding: 0 11px; box-sizing: border-box;
      border: 0; border-radius: 6px;
      background: linear-gradient(135deg, #5b5bd6 0%, #7c3aed 100%);
      color: #fff; font-family: ${FONT_STACK}; font-size: 12px; font-weight: 600;
      line-height: 1; letter-spacing: 0; white-space: nowrap; text-decoration: none;
      cursor: pointer; -webkit-font-smoothing: antialiased;
      box-shadow: 0 1px 0 rgba(27, 31, 36, .12), inset 0 1px 0 rgba(255, 255, 255, .16);
      transition: filter .15s ease, transform .15s ease, box-shadow .15s ease;
    }
    .trigger:hover { filter: brightness(1.08); }
    .trigger:active { transform: translateY(1px); }
    .trigger:focus-visible { outline: 2px solid #8b8bff; outline-offset: 2px; }
    .trigger svg { width: 14px; height: 14px; flex: none; display: block; }
    :host([data-variant="fab"]) .trigger {
      height: 44px; padding: 0 18px; gap: 8px; border-radius: 999px; font-size: 14px;
      box-shadow: 0 10px 26px rgba(79, 70, 229, .38), 0 2px 6px rgba(15, 23, 42, .22), inset 0 1px 0 rgba(255, 255, 255, .18);
    }
    :host([data-variant="fab"]) .trigger:hover {
      filter: brightness(1.07);
      box-shadow: 0 12px 30px rgba(79, 70, 229, .46), 0 2px 6px rgba(15, 23, 42, .24), inset 0 1px 0 rgba(255, 255, 255, .18);
    }
    :host([data-variant="fab"]) .trigger svg { width: 18px; height: 18px; }
    @media (prefers-reduced-motion: reduce) { .trigger { transition: none; } }
  `;

  const TRIGGER_BUTTON_HTML = `<button type="button" class="trigger" aria-haspopup="dialog" title="Объяснить репозиторий в трёх пунктах">${ICON_TRIGGER}<span>Объясни по-человечески</span></button>`;

  const MODAL_TEMPLATE = `
    <div class="overlay" hidden>
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="re-title" tabindex="-1">
        <header class="modal-head">
          <div class="brand" aria-hidden="true">${ICON_SPARK}</div>
          <div class="head-text">
            <h2 id="re-title">Объясни по-человечески</h2>
            <a class="repo-link" data-ref="repoLink" target="_blank" rel="noopener noreferrer"></a>
          </div>
          <button type="button" class="token-open-btn" data-ref="tokenSettingsBtn" aria-label="Настройки токена GitHub" aria-controls="re-token-settings" aria-expanded="false" title="Настроить токен GitHub">${ICON_KEY}<span>Токен</span></button>
          <button type="button" class="icon-btn" data-ref="closeBtn" aria-label="Закрыть" title="Закрыть (Esc)">${ICON_CLOSE}</button>
        </header>
        <div class="modal-body" data-ref="body" tabindex="-1">
          <section class="token-settings" id="re-token-settings" data-ref="tokenSettings" aria-labelledby="token-title" hidden>
            <button type="button" class="settings-back text-btn" data-ref="settingsBackBtn">← Назад</button>
            <h3 class="token-title" id="token-title">Подключить GitHub</h3>
            <p class="token-intro">Токен увеличивает лимит запросов и позволяет читать приватные репозитории, к которым у вас есть доступ.</p>
            <ol class="token-steps">
              <li>Откройте <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">страницу создания токена GitHub</a> и выберите <strong>Fine-grained token</strong>.</li>
              <li>Для приватных репозиториев выберите только нужные репозитории и разрешение <strong>Contents: Read-only</strong>. Для публичных обычно достаточно настроек по умолчанию.</li>
              <li>Создайте токен, скопируйте его и вставьте в поле ниже. GitHub показывает токен только один раз.</li>
            </ol>
            <label class="token-label" for="re-token-input">Токен доступа</label>
            <input class="token-input" id="re-token-input" data-ref="tokenInput" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-describedby="token-safety">
            <div class="token-actions">
              <button type="button" class="primary-btn token-save-btn" data-ref="saveTokenBtn">Сохранить и повторить</button>
              <button type="button" class="text-btn token-remove-btn" data-ref="removeTokenBtn" hidden>Удалить токен</button>
            </div>
            <p class="token-status" data-ref="tokenStatus" role="status" aria-live="polite"></p>
            <p class="token-safety" id="token-safety">Токен хранится в этом браузере и отправляется только на api.github.com. Не отправляйте его другим людям.</p>
          </section>
          <div class="state state-loading" data-ref="loading" role="status">
            <div class="loading-head">
              <div class="spinner" aria-hidden="true"></div>
              <div>
                <div class="loading-title">Читаю README и структуру файлов…</div>
                <div class="loading-sub">Обычно это занимает пару секунд</div>
              </div>
            </div>
            <div class="skeleton" aria-hidden="true">
              <div class="sk-line sk-title"></div>
              <div class="sk-line"></div>
              <div class="sk-line" style="width: 86%"></div>
              <div class="sk-line" style="width: 64%"></div>
            </div>
            <div class="skeleton" aria-hidden="true">
              <div class="sk-line sk-title"></div>
              <div class="sk-line"></div>
              <div class="sk-line" style="width: 78%"></div>
            </div>
            <div class="skeleton" aria-hidden="true">
              <div class="sk-line sk-title"></div>
              <div class="sk-line"></div>
              <div class="sk-line" style="width: 70%"></div>
            </div>
          </div>
          <div class="state state-error" data-ref="error" hidden>
            <div class="error-badge" aria-hidden="true">${ICON_ALERT}</div>
            <h3 class="error-title">Не получилось объяснить</h3>
            <p class="error-text" data-ref="errorText"></p>
            <button type="button" class="primary-btn" data-ref="retryBtn">${ICON_REFRESH}<span>Попробовать снова</span></button>
          </div>
          <div class="state state-result" data-ref="result" hidden>
            <div class="meta-row" data-ref="metaRow" hidden></div>
            <div class="points">
              <article class="point">
                <div class="point-num" aria-hidden="true">1</div>
                <div class="point-main">
                  <h3>Что это</h3>
                  <p class="point-text" data-ref="whatText"></p>
                </div>
              </article>
              <article class="point">
                <div class="point-num" aria-hidden="true">2</div>
                <div class="point-main">
                  <h3>Зачем нужно</h3>
                  <p class="point-text" data-ref="whyText"></p>
                  <ul class="point-list" data-ref="whyList" hidden></ul>
                </div>
              </article>
              <article class="point">
                <div class="point-num" aria-hidden="true">3</div>
                <div class="point-main">
                  <h3>Как запустить</h3>
                  <p class="point-text" data-ref="howText"></p>
                  <div class="cmd-box" data-ref="cmdBox" hidden>
                    <div class="cmd-head">
                      <span class="cmd-title"><span class="cmd-dots" aria-hidden="true"><i></i><i></i><i></i></span>Команды</span>
                      <button type="button" class="copy-btn" data-ref="copyBtn" aria-label="Скопировать команды">${ICON_COPY}<span data-ref="copyLabel">Копировать</span></button>
                    </div>
                    <div class="cmd-lines" data-ref="cmdLines"></div>
                  </div>
                  <p class="point-note" data-ref="howNote" hidden></p>
                </div>
              </article>
            </div>
          </div>
        </div>
        <footer class="modal-foot">
          <span class="source-note">README + структура файлов · без ИИ</span>
          <button type="button" class="text-btn" data-ref="rereadBtn" title="Запросить данные заново">${ICON_REFRESH}<span>Перечитать</span></button>
        </footer>
      </section>
    </div>
  `;

  const MODAL_CSS = `
    :host {
      --re-accent: #5b5bd6;
      --re-accent-2: #7c3aed;
      --re-ring: #6366f1;
      --re-bg: #ffffff;
      --re-bg-soft: #f6f8fa;
      --re-border: #d8dee4;
      --re-border-soft: #e6eaef;
      --re-text: #1f2328;
      --re-muted: #5c6670;
      --re-chip-bg: #eef2f6;
      --re-shadow: 0 28px 70px rgba(15, 23, 42, .3), 0 4px 14px rgba(15, 23, 42, .12);
      position: fixed; inset: 0; z-index: 2147483640; pointer-events: none;
      font-family: ${FONT_STACK}; font-size: 14px; line-height: 1.5; color-scheme: light;
    }
    :host(.theme-dark) {
      --re-accent: #818cf8;
      --re-accent-2: #a78bfa;
      --re-ring: #818cf8;
      --re-bg: #161b22;
      --re-bg-soft: #1c2129;
      --re-border: #30363d;
      --re-border-soft: #282e36;
      --re-text: #e6edf3;
      --re-muted: #9aa4b2;
      --re-chip-bg: #21262d;
      --re-shadow: 0 28px 70px rgba(0, 0, 0, .62), 0 4px 14px rgba(0, 0, 0, .4);
      color-scheme: dark;
    }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }

    .overlay {
      position: fixed; inset: 0; z-index: 1; display: flex; align-items: center; justify-content: center;
      padding: 20px; overflow-y: auto; pointer-events: auto;
      background: rgba(8, 12, 22, .55);
      -webkit-backdrop-filter: blur(5px) saturate(1.1); backdrop-filter: blur(5px) saturate(1.1);
      animation: re-fade .16s ease-out;
    }
    .modal {
      width: min(640px, 100%); max-height: min(90vh, 860px); display: flex; flex-direction: column;
      overflow: hidden; background: var(--re-bg); color: var(--re-text);
      border: 1px solid var(--re-border); border-radius: 18px; box-shadow: var(--re-shadow); outline: none;
      animation: re-pop .2s cubic-bezier(.2, .8, .2, 1);
    }
    .modal-head {
      flex: none; display: flex; align-items: center; gap: 12px;
      padding: 18px 20px 16px; border-bottom: 1px solid var(--re-border-soft);
    }
    .brand {
      flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 12px;
      color: #fff; background: linear-gradient(135deg, #5b5bd6 0%, #8b5cf6 100%);
      box-shadow: 0 6px 16px rgba(91, 91, 214, .32);
    }
    .brand svg { width: 22px; height: 22px; display: block; }
    .head-text { flex: 1 1 auto; min-width: 0; }
    .head-text h2 {
      margin: 0; padding: 0; border: 0; font-size: 16px; line-height: 1.3; font-weight: 700;
      letter-spacing: -.01em; color: var(--re-text);
    }
    .repo-link {
      display: block; max-width: 100%; margin-top: 2px; overflow: hidden; text-overflow: ellipsis;
      white-space: nowrap; font-size: 13px; line-height: 1.4; color: var(--re-muted); text-decoration: none;
    }
    .repo-link:hover { color: var(--re-accent-2); text-decoration: underline; }
    .icon-btn {
      flex: none; width: 34px; height: 34px; display: grid; place-items: center; padding: 0;
      border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--re-muted);
      cursor: pointer; transition: background .15s ease, color .15s ease;
    }
    .icon-btn:hover { background: var(--re-bg-soft); color: var(--re-text); }
    .icon-btn svg { width: 18px; height: 18px; display: block; }
    .token-open-btn {
      flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px;
      padding: 0 10px; border: 1px solid var(--re-border); border-radius: 9px; background: var(--re-bg-soft);
      color: var(--re-text); font-family: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
      transition: background .15s ease, border-color .15s ease, color .15s ease;
    }
    .token-open-btn:hover { border-color: var(--re-accent); color: var(--re-accent-2); }
    .token-open-btn svg { width: 15px; height: 15px; display: block; }
    .token-settings { max-width: 520px; margin: 0 auto; }
    .settings-back { margin: -2px 0 12px -7px; }
    .token-title { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: var(--re-text); }
    .token-intro { margin: 8px 0 12px; font-size: 14px; line-height: 1.5; color: var(--re-muted); }
    .token-steps { display: flex; flex-direction: column; gap: 8px; margin: 0 0 18px; padding-left: 22px; color: var(--re-text); }
    .token-steps li { padding-left: 2px; font-size: 13.5px; line-height: 1.5; }
    .token-steps a { color: var(--re-accent-2); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
    .token-label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 650; color: var(--re-text); }
    .token-input {
      display: block; box-sizing: border-box; width: 100%; height: 42px; padding: 0 12px;
      border: 1px solid var(--re-border); border-radius: 9px; background: var(--re-bg); color: var(--re-text);
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace; font-size: 13px;
      outline: none; transition: border-color .15s ease, box-shadow .15s ease;
    }
    .token-input::placeholder { color: var(--re-muted); opacity: .75; }
    .token-input:focus { border-color: var(--re-ring); box-shadow: 0 0 0 3px rgba(99, 102, 241, .2); }
    .token-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 12px; }
    .token-save-btn { margin-top: 0; }
    .token-remove-btn { color: #e5534b; }
    .token-status { min-height: 1.4em; margin: 10px 0 0; font-size: 13px; line-height: 1.45; color: var(--re-muted); }
    .token-safety { margin: 8px 0 0; padding: 10px 12px; border: 1px solid var(--re-border-soft); border-radius: 10px; background: var(--re-bg-soft); font-size: 12px; line-height: 1.5; color: var(--re-muted); overflow-wrap: anywhere; }
    .modal-body {
      flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
      padding: 18px 20px 20px; scrollbar-width: thin; scrollbar-color: var(--re-border) transparent;
    }
    .modal-body:focus { outline: none; }
    .modal-body::-webkit-scrollbar { width: 10px; }
    .modal-body::-webkit-scrollbar-thumb { background: var(--re-border); border-radius: 999px; border: 3px solid var(--re-bg); }

    .state-loading { display: flex; flex-direction: column; gap: 14px; padding: 2px 0; }
    .loading-head { display: flex; align-items: center; gap: 12px; margin-bottom: 2px; }
    .spinner {
      flex: none; width: 22px; height: 22px; border-radius: 50%;
      border: 3px solid var(--re-border); border-top-color: var(--re-accent);
      animation: re-spin .8s linear infinite;
    }
    .loading-title { font-size: 14px; font-weight: 600; line-height: 1.35; color: var(--re-text); }
    .loading-sub { margin-top: 2px; font-size: 12.5px; line-height: 1.35; color: var(--re-muted); }
    .skeleton { padding: 16px; border: 1px solid var(--re-border-soft); border-radius: 14px; background: var(--re-bg-soft); }
    .sk-line {
      height: 10px; margin-top: 10px; border-radius: 6px;
      background: linear-gradient(90deg, var(--re-border-soft) 25%, var(--re-border) 37%, var(--re-border-soft) 63%);
      background-size: 400% 100%; animation: re-shimmer 1.4s ease infinite;
    }
    .sk-line:first-child { margin-top: 0; }
    .sk-title { width: 34%; height: 13px; margin-bottom: 2px; }

    .state-error { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 26px 8px 16px; text-align: center; }
    .error-badge {
      width: 48px; height: 48px; display: grid; place-items: center; margin-bottom: 8px;
      border-radius: 14px; background: rgba(239, 68, 68, .12); color: #e5534b;
    }
    .error-badge svg { width: 24px; height: 24px; display: block; }
    .error-title { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.35; color: var(--re-text); }
    .error-text { max-width: 430px; margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--re-muted); }
    .primary-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      height: 36px; margin-top: 12px; padding: 0 15px; border: 1px solid transparent; border-radius: 9px;
      background: linear-gradient(135deg, #5b5bd6 0%, #7c3aed 100%); color: #fff; font-family: inherit;
      font-size: 13px; font-weight: 600; line-height: 1; cursor: pointer;
      box-shadow: 0 4px 12px rgba(91, 91, 214, .28); transition: filter .15s ease, transform .15s ease;
    }
    .primary-btn:hover { filter: brightness(1.08); }
    .primary-btn:active { transform: translateY(1px); }
    .primary-btn svg { width: 15px; height: 15px; display: block; }

    .meta-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .chip {
      display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 3px 9px;
      border: 1px solid var(--re-border-soft); border-radius: 999px; background: var(--re-chip-bg);
      color: var(--re-muted); font-size: 12px; line-height: 1.4; white-space: nowrap;
    }
    .chip-accent { color: var(--re-accent-2); background: rgba(124, 58, 237, .09); border-color: rgba(124, 58, 237, .2); }
    .chip-icon { display: inline-flex; flex: none; }
    .chip-icon svg { width: 12px; height: 12px; display: block; }
    .chip-label { overflow: hidden; text-overflow: ellipsis; }

    .points { display: flex; flex-direction: column; gap: 12px; }
    .point {
      display: flex; gap: 13px; padding: 15px 16px;
      border: 1px solid var(--re-border-soft); border-radius: 14px; background: var(--re-bg-soft);
    }
    .point-num {
      flex: none; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 8px;
      color: #fff; font-size: 13px; font-weight: 700; line-height: 1;
      background: linear-gradient(135deg, #5b5bd6 0%, #8b5cf6 100%);
      box-shadow: 0 3px 8px rgba(91, 91, 214, .25);
    }
    .point-main { flex: 1 1 auto; min-width: 0; }
    .point h3 { margin: 2px 0 0; padding: 0; border: 0; font-size: 14px; font-weight: 700; line-height: 1.3; color: var(--re-text); }
    .point-text { margin: 6px 0 0; font-size: 14px; line-height: 1.55; color: var(--re-text); overflow-wrap: anywhere; }
    .point-list { display: flex; flex-direction: column; gap: 6px; margin: 9px 0 0; padding: 0; list-style: none; }
    .point-list li { position: relative; padding-left: 16px; font-size: 13.5px; line-height: 1.5; color: var(--re-text); overflow-wrap: anywhere; }
    .point-list li::before {
      content: ""; position: absolute; left: 2px; top: 8px; width: 6px; height: 6px; border-radius: 50%;
      background: var(--re-accent); box-shadow: 0 0 0 3px rgba(99, 102, 241, .14);
    }
    .point-note { margin: 9px 0 0; font-size: 12.5px; line-height: 1.5; color: var(--re-muted); }

    .cmd-box { margin-top: 10px; overflow: hidden; border: 1px solid #262c36; border-radius: 12px; background: #0d1117; }
    .cmd-head {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 7px 8px 7px 12px; border-bottom: 1px solid #262c36; background: #161b22;
    }
    .cmd-title {
      display: inline-flex; align-items: center; gap: 7px; color: #8b949e; font-size: 11.5px;
      font-weight: 600; line-height: 1.3; letter-spacing: .04em; text-transform: uppercase; white-space: nowrap;
    }
    .cmd-dots { display: inline-flex; gap: 5px; }
    .cmd-dots i { display: block; width: 8px; height: 8px; border-radius: 50%; background: #ff5f57; }
    .cmd-dots i:nth-child(2) { background: #febc2e; }
    .cmd-dots i:nth-child(3) { background: #28c840; }
    .copy-btn {
      display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px;
      border: 1px solid #30363d; border-radius: 7px; background: #21262d; color: #c9d1d9;
      font-family: inherit; font-size: 12px; font-weight: 600; line-height: 1.3; cursor: pointer; white-space: nowrap;
      transition: background .15s ease, color .15s ease, border-color .15s ease;
    }
    .copy-btn:hover { background: #30363d; color: #f0f6fc; }
    .copy-btn.copied { color: #3fb950; border-color: rgba(63, 185, 80, .45); }
    .copy-btn svg { width: 13px; height: 13px; display: block; }
    .cmd-lines {
      display: flex; flex-direction: column; gap: 4px; padding: 10px 12px 11px;
      overflow-x: auto; scrollbar-width: thin; scrollbar-color: #30363d transparent;
    }
    .cmd-line {
      display: flex; align-items: baseline; gap: 8px; white-space: pre;
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
      font-size: 12.5px; line-height: 1.55;
    }
    .cmd-prompt { flex: none; color: #a78bfa; font-weight: 700; user-select: none; -webkit-user-select: none; }
    .cmd-line code {
      margin: 0; padding: 0; border: 0; background: transparent; color: #e6edf3;
      font-family: inherit; font-size: inherit; line-height: inherit; white-space: pre;
    }

    .modal-foot {
      flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 20px; border-top: 1px solid var(--re-border-soft); background: var(--re-bg);
    }
    .source-note { font-size: 11.5px; line-height: 1.4; color: var(--re-muted); }
    .text-btn {
      flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 5px 7px;
      border: 0; border-radius: 7px; background: transparent; color: var(--re-muted);
      font-family: inherit; font-size: 12px; font-weight: 600; line-height: 1.3; cursor: pointer;
      transition: background .15s ease, color .15s ease;
    }
    .text-btn:hover:not(:disabled) { background: var(--re-bg-soft); color: var(--re-text); }
    .text-btn:disabled { opacity: .45; cursor: default; }
    .text-btn svg { width: 13px; height: 13px; display: block; }

    .icon-btn:focus-visible, .token-open-btn:focus-visible, .token-input:focus-visible, .copy-btn:focus-visible, .primary-btn:focus-visible, .text-btn:focus-visible, .repo-link:focus-visible {
      outline: 2px solid var(--re-ring); outline-offset: 2px;
    }

    @keyframes re-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes re-pop { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes re-sheet { from { opacity: .7; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes re-spin { to { transform: rotate(360deg); } }
    @keyframes re-shimmer { 0% { background-position: 100% 0; } 100% { background-position: 0 0; } }

    @media (max-width: 600px) {
      .overlay { align-items: flex-end; padding: 0; }
      .modal { width: 100%; max-height: 92vh; border-radius: 18px 18px 0 0; border-bottom: 0; animation: re-sheet .22s cubic-bezier(.2, .8, .2, 1); }
      .modal-head { padding: 14px 16px 12px; }
      .modal-body { padding: 14px 16px 16px; }
      .modal-foot { padding: 9px 16px calc(9px + env(safe-area-inset-bottom, 0px)); }
      .brand { width: 36px; height: 36px; border-radius: 11px; }
      .head-text h2 { font-size: 15px; }
      .token-open-btn { width: 36px; padding: 0; }
      .token-open-btn span { display: none; }
      .point { padding: 13px 13px; gap: 11px; }
      .source-note { font-size: 11px; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
    }
  `;

  class ExplainerError extends Error {
    constructor(message, kind) {
      super(message);
      this.name = 'ExplainerError';
      this.kind = kind || 'error';
    }
  }

  let currentKey = null;
  let headerTrigger = null;
  let fabTrigger = null;
  let ensureTimer = null;
  let resizeTimer = null;
  let modalHost = null;
  let refs = null;
  let previouslyFocused = null;
  let requestSeq = 0;
  let abortController = null;
  let scrollLocked = false;
  let previousBodyOverflow = '';
  let lastCommands = [];
  let copyTimer = null;
  let currentView = 'loading';
  let state = { key: null, status: 'idle', result: null };

  // ---------- helpers ----------

  function cacheKey(repo) {
    return (repo.owner + '/' + repo.repo).toLowerCase();
  }

  function getExtensionStorage() {
    const extensionApi = globalThis.browser || globalThis.chrome;
    return extensionApi && extensionApi.storage && extensionApi.storage.local;
  }

  async function readSavedGithubToken() {
    try {
      const storage = getExtensionStorage();
      if (!storage) return '';
      const values = await storage.get(TOKEN_STORAGE_KEY);
      const token = values && values[TOKEN_STORAGE_KEY];
      return typeof token === 'string' ? token.trim() : '';
    } catch (err) {
      return '';
    }
  }

  async function writeSavedGithubToken(token) {
    const storage = getExtensionStorage();
    if (!storage) throw new Error('Хранилище расширения недоступно. Перезагрузите расширение и попробуйте снова.');
    await storage.set({ [TOKEN_STORAGE_KEY]: token });
  }

  async function removeSavedGithubToken() {
    const storage = getExtensionStorage();
    if (!storage) throw new Error('Хранилище расширения недоступно. Перезагрузите расширение и попробуйте снова.');
    await storage.remove(TOKEN_STORAGE_KEY);
  }

  function isAbortError(err) {
    return Boolean(err) && (err.name === 'AbortError' || err.code === 20);
  }

  function readCache(key) {
    try {
      const raw = sessionStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      const entry = JSON.parse(raw);
      if (!entry || entry.v !== 1 || typeof entry.ts !== 'number' || !entry.data || entry.data.version !== 1) {
        sessionStorage.removeItem(CACHE_PREFIX + key);
        return null;
      }
      if (Date.now() - entry.ts > CACHE_TTL) {
        sessionStorage.removeItem(CACHE_PREFIX + key);
        return null;
      }
      return entry.data;
    } catch (err) {
      return null;
    }
  }

  function writeCache(key, data) {
    try {
      sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ v: 1, ts: Date.now(), data }));
    } catch (err) {
      // Storage can be unavailable or full; the explanation still works without cache.
    }
  }

  function isDarkTheme() {
    try {
      const root = document.documentElement;
      const mode = String(root.getAttribute('data-color-mode') || '').toLowerCase();
      if (mode === 'dark') return true;
      if (mode === 'light') return false;
      return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    } catch (err) {
      return false;
    }
  }

  function formatCompact(value) {
    try {
      return new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
    } catch (err) {
      return String(value);
    }
  }

  function parseStaticHtml(html) {
    const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
    return Array.from(doc.body.childNodes);
  }

  function createStyleSheet(css) {
    const style = document.createElement('style');
    style.textContent = css;
    return style;
  }

  function isModalOpen() {
    return Boolean(refs && refs.overlay && !refs.overlay.hidden);
  }

  // ---------- triggers ----------

  function createTrigger(variant) {
    const wrapper = document.createElement(variant === 'header' ? 'li' : 'div');
    wrapper.setAttribute('data-repo-explainer', 'trigger');
    if (variant === 'header') {
      wrapper.style.cssText = 'list-style:none;display:inline-flex;align-items:center;margin:0;padding:0;';
    } else {
      wrapper.setAttribute('data-variant', 'fab');
      wrapper.style.cssText = 'position:fixed;right:clamp(12px, 1.5vw, 20px);bottom:clamp(12px, 1.5vw, 20px);z-index:2147483600;display:block;line-height:0;';
    }
    const host = document.createElement('span');
    host.setAttribute('data-repo-explainer-host', variant);
    if (variant === 'fab') host.setAttribute('data-variant', 'fab');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(createStyleSheet(TRIGGER_CSS), ...parseStaticHtml(TRIGGER_BUTTON_HTML));
    const button = shadow.querySelector('button');
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openModal();
    });
    wrapper.appendChild(host);
    return wrapper;
  }

  function removeHeaderTrigger() {
    if (headerTrigger) {
      headerTrigger.remove();
      headerTrigger = null;
    }
  }

  function removeFabTrigger() {
    if (fabTrigger) {
      fabTrigger.remove();
      fabTrigger = null;
    }
  }

  function removeTriggers() {
    removeHeaderTrigger();
    removeFabTrigger();
  }

  function findHeader() {
    const lists = document.querySelectorAll(HEADER_SELECTOR);
    for (const list of lists) {
      if (list.getClientRects().length > 0) return list;
    }
    return null;
  }

  function ensureTrigger() {
    const repo = Core.parseRepoFromUrl(location.href);
    const key = repo ? cacheKey(repo) : null;

    if (key !== currentKey) {
      currentKey = key;
      requestSeq++;
      if (abortController) {
        abortController.abort();
        abortController = null;
      }
      if (isModalOpen()) closeModal();
      state = { key: null, status: 'idle', result: null };
    }

    if (!repo) {
      removeTriggers();
      return;
    }

    const header = findHeader();
    if (header) {
      if (headerTrigger && headerTrigger.isConnected && headerTrigger.parentNode === header) {
        removeFabTrigger();
        return;
      }
      removeTriggers();
      headerTrigger = createTrigger('header');
      header.appendChild(headerTrigger);
      return;
    }

    if (headerTrigger) removeHeaderTrigger();
    if (fabTrigger && fabTrigger.isConnected) return;
    fabTrigger = createTrigger('fab');
    document.documentElement.appendChild(fabTrigger);
  }

  function scheduleEnsure(delay) {
    if (ensureTimer) return;
    ensureTimer = setTimeout(() => {
      ensureTimer = null;
      ensureTrigger();
    }, typeof delay === 'number' ? delay : 60);
  }

  // ---------- modal ----------

  function ensureModal() {
    if (modalHost && modalHost.isConnected && refs) return;
    modalHost = document.createElement('div');
    modalHost.id = 'repo-explainer-modal-root';
    const shadow = modalHost.attachShadow({ mode: 'open' });
    shadow.append(createStyleSheet(MODAL_CSS), ...parseStaticHtml(MODAL_TEMPLATE));
    document.documentElement.appendChild(modalHost);

    const q = (name) => shadow.querySelector(`[data-ref="${name}"]`);
    refs = {
      shadow,
      overlay: shadow.querySelector('.overlay'),
      modal: shadow.querySelector('.modal'),
      repoLink: q('repoLink'),
      tokenSettingsBtn: q('tokenSettingsBtn'),
      tokenSettings: q('tokenSettings'),
      settingsBackBtn: q('settingsBackBtn'),
      tokenInput: q('tokenInput'),
      saveTokenBtn: q('saveTokenBtn'),
      removeTokenBtn: q('removeTokenBtn'),
      tokenStatus: q('tokenStatus'),
      closeBtn: q('closeBtn'),
      body: q('body'),
      loading: q('loading'),
      error: q('error'),
      errorText: q('errorText'),
      retryBtn: q('retryBtn'),
      result: q('result'),
      metaRow: q('metaRow'),
      whatText: q('whatText'),
      whyText: q('whyText'),
      whyList: q('whyList'),
      howText: q('howText'),
      cmdBox: q('cmdBox'),
      cmdLines: q('cmdLines'),
      copyBtn: q('copyBtn'),
      copyLabel: q('copyLabel'),
      howNote: q('howNote'),
      rereadBtn: q('rereadBtn'),
    };

    refs.closeBtn.addEventListener('click', closeModal);
    refs.tokenSettingsBtn.addEventListener('click', () => {
      if (refs.tokenSettings.hidden) showTokenSettings();
      else closeTokenSettings();
    });
    refs.settingsBackBtn.addEventListener('click', closeTokenSettings);
    refs.saveTokenBtn.addEventListener('click', saveGithubTokenFromUi);
    refs.removeTokenBtn.addEventListener('click', removeGithubTokenFromUi);
    refs.tokenInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        saveGithubTokenFromUi();
      }
    });
    refs.overlay.addEventListener('mousedown', (event) => {
      if (event.target === refs.overlay) closeModal();
    });
    refs.retryBtn.addEventListener('click', () => {
      const repo = Core.parseRepoFromUrl(location.href);
      if (repo) loadExplanation(repo, { force: true });
    });
    refs.rereadBtn.addEventListener('click', () => {
      const repo = Core.parseRepoFromUrl(location.href);
      if (repo) loadExplanation(repo, { force: true });
    });
    refs.copyBtn.addEventListener('click', onCopyClick);
  }

  function lockScroll() {
    if (scrollLocked) return;
    scrollLocked = true;
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }

  function unlockScroll() {
    if (!scrollLocked) return;
    scrollLocked = false;
    document.body.style.overflow = previousBodyOverflow;
  }

  function applyTheme() {
    if (modalHost) modalHost.classList.toggle('theme-dark', isDarkTheme());
  }

  function getFocusable() {
    if (!refs) return [];
    return Array.from(refs.shadow.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]')).filter((el) => !el.hidden && el.getClientRects().length > 0);
  }

  function onKeyDown(event) {
    if (!isModalOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeModal();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getFocusable();
    if (!focusable.length) {
      event.preventDefault();
      refs.modal.focus();
      return;
    }
    const active = refs.shadow.activeElement;
    const index = focusable.indexOf(active);
    if (event.shiftKey) {
      if (index <= 0) {
        event.preventDefault();
        focusable[focusable.length - 1].focus();
      }
    } else if (index === -1 || index === focusable.length - 1) {
      event.preventDefault();
      focusable[0].focus();
    }
  }

  function getActiveElementDeep() {
    let active = document.activeElement;
    while (active && active.shadowRoot && active.shadowRoot.activeElement) active = active.shadowRoot.activeElement;
    return active;
  }

  function openModal() {
    const repo = Core.parseRepoFromUrl(location.href);
    if (!repo) return;
    ensureModal();
    if (isModalOpen()) return;
    const key = cacheKey(repo);
    previouslyFocused = getActiveElementDeep();
    if (!previouslyFocused || previouslyFocused === document.body || previouslyFocused === document.documentElement) {
      const trigger = headerTrigger || fabTrigger;
      const triggerHost = trigger && (trigger.shadowRoot || (trigger.firstElementChild && trigger.firstElementChild.shadowRoot));
      previouslyFocused = triggerHost ? triggerHost.querySelector('button') : null;
    }
    applyTheme();
    refs.overlay.hidden = false;
    lockScroll();
    document.addEventListener('keydown', onKeyDown, true);
    if (state.key !== key) {
      state = { key, status: 'idle', result: null };
      setRepoLink(repo.owner, repo.repo);
      loadExplanation(repo, { force: false });
    }
    refs.closeBtn.focus({ preventScroll: true });
  }

  function closeModal() {
    if (!refs || !modalHost || refs.overlay.hidden) return;
    if (!refs.tokenSettings.hidden) closeTokenSettings();
    refs.overlay.hidden = true;
    unlockScroll();
    document.removeEventListener('keydown', onKeyDown, true);
    const target = previouslyFocused;
    previouslyFocused = null;
    if (target && typeof target.focus === 'function' && target.isConnected) {
      try {
        target.focus({ preventScroll: true });
      } catch (err) {
        try {
          target.focus();
        } catch (e) {
          // Ignore focus restoration failures on re-rendered pages.
        }
      }
    }
  }

  function setRepoLink(owner, repoName) {
    if (!refs) return;
    refs.repoLink.textContent = owner + '/' + repoName;
    refs.repoLink.href = 'https://github.com/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repoName);
  }

  function applyRepoMeta(result) {
    const meta = (result && result.meta) || {};
    if (meta.fullName) {
      refs.repoLink.textContent = meta.fullName;
      refs.repoLink.href = meta.htmlUrl || 'https://github.com/' + meta.fullName;
    }
    refs.metaRow.replaceChildren();
    if (meta.language) refs.metaRow.appendChild(makeChip(meta.language, { accent: true }));
    if (typeof meta.stars === 'number') refs.metaRow.appendChild(makeChip(formatCompact(meta.stars), { icon: ICON_STAR }));
    if (meta.license) refs.metaRow.appendChild(makeChip(meta.license));
    (Array.isArray(meta.topics) ? meta.topics : []).slice(0, 3).forEach((topic) => {
      refs.metaRow.appendChild(makeChip('#' + topic));
    });
    refs.metaRow.hidden = refs.metaRow.childElementCount === 0;
  }

  function makeChip(text, options) {
    const chip = document.createElement('span');
    chip.className = 'chip' + (options && options.accent ? ' chip-accent' : '');
    if (options && options.icon) {
      const icon = document.createElement('span');
      icon.className = 'chip-icon';
      icon.append(...parseStaticHtml(options.icon));
      chip.appendChild(icon);
    }
    const label = document.createElement('span');
    label.className = 'chip-label';
    label.textContent = text;
    chip.appendChild(label);
    return chip;
  }

  function resetCopyButton() {
    if (copyTimer) {
      clearTimeout(copyTimer);
      copyTimer = null;
    }
    if (!refs) return;
    refs.copyBtn.classList.remove('copied');
    refs.copyLabel.textContent = 'Копировать';
    refs.copyBtn.setAttribute('aria-label', 'Скопировать команды');
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {
      // Fall through to the legacy copy path.
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;';
      document.body.appendChild(area);
      area.focus();
      area.select();
      area.setSelectionRange(0, area.value.length);
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  async function onCopyClick() {
    if (!lastCommands.length) return;
    if (copyTimer) {
      clearTimeout(copyTimer);
      copyTimer = null;
    }
    const ok = await copyText(lastCommands.join('\n'));
    if (ok) {
      refs.copyBtn.classList.add('copied');
      refs.copyLabel.textContent = 'Скопировано';
      refs.copyBtn.setAttribute('aria-label', 'Скопировано');
    } else {
      refs.copyBtn.classList.remove('copied');
      refs.copyLabel.textContent = 'Не вышло';
    }
    copyTimer = setTimeout(resetCopyButton, 1700);
  }

  function setView(view) {
    if (!refs) return;
    currentView = view;
    refs.tokenSettings.hidden = true;
    refs.tokenSettingsBtn.setAttribute('aria-expanded', 'false');
    refs.loading.hidden = view !== 'loading';
    refs.error.hidden = view !== 'error';
    refs.result.hidden = view !== 'result';
    refs.body.setAttribute('aria-busy', view === 'loading' ? 'true' : 'false');
    refs.rereadBtn.disabled = view === 'loading';
    refs.rereadBtn.hidden = false;
  }

  async function showTokenSettings() {
    if (!refs) return;
    refs.loading.hidden = true;
    refs.error.hidden = true;
    refs.result.hidden = true;
    refs.tokenSettings.hidden = false;
    refs.tokenSettingsBtn.setAttribute('aria-expanded', 'true');
    refs.rereadBtn.hidden = true;
    refs.body.setAttribute('aria-busy', 'false');
    refs.tokenInput.value = '';
    refs.tokenStatus.textContent = '';
    refs.removeTokenBtn.hidden = true;
    refs.tokenInput.focus({ preventScroll: true });

    const savedToken = await readSavedGithubToken();
    if (!refs || refs.tokenSettings.hidden) return;
    if (savedToken) {
      refs.tokenStatus.textContent = 'Токен уже сохранён. Введите новый, если хотите заменить его.';
      refs.removeTokenBtn.hidden = false;
    }
  }

  function closeTokenSettings() {
    if (!refs || refs.tokenSettings.hidden) return;
    refs.tokenInput.value = '';
    setView(currentView);
    refs.tokenSettingsBtn.focus({ preventScroll: true });
  }

  async function saveGithubTokenFromUi() {
    if (!refs) return;
    const token = refs.tokenInput.value.trim();
    if (!token) {
      refs.tokenStatus.textContent = 'Вставьте токен в поле выше.';
      refs.tokenInput.focus({ preventScroll: true });
      return;
    }
    refs.saveTokenBtn.disabled = true;
    refs.tokenStatus.textContent = 'Сохраняю токен…';
    try {
      await writeSavedGithubToken(token);
      refs.tokenInput.value = '';
      refs.tokenStatus.textContent = 'Токен сохранён. Повторяю запрос к GitHub…';
      refs.removeTokenBtn.hidden = false;
      const repo = Core.parseRepoFromUrl(location.href);
      closeTokenSettings();
      if (repo) await loadExplanation(repo, { force: true });
    } catch (err) {
      refs.tokenStatus.textContent = err && err.message ? err.message : 'Не удалось сохранить токен. Попробуйте ещё раз.';
    } finally {
      if (refs) refs.saveTokenBtn.disabled = false;
    }
  }

  async function removeGithubTokenFromUi() {
    if (!refs) return;
    refs.removeTokenBtn.disabled = true;
    refs.tokenStatus.textContent = 'Удаляю токен…';
    try {
      await removeSavedGithubToken();
      refs.tokenInput.value = '';
      refs.removeTokenBtn.hidden = true;
      refs.tokenStatus.textContent = 'Токен удалён из хранилища расширения.';
    } catch (err) {
      refs.tokenStatus.textContent = err && err.message ? err.message : 'Не удалось удалить токен.';
    } finally {
      if (refs) refs.removeTokenBtn.disabled = false;
    }
  }

  function renderError(message) {
    if (!refs) return;
    lastCommands = [];
    resetCopyButton();
    refs.errorText.textContent = message;
  }

  function renderResult(result) {
    if (!refs) return;
    lastCommands = [];
    resetCopyButton();
    applyRepoMeta(result);
    const points = result.points || {};
    const why = points.why || {};
    const how = points.how || {};
    refs.whatText.textContent = points.what || '';
    refs.whyText.textContent = why.text || '';
    const bullets = Array.isArray(why.bullets) ? why.bullets : [];
    refs.whyList.replaceChildren();
    bullets.forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      refs.whyList.appendChild(li);
    });
    refs.whyList.hidden = bullets.length === 0;
    refs.howText.textContent = how.text || '';
    const commands = Array.isArray(how.commands) ? how.commands : [];
    refs.cmdLines.replaceChildren();
    if (commands.length) {
      commands.forEach((command) => {
        const line = document.createElement('div');
        line.className = 'cmd-line';
        const prompt = document.createElement('span');
        prompt.className = 'cmd-prompt';
        prompt.setAttribute('aria-hidden', 'true');
        prompt.textContent = '$';
        const code = document.createElement('code');
        code.textContent = command;
        line.appendChild(prompt);
        line.appendChild(code);
        refs.cmdLines.appendChild(line);
      });
      lastCommands = commands.slice();
      refs.cmdBox.hidden = false;
    } else {
      refs.cmdBox.hidden = true;
    }
    const note = how.note || '';
    refs.howNote.textContent = note;
    refs.howNote.hidden = !note;
    refs.body.scrollTop = 0;
  }

  // ---------- network ----------

  function statusToError(status, headers) {
    if (status === 401) {
      return new ExplainerError('GitHub не принял токен. Откройте настройки токена, проверьте его или сохраните новый.', 'unauthorized');
    }
    if (status === 404) {
      return new ExplainerError('Репозиторий не найден. Возможно, он приватный или удалён: без токена GitHub API отдаёт только публичные репозитории.', 'not_found');
    }
    const remaining = headers && typeof headers.get === 'function' ? headers.get('x-ratelimit-remaining') : null;
    if ((status === 403 || status === 429) && remaining === '0') {
      return new ExplainerError('Лимит запросов GitHub закончился. Подождите его обновления или добавьте токен через кнопку «Токен» выше.', 'rate_limit');
    }
    if (status === 403 || status === 429) {
      return new ExplainerError('GitHub отклонил запрос: возможно, сработало ограничение на число обращений. Попробуйте чуть позже.', 'forbidden');
    }
    if (status >= 500) return new ExplainerError('У GitHub сейчас техническая ошибка. Попробуйте ещё раз через минуту.', 'server');
    return new ExplainerError('GitHub ответил ошибкой ' + status + '. Попробуйте ещё раз.', 'http');
  }

  async function fetchWithTimeout(url, options) {
    const opts = options || {};
    const controller = new AbortController();
    const external = opts.signal;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, typeof opts.timeoutMs === 'number' ? opts.timeoutMs : 15000);
    const onAbort = () => controller.abort();
    if (external) {
      if (external.aborted) controller.abort();
      else external.addEventListener('abort', onAbort, { once: true });
    }
    try {
      const headers = {};
      if (opts.accept) headers.Accept = opts.accept;
      if (new URL(url).origin === 'https://api.github.com') {
        const token = await readSavedGithubToken();
        if (token) headers.Authorization = 'Bearer ' + token;
      }
      return await fetch(url, {
        method: 'GET',
        headers,
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
    } catch (err) {
      if (external && external.aborted) throw new DOMException('Aborted', 'AbortError');
      if (timedOut) throw new ExplainerError('GitHub слишком долго не отвечает. Попробуйте ещё раз.', 'timeout');
      throw new ExplainerError('Не получилось связаться с GitHub. Проверьте подключение к интернету и попробуйте снова.', 'network');
    } finally {
      clearTimeout(timer);
      if (external) external.removeEventListener('abort', onAbort);
    }
  }

  async function readJson(res) {
    try {
      return await res.json();
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw new ExplainerError('GitHub вернул неожиданный ответ. Попробуйте ещё раз.', 'parse');
    }
  }

  async function readText(res) {
    try {
      return await res.text();
    } catch (err) {
      if (isAbortError(err)) throw err;
      throw new ExplainerError('GitHub вернул неожиданный ответ. Попробуйте ещё раз.', 'parse');
    }
  }

  function emptyTree() {
    return { files: [], dirs: [] };
  }

  function treeFromGit(json) {
    const entries = json && Array.isArray(json.tree) ? json.tree.slice(0, 25000) : [];
    const files = [];
    const dirs = [];
    for (const entry of entries) {
      if (!entry || typeof entry.path !== 'string') continue;
      if (entry.type === 'blob') files.push(entry.path);
      else if (entry.type === 'tree') dirs.push(entry.path);
    }
    return { files, dirs };
  }

  async function fetchReadme(owner, repoName, signal) {
    const url = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repoName) + '/readme';
    const res = await fetchWithTimeout(url, { accept: 'application/vnd.github.raw+json', signal });
    if (res.status === 404) return null;
    if (!res.ok) throw statusToError(res.status, res.headers);
    const text = await readText(res);
    return text.length > MAX_README_CHARS ? text.slice(0, MAX_README_CHARS) : text;
  }

  async function fetchTree(owner, repoName, branch, signal) {
    const base = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repoName);
    const res = await fetchWithTimeout(base + '/git/trees/' + encodeURIComponent(branch) + '?recursive=1', {
      accept: 'application/vnd.github+json',
      signal,
    });
    if (res.ok) {
      const json = await readJson(res);
      return treeFromGit(json);
    }
    if (res.status === 409) return emptyTree();
    if (res.status === 403 || res.status === 429) {
      if (res.headers.get('x-ratelimit-remaining') === '0') throw statusToError(res.status, res.headers);
    }
    if (res.status === 404 || res.status === 422 || res.status === 403) {
      const rootRes = await fetchWithTimeout(base + '/contents', { accept: 'application/vnd.github+json', signal });
      if (rootRes.ok) {
        const list = await readJson(rootRes);
        if (Array.isArray(list)) {
          const files = [];
          const dirs = [];
          for (const entry of list) {
            if (!entry || typeof entry.name !== 'string') continue;
            const path = typeof entry.path === 'string' ? entry.path : entry.name;
            if (entry.type === 'file') files.push(path);
            else if (entry.type === 'dir') dirs.push(path);
          }
          return { files, dirs };
        }
      }
      if (rootRes.status === 409) return emptyTree();
      if ((rootRes.status === 403 || rootRes.status === 429) && rootRes.headers.get('x-ratelimit-remaining') === '0') {
        throw statusToError(rootRes.status, rootRes.headers);
      }
      return emptyTree();
    }
    return emptyTree();
  }

  async function fetchRepoBundle(repo, signal) {
    const base = 'https://api.github.com/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.repo);
    const metaRes = await fetchWithTimeout(base, { accept: 'application/vnd.github+json', signal });
    if (!metaRes.ok) throw statusToError(metaRes.status, metaRes.headers);
    const meta = await readJson(metaRes);
    if (!meta || typeof meta !== 'object') throw new ExplainerError('GitHub вернул неожиданный ответ. Попробуйте ещё раз.', 'parse');

    const owner = (meta.owner && meta.owner.login) || repo.owner;
    const name = meta.name || repo.repo;
    const branch = meta.default_branch || 'main';
    const repoMeta = {
      owner,
      name,
      description: typeof meta.description === 'string' ? meta.description : '',
      language: typeof meta.language === 'string' ? meta.language : null,
      topics: Array.isArray(meta.topics) ? meta.topics.filter((topic) => typeof topic === 'string') : [],
      stars: typeof meta.stargazers_count === 'number' ? meta.stargazers_count : null,
      license: meta.license && typeof meta.license === 'object' ? meta.license.spdx_id || meta.license.name || null : null,
      htmlUrl: typeof meta.html_url === 'string' ? meta.html_url : 'https://github.com/' + owner + '/' + name,
      defaultBranch: branch,
      archived: Boolean(meta.archived),
    };

    const [readme, tree] = await Promise.all([
      fetchReadme(owner, name, signal),
      fetchTree(owner, name, branch, signal),
    ]);
    return { repo: repoMeta, readme, tree, branch };
  }

  async function fetchPackageJson(repoMeta, branch, path, signal) {
    try {
      const ref = String(branch || 'main').split('/').map(encodeURIComponent).join('/');
      const file = String(path).split('/').map(encodeURIComponent).join('/');
      const url = 'https://raw.githubusercontent.com/' + encodeURIComponent(repoMeta.owner) + '/' + encodeURIComponent(repoMeta.name) + '/' + ref + '/' + file;
      const res = await fetchWithTimeout(url, { signal, timeoutMs: 12000 });
      if (!res.ok) return null;
      const text = await readText(res);
      if (text.length > 400000) return null;
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (err) {
      if (isAbortError(err)) throw err;
      return null;
    }
  }

  async function loadExplanation(repo, options) {
    const force = Boolean(options && options.force);
    ensureModal();
    const key = cacheKey(repo);
    state.key = key;
    state.status = 'loading';
    state.result = null;
    const seq = ++requestSeq;
    if (abortController) abortController.abort();
    abortController = new AbortController();
    const signal = abortController.signal;

    if (!force) {
      const cached = readCache(key);
      if (cached) {
        if (seq !== requestSeq) return;
        state.status = 'success';
        state.result = cached;
        renderResult(cached);
        setView('result');
        return;
      }
    }

    resetCopyButton();
    setView('loading');

    try {
      const bundle = await fetchRepoBundle(repo, signal);
      if (seq !== requestSeq) return;
      setRepoLink(bundle.repo.owner, bundle.repo.name);

      let packageJson = null;
      const pkgPath = Core.needsPackageJsonFor(bundle.readme, bundle.tree);
      if (pkgPath) packageJson = await fetchPackageJson(bundle.repo, bundle.branch, pkgPath, signal);
      if (seq !== requestSeq) return;

      const result = Core.buildExplanation({
        repo: bundle.repo,
        readme: bundle.readme,
        tree: bundle.tree,
        packageJson,
      });
      writeCache(key, result);
      state.status = 'success';
      state.result = result;
      renderResult(result);
      setView('result');
    } catch (err) {
      if (seq !== requestSeq || isAbortError(err)) return;
      state.status = 'error';
      state.result = null;
      const message = err instanceof ExplainerError ? err.message : 'Что-то пошло не так. Попробуйте ещё раз.';
      renderError(message);
      setView('error');
    }
  }

  // ---------- bootstrap ----------

  ['turbo:load', 'turbo:render', 'turbo:frame-load', 'pjax:end', 'popstate'].forEach((eventName) => {
    window.addEventListener(eventName, () => scheduleEnsure(0), true);
  });
  window.addEventListener('resize', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(ensureTrigger, 200);
  });
  setInterval(ensureTrigger, 1000);

  try {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    if (media && typeof media.addEventListener === 'function') {
      media.addEventListener('change', () => {
        if (isModalOpen()) applyTheme();
      });
    }
  } catch (err) {
    // Theme sync is optional.
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureTrigger, { once: true });
  else ensureTrigger();
})();
