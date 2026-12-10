import "./style.css";
import { leagueApi } from "./api";
import type { Team, Match, Standing } from "./api";
import { normalizeApiBaseUrl } from "./api";
import {
  clearServerUrl,
  getSavedServerUrl,
  saveServerUrl,
} from "./storage";

const root = document.querySelector<HTMLDivElement>("#app");

if (!root) {
  throw new Error("Не найден элемент #app");
}

let serverUrl = "";
let connected = false;
let teams: Team[] = [];
let matches: Match[] = [];
let standings: Standing[] = [];

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[char] ?? char;
  });
}

function notify(message: string, type: "success" | "error" | "info" = "info") {
  const notice = document.querySelector<HTMLDivElement>("#notice");
  if (!notice) return;

  notice.textContent = message;
  notice.className = `notice ${type}`;
}

function renderLayout(): void {
  root!.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="#">
          <span class="brand-icon">⚽</span>
          <span>Amateur<span class="brand-accent">League</span></span>
        </a>
        <span class="topbar-label">Управление футбольной лигой</span>
        <span id="connection-status" class="status-badge offline">
          <span class="status-dot"></span>
          Не подключено
        </span>
      </header>

      <main class="main-content">
        <section class="page-heading">
          <div>
            <p class="eyebrow">LEAGUE MANAGEMENT</p>
            <h1>Панель управления</h1>
            <p class="subtitle">Команды, результаты матчей и турнирная таблица в одном месте.</p>
          </div>
        </section>

        <section class="connection-card">
          <div class="connection-title">
            <div class="connection-icon">↗</div>
            <div>
              <h2>Подключение к серверу</h2>
              <p>Укажите адрес API из лабораторной работы № 6.</p>
            </div>
          </div>

          <form id="connection-form" class="connection-form">
            <label class="sr-only" for="server-url">Адрес сервера</label>
            <input
              id="server-url"
              name="server-url"
              type="text"
              placeholder="Например, http://localhost:8000"
              autocomplete="url"
              required
            />
            <button id="connect-button" class="button button-primary" type="submit">
              Подключиться
            </button>
            <button id="disconnect-button" class="button button-secondary" type="button">
              Сбросить
            </button>
          </form>
          <p class="connection-hint">Адрес сервера сохраняется в браузере и будет доступен при следующем посещении.</p>
        </section>

        <div id="notice" class="notice" role="status" aria-live="polite"></div>

        <section id="workspace" hidden>
          <div id="stats" class="stats-grid"></div>

          <div class="dashboard-grid">
            <section class="panel">
              <div class="panel-heading">
                <div>
                  <p class="panel-kicker">SQUAD</p>
                  <h2>Команды</h2>
                </div>
                <span id="team-count" class="count-badge">0</span>
              </div>

              <form id="team-form" class="inline-form">
                <input id="team-name" name="team-name" type="text"
                  maxlength="50" placeholder="Название новой команды" required />
                <button class="button button-primary" type="submit">Добавить</button>
              </form>

              <div id="teams-list" class="data-list"></div>
            </section>

            <section class="panel">
              <div class="panel-heading">
                <div>
                  <p class="panel-kicker">NEW RESULT</p>
                  <h2>Добавить матч</h2>
                </div>
                <span class="panel-icon">＋</span>
              </div>

              <form id="match-form" class="match-form">
                <label>
                  Хозяева
                  <select id="home-team" required></select>
                </label>

                <div class="score-fields">
                  <label>
                    Счёт хозяев
                    <input id="home-score" type="number" min="0" max="99" value="0" required />
                  </label>
                  <span class="score-separator">:</span>
                  <label>
                    Счёт гостей
                    <input id="away-score" type="number" min="0" max="99" value="0" required />
                  </label>
                </div>

                <label>
                  Гости
                  <select id="away-team" required></select>
                </label>

                <button class="button button-primary button-wide" type="submit"
                  ${teams.length < 2 ? "disabled" : ""}>
                  Сохранить результат
                </button>
              </form>
              <p class="form-hint">Для регистрации матча необходимо добавить минимум две команды.</p>
            </section>

            <section class="panel standings-panel">
              <div class="panel-heading">
                <div>
                  <p class="panel-kicker">LEAGUE TABLE</p>
                  <h2>Турнирная таблица</h2>
                </div>
                <span class="panel-icon">🏆</span>
              </div>

              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Команда</th>
                      <th>И</th>
                      <th>В</th>
                      <th>Н</th>
                      <th>П</th>
                      <th>РМ</th>
                      <th>О</th>
                    </tr>
                  </thead>
                  <tbody id="standings-body"></tbody>
                </table>
              </div>
              <p class="table-legend">И — игры · В — победы · Н — ничьи · П — поражения · РМ — разница мячей · О — очки</p>
            </section>

            <section class="panel">
              <div class="panel-heading">
                <div>
                  <p class="panel-kicker">RECENT GAMES</p>
                  <h2>Матчи</h2>
                </div>
                <span id="match-count" class="count-badge">0</span>
              </div>
              <div id="matches-list" class="data-list"></div>
            </section>
          </div>
        </section>

        <section id="empty-state" class="empty-state">
          <div class="empty-icon">⚽</div>
          <h2>Подключите сервер лиги</h2>
          <p>Введите адрес API выше, чтобы управлять командами, матчами и турнирной таблицей.</p>
        </section>
      </main>

      <footer class="footer">
        <span>Amateur League Client</span>
        <span>Лабораторная работа № 7</span>
      </footer>
    </div>
  `;

  const input = document.querySelector<HTMLInputElement>("#server-url");
  if (input) input.value = getSavedServerUrl();

  document.querySelector<HTMLFormElement>("#connection-form")
    ?.addEventListener("submit", onConnect);

  document.querySelector<HTMLButtonElement>("#disconnect-button")
    ?.addEventListener("click", onDisconnect);
  document.querySelector<HTMLFormElement>("#team-form")
    ?.addEventListener("submit", onCreateTeam);

  document.querySelector<HTMLFormElement>("#match-form")
    ?.addEventListener("submit", onCreateMatch);
}

async function onConnect(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const input = document.querySelector<HTMLInputElement>("#server-url");
  const button = document.querySelector<HTMLButtonElement>("#connect-button");

  if (!input || !button) return;

  try {
    serverUrl = normalizeApiBaseUrl(input.value);
    input.value = serverUrl;
    saveServerUrl(serverUrl);

    button.disabled = true;
    button.textContent = "Подключение...";
    notify("Проверяем доступность сервера...", "info");

    await loadData();

    connected = true;
    updateStatus(true);
    renderDashboard();
    notify("Соединение с сервером установлено.", "success");
  } catch (error) {
    connected = false;
    updateStatus(false);
    notify(error instanceof Error ? error.message : "Не удалось подключиться к серверу.", "error");
  } finally {
    button.disabled = false;
    button.textContent = "Подключиться";
  }
}

function onDisconnect(): void {
  clearServerUrl();
  serverUrl = "";
  connected = false;
  teams = [];
  matches = [];
  standings = [];

  const input = document.querySelector<HTMLInputElement>("#server-url");
  if (input) input.value = "";

  updateStatus(false);
  renderDashboard();
  notify("Адрес сервера удалён из памяти браузера.", "info");
}

async function loadData(): Promise<void> {
  await leagueApi.health(serverUrl);

  const [loadedTeams, loadedMatches, loadedStandings] = await Promise.all([
    leagueApi.getTeams(serverUrl),
    leagueApi.getMatches(serverUrl),
    leagueApi.getStandings(serverUrl),
  ]);

  teams = loadedTeams;
  matches = loadedMatches;
  standings = loadedStandings;
}

function updateStatus(isOnline: boolean): void {
  const status = document.querySelector<HTMLSpanElement>("#connection-status");
  if (!status) return;

  status.className = `status-badge ${isOnline ? "online" : "offline"}`;
  status.innerHTML = `
    <span class="status-dot"></span>
    ${isOnline ? "Сервер подключён" : "Не подключено"}
  `;
}

function renderDashboard(): void {
  const workspace = document.querySelector<HTMLElement>("#workspace");
  const emptyState = document.querySelector<HTMLElement>("#empty-state");

  if (!workspace || !emptyState) return;

  workspace.hidden = !connected;
  emptyState.hidden = connected;

  if (!connected) return;

  const stats = document.querySelector<HTMLDivElement>("#stats");
  if (stats) {
    stats.innerHTML = `
      <div class="stat-card">
        <span class="stat-label">Команды</span>
        <strong>${teams.length}</strong>
        <span class="stat-caption">Участники лиги</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Матчи</span>
        <strong>${matches.length}</strong>
        <span class="stat-caption">Зарегистрированные игры</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Лидер таблицы</span>
        <strong class="leader-name">${standings[0] ? escapeHtml(standings[0].team_name) : "—"}</strong>
        <span class="stat-caption">${standings[0] ? `${standings[0].points} очков` : "Пока нет результатов"}</span>
      </div>
    `;
  }

  const teamCount = document.querySelector<HTMLSpanElement>("#team-count");
  if (teamCount) teamCount.textContent = String(teams.length);

  const teamsList = document.querySelector<HTMLDivElement>("#teams-list");
  if (teamsList) {
    teamsList.innerHTML = teams.length
      ? teams.map((team) => `
          <div class="list-row">
            <div class="team-avatar">${escapeHtml(team.name.slice(0, 1).toUpperCase())}</div>
            <div class="row-main">
              <strong>${escapeHtml(team.name)}</strong>
              <small>Команда #${team.id}</small>
            </div>
            <button class="icon-button danger" type="button"
              data-delete-team="${team.id}" aria-label="Удалить ${escapeHtml(team.name)}"
              title="Удалить команду">×</button>
          </div>
        `).join("")
      : `<div class="empty-list">Команды пока не добавлены.</div>`;
  }

  renderTeamOptions();

  const saveMatchButton = document.querySelector<HTMLButtonElement>(
    '#match-form button[type="submit"]'
  );

  if (saveMatchButton) {
    saveMatchButton.disabled = teams.length < 2;
  }

  const standingsBody = document.querySelector<HTMLTableSectionElement>("#standings-body");
  if (standingsBody) {
    standingsBody.innerHTML = standings.length
      ? standings.map((item, index) => `
          <tr class="${index === 0 && item.played > 0 ? "leader-row" : ""}">
            <td><span class="position">${item.position}</span></td>
            <td class="standing-team">${escapeHtml(item.team_name)}</td>
            <td>${item.played}</td>
            <td>${item.wins}</td>
            <td>${item.draws}</td>
            <td>${item.losses}</td>
            <td>${item.goal_difference > 0 ? "+" : ""}${item.goal_difference}</td>
            <td><strong>${item.points}</strong></td>
          </tr>
        `).join("")
      : `<tr><td colspan="8" class="empty-table">Нет данных для отображения.</td></tr>`;
  }

  const matchCount = document.querySelector<HTMLSpanElement>("#match-count");
  if (matchCount) matchCount.textContent = String(matches.length);

  const matchesList = document.querySelector<HTMLDivElement>("#matches-list");
  if (matchesList) {
    matchesList.innerHTML = matches.length
      ? matches.map((match) => `
          <div class="match-row">
            <div class="match-info">
              <strong>${escapeHtml(match.home_team_name)}</strong>
              <span class="match-score">${match.home_score} : ${match.away_score}</span>
              <strong>${escapeHtml(match.away_team_name)}</strong>
              <small>${escapeHtml(new Date(match.played_at).toLocaleString("ru-RU"))}</small>
            </div>
            <button class="icon-button danger" type="button"
              data-delete-match="${match.id}" aria-label="Удалить матч" title="Удалить матч">×</button>
          </div>
        `).join("")
      : `<div class="empty-list">Матчи пока не зарегистрированы.</div>`;
  }

  teamsList?.querySelectorAll<HTMLButtonElement>("[data-delete-team]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        const id = Number(button.dataset.deleteTeam);
        void onDeleteTeam(id);
      });
    });

  matchesList?.querySelectorAll<HTMLButtonElement>("[data-delete-match]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        const id = Number(button.dataset.deleteMatch);
        void onDeleteMatch(id);
      });
    });
}

function renderTeamOptions(): void {
  const home = document.querySelector<HTMLSelectElement>("#home-team");
  const away = document.querySelector<HTMLSelectElement>("#away-team");

  if (!home || !away) return;

  const options = teams.map((team) =>
    `<option value="${team.id}">${escapeHtml(team.name)}</option>`
  ).join("");

  home.innerHTML = `<option value="">Выберите команду</option>${options}`;
  away.innerHTML = `<option value="">Выберите команду</option>${options}`;

  if (teams.length > 1) away.selectedIndex = 2;
}

async function refreshDashboard(message: string): Promise<void> {
  try {
    await loadData();
    renderDashboard();
    notify(message, "success");
  } catch (error) {
    notify(error instanceof Error ? error.message : "Не удалось обновить данные.", "error");
  }
}

async function onCreateTeam(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const input = document.querySelector<HTMLInputElement>("#team-name");
  if (!input || !input.value.trim()) return;

  try {
    await leagueApi.createTeam(serverUrl, input.value.trim());
    input.value = "";
    await refreshDashboard("Команда добавлена.");
  } catch (error) {
    notify(error instanceof Error ? error.message : "Не удалось добавить команду.", "error");
  }
}

async function onDeleteTeam(id: number): Promise<void> {
  if (!window.confirm("Удалить команду?")) return;

  try {
    await leagueApi.deleteTeam(serverUrl, id);
    await refreshDashboard("Команда удалена.");
  } catch (error) {
    notify(error instanceof Error ? error.message : "Не удалось удалить команду.", "error");
  }
}

async function onCreateMatch(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  const homeId = Number(document.querySelector<HTMLSelectElement>("#home-team")?.value);
  const awayId = Number(document.querySelector<HTMLSelectElement>("#away-team")?.value);
  const homeScore = Number(document.querySelector<HTMLInputElement>("#home-score")?.value);
  const awayScore = Number(document.querySelector<HTMLInputElement>("#away-score")?.value);

  if (!homeId || !awayId) {
    notify("Выберите обе команды.", "error");
    return;
  }

  if (homeId === awayId) {
    notify("Команды матча должны отличаться.", "error");
    return;
  }

  try {
    await leagueApi.createMatch(serverUrl, {
      home_team_id: homeId,
      away_team_id: awayId,
      home_score: homeScore,
      away_score: awayScore,
    });
    await refreshDashboard("Результат матча сохранён.");
  } catch (error) {
    notify(error instanceof Error ? error.message : "Не удалось сохранить матч.", "error");
  }
}

async function onDeleteMatch(id: number): Promise<void> {
  if (!window.confirm("Удалить результат матча?")) return;

  try {
    await leagueApi.deleteMatch(serverUrl, id);
    await refreshDashboard("Матч удалён.");
  } catch (error) {
    notify(error instanceof Error ? error.message : "Не удалось удалить матч.", "error");
  }
}

renderLayout();

const savedUrl = getSavedServerUrl();
if (savedUrl) {
  const form = document.querySelector<HTMLFormElement>("#connection-form");
  if (form) {
    void onConnect(new Event("submit", { cancelable: true }) as SubmitEvent);
  }
}
