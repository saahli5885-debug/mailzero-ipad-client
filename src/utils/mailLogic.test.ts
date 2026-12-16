import assert from 'node:assert/strict';
import test from 'node:test';
import type { EmailThread } from '../types/mail';
import {
  buildExtractiveSummary,
  calculateUnreadCounts,
  filterThreads,
  isValidEmailAddress,
  splitQuotedBody,
  validateComposePayload,
} from './mailLogic';

const sampleThreads: EmailThread[] = [
  {
    id: 't1',
    subject: 'Согласование макетов iPad PWA',
    folder: 'inbox',
    category: 'primary',
    isUnread: true,
    isStarred: true,
    labels: ['Работа', 'Дизайн'],
    updatedAt: '2026-12-16T10:42:00Z',
    messages: [
      {
        id: 'm1',
        from: { name: 'Алексей Смирнов', email: 'alex@studio.dev' },
        to: ['me@gmail.com'],
        date: '2026-12-16T10:42:00Z',
        body: 'Привет! Утвердили сетку.\n\nOn Tue, Dec 15, 2026 at 18:10 Elena wrote:\n> Посмотрите отступы под safe-area.',
      },
    ],
  },
  {
    id: 't2',
    subject: 'Счёт за облачную инфраструктуру',
    folder: 'inbox',
    category: 'important',
    isUnread: true,
    isStarred: false,
    labels: ['Финансы'],
    updatedAt: '2026-12-16T09:15:00Z',
    messages: [
      {
        id: 'm2',
        from: { name: 'Cloud Billing', email: 'billing@cloudhost.io' },
        to: ['me@gmail.com'],
        date: '2026-12-16T09:15:00Z',
        body: 'Инвойс #4421 готов к оплате до 20 декабря.',
      },
    ],
  },
  {
    id: 't3',
    subject: 'Черновик дорожной карты Q1',
    folder: 'drafts',
    category: 'primary',
    isUnread: false,
    isStarred: false,
    labels: ['Работа'],
    updatedAt: '2026-12-15T14:00:00Z',
    messages: [
      {
        id: 'm3',
        from: { name: 'Вы', email: 'me@gmail.com' },
        to: ['team@studio.dev'],
        date: '2026-12-15T14:00:00Z',
        body: 'План релиза на первый квартал.',
      },
    ],
  },
  {
    id: 't4',
    subject: 'Удалённая рассылка',
    folder: 'trash',
    category: 'promotions',
    isUnread: true,
    isStarred: true,
    labels: ['Работа'],
    updatedAt: '2026-12-14T12:00:00Z',
    messages: [
      {
        id: 'm4',
        from: { name: 'Promo', email: 'news@shop.example' },
        to: ['me@gmail.com'],
        date: '2026-12-14T12:00:00Z',
        body: 'Скидки до 50%.',
      },
    ],
  },
];

test('calculateUnreadCounts computes folder, category, starred, and label counts dynamically', () => {
  const counts = calculateUnreadCounts(sampleThreads);
  assert.equal(counts.inbox, 2);
  assert.equal(counts.starred, 1);
  assert.equal(counts.drafts, 1);
  assert.equal(counts.trash, 1);
  assert.equal(counts.categories.primary, 1);
  assert.equal(counts.categories.important, 1);
  assert.equal(counts.labels['Работа'], 1);
  assert.equal(counts.labels['Финансы'], 1);

  const afterRead = sampleThreads.map((t) =>
    t.id === 't1' ? { ...t, isUnread: false } : t
  );
  const updatedCounts = calculateUnreadCounts(afterRead);
  assert.equal(updatedCounts.inbox, 1);
  assert.equal(updatedCounts.starred, 0);
  assert.equal(updatedCounts.labels['Работа'] ?? 0, 0);
});

test('filterThreads searches across sender name, sender email, subject, and body', () => {
  const bySender = filterThreads(sampleThreads, {
    folder: 'inbox',
    category: 'all',
    activeLabel: null,
    query: 'алексей',
  });
  assert.deepEqual(
    bySender.map((t) => t.id),
    ['t1']
  );

  const byEmail = filterThreads(sampleThreads, {
    folder: 'inbox',
    category: 'all',
    activeLabel: null,
    query: 'cloudhost.io',
  });
  assert.deepEqual(
    byEmail.map((t) => t.id),
    ['t2']
  );

  const byBody = filterThreads(sampleThreads, {
    folder: 'inbox',
    category: 'all',
    activeLabel: null,
    query: 'инвойс #4421',
  });
  assert.deepEqual(
    byBody.map((t) => t.id),
    ['t2']
  );

  const byCategory = filterThreads(sampleThreads, {
    folder: 'inbox',
    category: 'important',
    activeLabel: null,
    query: '',
  });
  assert.deepEqual(
    byCategory.map((t) => t.id),
    ['t2']
  );
});

test('splitQuotedBody collapses English, Russian, and > quoted replies', () => {
  const en = splitQuotedBody(
    'Looks great!\n\nOn Tue, Dec 15, 2026 at 18:10 Alex wrote:\n> Let us ship it.'
  );
  assert.equal(en.mainText, 'Looks great!');
  assert.ok(en.quotedText?.startsWith('On Tue, Dec 15, 2026'));

  const gt = splitQuotedBody('Подтверждаю встречу.\n\n> Встречаемся в 15:00?');
  assert.equal(gt.mainText, 'Подтверждаю встречу.');
  assert.equal(gt.quotedText, '> Встречаемся в 15:00?');

  const ru = splitQuotedBody('Отправляю финальный PDF.\n\nИван Петров написал(а):\nПривет, пришли макет.');
  assert.equal(ru.mainText, 'Отправляю финальный PDF.');
  assert.ok(ru.quotedText?.includes('Иван Петров написал(а):'));

  const plain = splitQuotedBody('Простое сообщение без цитат.');
  assert.equal(plain.mainText, 'Простое сообщение без цитат.');
  assert.equal(plain.quotedText, null);
});

test('validateComposePayload blocks invalid emails and empty subject+body', () => {
  assert.equal(isValidEmailAddress('user@domain.com'), true);
  assert.equal(isValidEmailAddress('not-an-email'), false);

  const emptyTo = validateComposePayload({ to: '', subject: 'Hi', body: 'Test' });
  assert.equal(emptyTo.valid, false);

  const badTo = validateComposePayload({
    to: 'invalid-address',
    subject: 'Hi',
    body: 'Test',
  });
  assert.equal(badTo.valid, false);

  const emptyContent = validateComposePayload({
    to: 'alex@studio.dev',
    subject: '   ',
    body: '   ',
  });
  assert.equal(emptyContent.valid, false);

  const valid = validateComposePayload({
    to: 'alex@studio.dev, team@studio.dev',
    subject: 'Релиз готов',
    body: '',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.recipients, ['alex@studio.dev', 'team@studio.dev']);
});

test('buildExtractiveSummary produces concise Russian summary', () => {
  const summary = buildExtractiveSummary(
    sampleThreads[0].subject,
    sampleThreads[0].messages
  );
  assert.ok(summary.includes('Утвердили сетку'));
});
