# Amateur League Client

Веб-интерфейс для управления любительской футбольной лигой.

## Возможности

- Подключение к серверу по адресу API.
- Сохранение адреса сервера в localStorage.
- Просмотр, добавление и удаление команд.
- Регистрация и удаление результатов матчей.
- Автоматический расчёт турнирной таблицы.

## Технологии

- Node.js 24
- TypeScript
- Vite
- Vitest
- jsdom
- ESLint
- GitHub Actions
- GitHub Pages

## Запуск сервера API

Docker-образ из лабораторной № 6:

`ghcr.io/tigran420/amateur-league-server:latest`

Загрузка:

```bash
docker pull ghcr.io/tigran420/amateur-league-server:latest
```

Запуск:

```bash
docker run -d \
  --name amateur-league-api \
  -p 8000:8000 \
  -v amateur_league_data:/app/data \
  ghcr.io/tigran420/amateur-league-server:latest
```

Проверка:

```bash
curl http://localhost:8000/health/ready
```

## Использование интерфейса

Откройте:

https://tigran420.github.io/amateur-league-client/

Введите адрес API, например:

`http://localhost:8000`

Нажмите «Подключиться».

## Локальная разработка

Установка зависимостей:

```bash
npm ci
```

Запуск:

```bash
npm run dev
```

Сборка:

```bash
npm run build
```

## Автоматические проверки

Тесты:

```bash
npm run test
```

Проверка кода:

```bash
npm run lint
```

## GitHub Actions

При создании Pull Request выполняются три проверки:

1. Автоматические тесты Vitest.
2. Проверка кода ESLint.
3. Production-сборка Vite.

После успешных проверок при отправке изменений в main приложение автоматически публикуется через GitHub Pages.

## Репозиторий

https://github.com/tigran420/amateur-league-client
