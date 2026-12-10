import { beforeEach, describe, expect, it } from "vitest";
import { normalizeApiBaseUrl } from "./api";
import {
  clearServerUrl,
  getSavedServerUrl,
  saveServerUrl,
} from "./storage";

describe("Адрес API", () => {
  it("добавляет http, если протокол не указан", () => {
    expect(normalizeApiBaseUrl("localhost:8000"))
      .toBe("http://localhost:8000");
  });

  it("удаляет лишний слеш в конце", () => {
    expect(normalizeApiBaseUrl("http://localhost:8000/"))
      .toBe("http://localhost:8000");
  });

  it("отклоняет пустой адрес", () => {
    expect(() => normalizeApiBaseUrl(" "))
      .toThrow("Укажите адрес сервера");
  });

  it("отклоняет некорректный адрес", () => {
    expect(() => normalizeApiBaseUrl("not a url"))
      .toThrow("Некорректный адрес сервера");
  });
});

describe("Сохранение адреса сервера", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("сохраняет и возвращает адрес", () => {
    saveServerUrl("http://localhost:8000");

    expect(getSavedServerUrl()).toBe("http://localhost:8000");
  });

  it("удаляет сохранённый адрес", () => {
    saveServerUrl("http://localhost:8000");
    clearServerUrl();

    expect(getSavedServerUrl()).toBe("");
  });
});
