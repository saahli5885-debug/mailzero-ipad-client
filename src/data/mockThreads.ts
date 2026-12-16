import type { EmailThread } from '../types/mail';

export const MOCK_USER = {
  name: 'Дмитрий Волков',
  email: 'me@gmail.com',
};

export const INITIAL_MOCK_THREADS: EmailThread[] = [
  {
    id: 'thr_001',
    subject: 'Согласование макетов iPad PWA',
    folder: 'inbox',
    category: 'primary',
    isUnread: true,
    isStarred: true,
    labels: ['Работа', 'Дизайн'],
    updatedAt: '2026-12-16T10:42:00Z',
    aiSummary:
      'Команда утвердила трёхколоночную сетку и тёмную палитру. Осталось согласовать отступы под safe-area и минимальную высоту кнопок 44px.',
    messages: [
      {
        id: 'msg_001a',
        from: { name: 'Елена Морозова', email: 'elena.m@studio.dev' },
        to: ['me@gmail.com', 'alex@studio.dev'],
        date: '2026-12-15T17:15:00Z',
        body: 'Всем привет!\n\nЗагрузила финальные артборды для iPadOS 18 в горизонтальной и портретной ориентациях. Проверила контрастность тёмной темы (#09090B / #111113) и светлой темы на дисплее iPad Pro.\n\nПожалуйста, посмотрите, хватает ли воздуха в списке цепочек.',
        attachments: [
          {
            id: 'att_101',
            name: 'ipad-grid-v2.pdf',
            size: '1.4 MB',
            mimeType: 'application/pdf',
          },
        ],
      },
      {
        id: 'msg_001b',
        from: { name: 'Алексей Смирнов', email: 'alex@studio.dev' },
        to: ['me@gmail.com', 'elena.m@studio.dev'],
        date: '2026-12-16T10:42:00Z',
        body: 'Привет! Посмотрели прототип на реальном iPad в режиме «На экран Домой».\n\nТрёхколоночная сетка 240px / 360px / flex-1 ощущается отлично, скролл плавный. Единственное — давайте обязательно проверим env(safe-area-inset-bottom) для тоста отмены и кнопки быстрого ответа.\n\nЕсли всё ок, фиксируем сборку к 16:00.\n\nOn Tue, Dec 15, 2026 at 17:15 Елена Морозова wrote:\n> Загрузила финальные артборды для iPadOS 18 в горизонтальной и портретной ориентациях.\n> Пожалуйста, посмотрите, хватает ли воздуха в списке цепочек.',
        attachments: [
          {
            id: 'att_102',
            name: 'safe-area-checklist.xlsx',
            size: '284 KB',
            mimeType:
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          },
        ],
      },
    ],
  },
  {
    id: 'thr_002',
    subject: 'Срочно: подписание договора с Northstar Cloud',
    folder: 'inbox',
    category: 'important',
    isUnread: true,
    isStarred: true,
    labels: ['Финансы', 'Работа'],
    updatedAt: '2026-12-16T09:58:00Z',
    aiSummary:
      'Юристы внесли финальные правки в SLA-раздел договора Northstar Cloud. Требуется подтверждение до 18:00 для запуска биллинга в январе.',
    messages: [
      {
        id: 'msg_002a',
        from: { name: 'Марина Ковалёва', email: 'm.kovaleva@northstar.io' },
        to: ['me@gmail.com'],
        date: '2026-12-16T08:20:00Z',
        body: 'Добрый день, Дмитрий!\n\nНаправляем согласованную редакцию договора и приложения по SLA (99.95% uptime). Все комментарии вашей юридической службы учтены в пунктах 4.2 и 7.1.',
        attachments: [
          {
            id: 'att_201',
            name: 'Northstar_MSA_2027_final.pdf',
            size: '2.1 MB',
            mimeType: 'application/pdf',
          },
        ],
      },
      {
        id: 'msg_002b',
        from: { name: 'Марина Ковалёва', email: 'm.kovaleva@northstar.io' },
        to: ['me@gmail.com'],
        date: '2026-12-16T09:58:00Z',
        body: 'Коллеги, напоминаю, что нам нужно закрыть подписание до 18:00 по Москве, чтобы активировать выделенный кластер с 1 января без переноса сроков.\n\nМарина Ковалёва написал(а):\nНаправляем согласованную редакцию договора и приложения по SLA (99.95% uptime).',
      },
    ],
  },
  {
    id: 'thr_003',
    subject: 'GitHub: [mail-zero-ipad] Pull Request #148 merged',
    folder: 'inbox',
    category: 'updates',
    isUnread: true,
    isStarred: false,
    labels: ['Разработка'],
    updatedAt: '2026-12-16T09:14:00Z',
    aiSummary:
      'PR #148 с поддержкой офлайн-кэша Service Worker и оптимизацией рендеринга списка писем успешно влит в ветку main.',
    messages: [
      {
        id: 'msg_003a',
        from: { name: 'GitHub Notifications', email: 'notifications@github.com' },
        to: ['me@gmail.com'],
        date: '2026-12-16T09:14:00Z',
        body: 'Merged #148 into main by @igor-frontend.\n\nИзменения:\n- Добавлен stale-while-revalidate кэш для App Shell\n- Сокращено время переключения цепочек до 14 мс\n- Покрыто unit-тестами парсинг цитат и фильтрацию\n\nВсе 24 проверки CI пройдены успешно.',
      },
    ],
  },
  {
    id: 'thr_004',
    subject: 'Квартальный синк по продукту и метрикам удержания',
    folder: 'inbox',
    category: 'important',
    isUnread: true,
    isStarred: false,
    labels: ['Работа'],
    updatedAt: '2026-12-16T08:05:00Z',
    aiSummary:
      'Встреча по итогам Q4 назначена на четверг в 11:00. Нужно подготовить слайд по росту DAU среди пользователей планшетов.',
    messages: [
      {
        id: 'msg_004a',
        from: { name: 'Андрей Белов', email: 'a.belov@productlab.ru' },
        to: ['me@gmail.com', 'elena.m@studio.dev'],
        date: '2026-12-16T08:05:00Z',
        body: 'Привет!\n\nПеренесли квартальный обзор на четверг, 11:00. За последние 30 дней доля сессий с iPad выросла на 34%, особенно после перехода на полноэкранный PWA-режим.\n\nДмитрий, захвати, пожалуйста, сводку по скорости ответа ИИ-саммари и конверсии в Live-подключение Gmail.',
        attachments: [
          {
            id: 'att_401',
            name: 'Q4-retention-deck.key',
            size: '6.8 MB',
            mimeType: 'application/x-iwork-keynote-sffkey',
          },
        ],
      },
    ],
  },
  {
    id: 'thr_005',
    subject: 'Your Apple Developer Program renewal is confirmed',
    folder: 'inbox',
    category: 'updates',
    isUnread: false,
    isStarred: false,
    labels: ['Финансы'],
    updatedAt: '2026-12-15T21:30:00Z',
    aiSummary:
      'Подписка Apple Developer Program продлена на 12 месяцев до 15 декабря 2027 года, чек прикреплён во вложении.',
    messages: [
      {
        id: 'msg_005a',
        from: { name: 'Apple Developer', email: 'developer@email.apple.com' },
        to: ['me@gmail.com'],
        date: '2026-12-15T21:30:00Z',
        body: 'Hello Dmitry,\n\nYour Apple Developer Program membership has been renewed through December 15, 2027. Your certificates, provisioning profiles, and Safari Web Push entitlements remain active without interruption.\n\nReceipt #APL-993812 is attached for your accounting records.',
        attachments: [
          {
            id: 'att_501',
            name: 'Apple_Receipt_2026.pdf',
            size: '142 KB',
            mimeType: 'application/pdf',
          },
        ],
      },
    ],
  },
  {
    id: 'thr_006',
    subject: 'Посадочный талон: Москва (SVO) → Белград (BEG)',
    folder: 'inbox',
    category: 'primary',
    isUnread: false,
    isStarred: true,
    labels: ['Поездки'],
    updatedAt: '2026-12-15T18:45:00Z',
    aiSummary:
      'Регистрация на рейс JU-653 открыта: вылет 19 декабря в 09:40 из терминала C, место 12A.',
    messages: [
      {
        id: 'msg_006a',
        from: { name: 'Air Serbia Check-In', email: 'checkin@airserbia.com' },
        to: ['me@gmail.com'],
        date: '2026-12-15T18:45:00Z',
        body: 'Вы успешно зарегистрировались на рейс JU-653 Москва (SVO, терминал C) — Белград (BEG).\n\nДата вылета: 19 декабря 2026, 09:40\nПосадка заканчивается: 09:10\nМесто: 12A (у окна)\nРучная кладь: до 8 кг.\n\nПосадочный талон приложен в PDF и готов к добавлению в Apple Wallet.',
        attachments: [
          {
            id: 'att_601',
            name: 'BoardingPass_JU653.pdf',
            size: '310 KB',
            mimeType: 'application/pdf',
          },
        ],
      },
    ],
  },
  {
    id: 'thr_007',
    subject: 'Скидка 25% на годовую подписку Linear & Figma Config Pass',
    folder: 'inbox',
    category: 'promotions',
    isUnread: true,
    isStarred: false,
    labels: [],
    updatedAt: '2026-12-15T15:20:00Z',
    aiSummary:
      'Партнёрское промо-предложение на продление командных лицензий со скидкой 25% до конца недели.',
    messages: [
      {
        id: 'msg_007a',
        from: { name: 'Design Tools Weekly', email: 'offers@designtools.co' },
        to: ['me@gmail.com'],
        date: '2026-12-15T15:20:00Z',
        body: 'Зимнее предложение для продуктовых команд: оформите годовую подписку на инструменты проектирования и трекинга задач со скидкой 25% до 22 декабря.\n\nПромокод действует при оплате от 5 рабочих мест.',
      },
    ],
  },
  {
    id: 'thr_008',
    subject: 'Обратная связь по API OAuth PKCE и безопасности',
    folder: 'inbox',
    category: 'primary',
    isUnread: false,
    isStarred: false,
    labels: ['Разработка', 'Работа'],
    updatedAt: '2026-12-15T11:10:00Z',
    aiSummary:
      'Игорь подтвердил, что OAuth-токен хранится только в оперативной памяти браузера, а локальный прокси слушает строго 127.0.0.1.',
    messages: [
      {
        id: 'msg_008a',
        from: { name: 'Игорь Соколов', email: 'igor.sec@studio.dev' },
        to: ['me@gmail.com'],
        date: '2026-12-14T19:05:00Z',
        body: 'Дмитрий, проверил архитектуру Live-режима. Нужно убедиться, что GEMINI_API_KEY нигде не попадает в клиентский бандл Vite и что сервер не биндится на 0.0.0.0.',
      },
      {
        id: 'msg_008b',
        from: { name: 'Игорь Соколов', email: 'igor.sec@studio.dev' },
        to: ['me@gmail.com'],
        date: '2026-12-15T11:10:00Z',
        body: 'Посмотрел коммит — всё чисто! Локальный Express биндится строго на 127.0.0.1, на клиент уходит только флаг isAiConfigured, а Google OAuth работает через публичный VITE_GOOGLE_CLIENT_ID.\n\nМожно смело отдавать на тест.\n\n> Дмитрий, проверил архитектуру Live-режима. Нужно убедиться, что GEMINI_API_KEY нигде не попадает в клиентский бандл Vite.',
      },
    ],
  },
  {
    id: 'thr_009',
    subject: 'Еженедельный дайджест: обновилась выписка по карте',
    folder: 'inbox',
    category: 'updates',
    isUnread: false,
    isStarred: false,
    labels: ['Финансы'],
    updatedAt: '2026-12-14T16:30:00Z',
    aiSummary:
      'Сформирована еженедельная выписка операций; кэшбэк за текущую неделю составил 3 420 ₽.',
    messages: [
      {
        id: 'msg_009a',
        from: { name: 'Банк Уведомления', email: 'statement@finbank.ru' },
        to: ['me@gmail.com'],
        date: '2026-12-14T16:30:00Z',
        body: 'Сформирована регулярная выписка по счёту за период 07.12 — 14.12.\n\nРасходы за неделю: 42 850 ₽\nНачисленный кэшбэк: 3 420 ₽\nБлижайший регулярный платёж: 18 декабря.',
      },
    ],
  },
  {
    id: 'thr_010',
    subject: 'Новые обжарки Эфиопия Гуджи и Колумбия Пинк Бурбон',
    folder: 'inbox',
    category: 'promotions',
    isUnread: false,
    isStarred: false,
    labels: [],
    updatedAt: '2026-12-14T10:05:00Z',
    aiSummary:
      'Кофейня прислала анонс зимнего микролота со скидкой 15% на доставку при заказе от двух пачек.',
    messages: [
      {
        id: 'msg_010a',
        from: { name: 'Roast Collective', email: 'hello@roastcollective.ru' },
        to: ['me@gmail.com'],
        date: '2026-12-14T10:05:00Z',
        body: 'Свежая обжарка под фильтр уже на складе: Эфиопия Гуджи мытой обработки с нотами бергамота и жасмина, а также Колумбия Пинк Бурбон.\n\nБесплатная доставка курьером при заказе от 2 пачек по 250 г.',
      },
    ],
  },
  {
    id: 'thr_011',
    subject: 'Черновик: план миграции на React 19 и Tailwind v4',
    folder: 'drafts',
    category: 'primary',
    isUnread: false,
    isStarred: false,
    labels: ['Разработка'],
    updatedAt: '2026-12-16T07:40:00Z',
    aiSummary:
      'Незавершённый черновик технического письма для команды фронтенда по этапам обновления стека.',
    messages: [
      {
        id: 'msg_011a',
        from: { name: 'Дмитрий Волков', email: 'me@gmail.com' },
        to: ['frontend@studio.dev'],
        date: '2026-12-16T07:40:00Z',
        body: 'Коллеги, подготовил короткий план обновления:\n1. Переводим дизайн-токены на CSS-переменные и Tailwind v4.\n2. Проверяем все интерактивные элементы на минимальную область нажатия 44px для iPad.\n3. Добавляем автотесты для критичной бизнес-логики.\n\nДопишу сроки после синка в четверг.',
      },
    ],
  },
  {
    id: 'thr_012',
    subject: 'Re: Доступ к тестовому стенду и аккаунту Gmail Sandbox',
    folder: 'sent',
    category: 'primary',
    isUnread: false,
    isStarred: false,
    labels: ['Работа'],
    updatedAt: '2026-12-15T16:12:00Z',
    aiSummary:
      'Вы отправили Анне ссылку на тестовый стенд и инструкцию по подключению Client ID для проверки Live-режима.',
    messages: [
      {
        id: 'msg_012a',
        from: { name: 'Анна Лебедева', email: 'anna.qa@studio.dev' },
        to: ['me@gmail.com'],
        date: '2026-12-15T15:50:00Z',
        body: 'Привет! Пришли, пожалуйста, ссылку на превью для QA на iPad Mini и iPad Air.',
      },
      {
        id: 'msg_012b',
        from: { name: 'Дмитрий Волков', email: 'me@gmail.com' },
        to: ['anna.qa@studio.dev'],
        date: '2026-12-15T16:12:00Z',
        body: 'Привет, Анна!\n\nОтправляю доступ к стенду. По умолчанию откроется Демо-режим (Preview) с 14 цепочками и локальным сохранением изменений. Если захочешь проверить Live Gmail API, укажи тестовый VITE_GOOGLE_CLIENT_ID в .env.\n\nOn Tue, Dec 15, 2026 at 15:50 Анна Лебедева wrote:\n> Привет! Пришли, пожалуйста, ссылку на превью для QA на iPad Mini и iPad Air.',
      },
    ],
  },
  {
    id: 'thr_013',
    subject: 'Итоги дизайн-ревью навигации и шорткатов',
    folder: 'archive',
    category: 'primary',
    isUnread: false,
    isStarred: false,
    labels: ['Дизайн'],
    updatedAt: '2026-12-12T13:20:00Z',
    aiSummary:
      'Зафиксированы решения дизайн-ревью: отказ от лишних бэйджей, использование tabular-nums для дат и счётчиков.',
    messages: [
      {
        id: 'msg_013a',
        from: { name: 'Елена Морозова', email: 'elena.m@studio.dev' },
        to: ['me@gmail.com'],
        date: '2026-12-12T13:20:00Z',
        body: 'Краткий протокол встречи:\n- Убираем визуальный шум и оставляем чистую типографику в духе Mail-0 и Apple Mail.\n- Для всех счётчиков и дат применяем tabular-nums.\n- Архивация и удаление обязательно сопровождаются тостом «Отменить» на 5 секунд.',
      },
    ],
  },
  {
    id: 'thr_014',
    subject: 'Старое приглашение на вебинар по маркетингу',
    folder: 'trash',
    category: 'promotions',
    isUnread: false,
    isStarred: false,
    labels: [],
    updatedAt: '2026-12-10T09:00:00Z',
    aiSummary:
      'Прошедший рекламный вебинар, перемещённый в корзину.',
    messages: [
      {
        id: 'msg_014a',
        from: { name: 'Growth Events', email: 'events@growth-summit.example' },
        to: ['me@gmail.com'],
        date: '2026-12-10T09:00:00Z',
        body: 'Приглашаем на онлайн-сессию по росту конверсии рассылок. Запись будет доступна 48 часов после завершения.',
      },
    ],
  },
];
