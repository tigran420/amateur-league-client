export interface Team {
  id: number;
  name: string;
}

export interface Match {
  id: number;
  home_team_id: number;
  away_team_id: number;
  home_team_name: string;
  away_team_name: string;
  home_score: number;
  away_score: number;
  played_at: string;
}

export interface Standing {
  position: number;
  team_id: number;
  team_name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
}

export function normalizeApiBaseUrl(value: string): string {
  let address = value.trim();

  if (!address) {
    throw new Error("Укажите адрес сервера");
  }

  if (!/^https?:\/\//i.test(address)) {
    address = `http://${address}`;
  }

  let parsed: URL;

  try {
    parsed = new URL(address);
  } catch {
    throw new Error("Некорректный адрес сервера");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Допускаются только HTTP и HTTPS");
  }

  return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
}

async function apiRequest<T>(
  serverUrl: string,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const baseUrl = normalizeApiBaseUrl(serverUrl);

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Ошибка сервера: ${response.status}`;

    try {
      const data = await response.json() as { detail?: string };
      if (data.detail) message = data.detail;
    } catch {
      // Используем стандартное сообщение, если ответ не JSON.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const leagueApi = {
  health: (url: string) =>
    apiRequest<{ status: string }>(url, "/health/ready"),

  getTeams: (url: string) =>
    apiRequest<Team[]>(url, "/teams"),

  createTeam: (url: string, name: string) =>
    apiRequest<Team>(url, "/teams", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  deleteTeam: (url: string, id: number) =>
    apiRequest<{ message: string }>(url, `/teams/${id}`, {
      method: "DELETE",
    }),

  getMatches: (url: string) =>
    apiRequest<Match[]>(url, "/matches"),

  createMatch: (
    url: string,
    data: {
      home_team_id: number;
      away_team_id: number;
      home_score: number;
      away_score: number;
    },
  ) =>
    apiRequest<Match>(url, "/matches", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteMatch: (url: string, id: number) =>
    apiRequest<{ message: string }>(url, `/matches/${id}`, {
      method: "DELETE",
    }),

  getStandings: (url: string) =>
    apiRequest<Standing[]>(url, "/standings"),
};
