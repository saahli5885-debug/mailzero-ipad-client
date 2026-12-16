# Почта Zero — iPadOS Gmail PWA

Почтовый PWA-клиент, вдохновлённый Mail-0/Zero и Apple Mail, оптимизированный для iPadOS Safari («На экран „Домой“») с трёхколоночным интерфейсом, тёмной и светлой темами, ИИ-саммари цепочек и переключением между Демо- и Live-режимами Gmail.

## Возможности

- **Трёхколоночный адаптивный интерфейс iPadOS**:
  - Горизонтальный iPad / Desktop (`>= 1024px`): сворачиваемая панель папок (`240px`), список цепочек (`360px`) и область чтения (`flex-1`).
  - Портретный iPad (`768px – 1023px`): 2 колонки + выдвижная панель навигации.
  - Компактный экран (`< 768px`): однопанельная навигация с кнопкой «Назад».
- **PWA-совместимость для iPadOS**: `manifest.webmanifest`, офлайн-кэш App Shell (`public/sw.js`), иконки `180/192/512px`, поддержка `env(safe-area-inset-*)` и минимальная зона нажатия `44px`.
- **Демо-режим и Live Gmail OAuth2**:
  - Без `VITE_GOOGLE_CLIENT_ID` работает локальный Демо-режим (14 цепочек, IndexedDB/localStorage).
  - При настроенном `VITE_GOOGLE_CLIENT_ID` доступна кнопка **«Подключить Gmail»** через Google Identity Services (`gmail.modify`, `gmail.send`).
- **Локальный AI-прокси**: Express-сервер (`server/index.ts`), привязанный строго к `127.0.0.1:8787`, с маршрутами `/api/health`, `/api/ai/summarize`, `/api/ai/draft` и мягким локальным фолбэком при отсутствии `GEMINI_API_KEY`.

## Быстрый старт

1. Установите зависимости:
   ```bash
   npm install
   ```
2. Создайте локальный `.env` на основе `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Заполните `VITE_GOOGLE_CLIENT_ID` (публичный OAuth2 Web Client ID из Google Cloud Console) и при желании серверный `GEMINI_API_KEY`.
3. Запустите проект:
   - **Windows**: запустите `start.bat` (поднимает API на `http://127.0.0.1:8787` и Vite на `http://localhost:5173`).
   - **Единый сервер (dev)**:
     ```bash
     npm run dev
     ```
4. Проверить тесты и сборку:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

## Безопасность

- Файл `.env` добавлен в `.gitignore` и не попадает в репозиторий.
- `GEMINI_API_KEY` используется исключительно на сервере; клиент получает только булев флаг `isAiConfigured`.
- Токен доступа Gmail хранится только в оперативной памяти браузера.
