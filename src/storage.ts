const SERVER_URL_KEY = "amateurLeagueServerUrl";

export function getSavedServerUrl(): string {
  return localStorage.getItem(SERVER_URL_KEY) ?? "";
}

export function saveServerUrl(url: string): void {
  localStorage.setItem(SERVER_URL_KEY, url.trim());
}

export function clearServerUrl(): void {
  localStorage.removeItem(SERVER_URL_KEY);
}
