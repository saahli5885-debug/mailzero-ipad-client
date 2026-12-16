import type {
  ComposePayload,
  EmailMessage,
  EmailThread,
  MailCategory,
  MailFolder,
  ThreadCategory,
  UnreadCounts,
} from '../types/mail';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function parseEmailList(raw: string): string[] {
  return raw
    .split(/[,;\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return EMAIL_REGEX.test(trimmed);
}

export interface ComposeValidationResult {
  valid: boolean;
  error?: string;
  recipients: string[];
}

export function validateComposePayload(payload: ComposePayload): ComposeValidationResult {
  const recipients = parseEmailList(payload.to);
  if (recipients.length === 0) {
    return {
      valid: false,
      error: 'Укажите корректный email получателя.',
      recipients: [],
    };
  }

  const invalidRecipient = recipients.find((addr) => !isValidEmailAddress(addr));
  if (invalidRecipient) {
    return {
      valid: false,
      error: `Неверный формат адреса: ${invalidRecipient}`,
      recipients: [],
    };
  }

  if (payload.cc && payload.cc.trim().length > 0) {
    const ccList = parseEmailList(payload.cc);
    const invalidCc = ccList.find((addr) => !isValidEmailAddress(addr));
    if (invalidCc) {
      return {
        valid: false,
        error: `Неверный формат адреса в копии: ${invalidCc}`,
        recipients: [],
      };
    }
  }

  if (!payload.subject.trim() && !payload.body.trim()) {
    return {
      valid: false,
      error: 'Введите тему или текст письма перед отправкой.',
      recipients,
    };
  }

  return {
    valid: true,
    recipients,
  };
}

export function calculateUnreadCounts(threads: EmailThread[]): UnreadCounts {
  const counts: UnreadCounts = {
    inbox: 0,
    starred: 0,
    sent: 0,
    drafts: 0,
    archive: 0,
    trash: 0,
    categories: {
      primary: 0,
      important: 0,
      updates: 0,
      promotions: 0,
    },
    labels: {},
  };

  for (const thread of threads) {
    if (thread.folder === 'drafts') {
      counts.drafts += 1;
    }

    if (thread.isUnread) {
      if (thread.folder === 'inbox') {
        counts.inbox += 1;
        counts.categories[thread.category] += 1;
      } else if (thread.folder === 'sent') {
        counts.sent += 1;
      } else if (thread.folder === 'archive') {
        counts.archive += 1;
      } else if (thread.folder === 'trash') {
        counts.trash += 1;
      }

      if (thread.isStarred && thread.folder !== 'trash') {
        counts.starred += 1;
      }

      if (thread.folder !== 'trash') {
        for (const label of thread.labels) {
          counts.labels[label] = (counts.labels[label] ?? 0) + 1;
        }
      }
    }
  }

  return counts;
}

export function getAllLabels(threads: EmailThread[]): string[] {
  const labelSet = new Set<string>();
  for (const thread of threads) {
    if (thread.folder === 'trash') continue;
    for (const label of thread.labels) {
      labelSet.add(label);
    }
  }
  return Array.from(labelSet).sort((a, b) => a.localeCompare(b, 'ru'));
}

export function filterThreads(
  threads: EmailThread[],
  options: {
    folder: MailFolder;
    category: MailCategory;
    activeLabel: string | null;
    query: string;
  }
): EmailThread[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return threads
    .filter((thread) => {
      if (options.activeLabel) {
        if (thread.folder === 'trash') return false;
        if (!thread.labels.includes(options.activeLabel)) return false;
      } else if (options.folder === 'starred') {
        if (!thread.isStarred || thread.folder === 'trash') return false;
      } else {
        if (thread.folder !== options.folder) return false;
      }

      if (
        !options.activeLabel &&
        options.folder === 'inbox' &&
        options.category !== 'all'
      ) {
        if (thread.category !== options.category) return false;
      }

      if (!normalizedQuery) return true;

      if (thread.subject.toLowerCase().includes(normalizedQuery)) return true;
      if (thread.labels.some((lbl) => lbl.toLowerCase().includes(normalizedQuery))) {
        return true;
      }

      return thread.messages.some(
        (msg) =>
          msg.from.name.toLowerCase().includes(normalizedQuery) ||
          msg.from.email.toLowerCase().includes(normalizedQuery) ||
          msg.body.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export interface ParsedMessageBody {
  mainText: string;
  quotedText: string | null;
}

const QUOTE_HEADER_PATTERNS = [
  /^On .+ wrote:$/i,
  /^В .+, .+ написал\(а\):$/i,
  /^.+ написал\(а\):$/i,
  /^-{2,}\s*Original Message\s*-{2,}$/i,
  /^-{2,}\s*Исходное сообщение\s*-{2,}$/i,
  /^From:\s+.+$/i,
];

export function splitQuotedBody(body: string): ParsedMessageBody {
  const normalized = body.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  let quoteStartIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (
      trimmed.startsWith('>') ||
      QUOTE_HEADER_PATTERNS.some((pattern) => pattern.test(trimmed))
    ) {
      quoteStartIndex = i;
      break;
    }
  }

  if (quoteStartIndex === -1) {
    return {
      mainText: normalized.trim(),
      quotedText: null,
    };
  }

  const mainLines = lines.slice(0, quoteStartIndex);
  const quotedLines = lines.slice(quoteStartIndex);

  return {
    mainText: mainLines.join('\n').trim(),
    quotedText: quotedLines.join('\n').trim() || null,
  };
}

export function buildExtractiveSummary(subject: string, messages: EmailMessage[]): string {
  if (messages.length === 0) {
    return subject || 'Пустая цепочка писем.';
  }

  const latest = messages[messages.length - 1];
  const { mainText } = splitQuotedBody(latest.body);
  const cleanText = mainText.replace(/\s+/g, ' ').trim();
  const sentences = cleanText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  if (sentences.length >= 2) {
    return `${sentences[0]} ${sentences[1]}`.slice(0, 260);
  }

  if (sentences.length === 1) {
    const prefix =
      messages.length > 1
        ? `Переписка из ${messages.length} сообщений (${latest.from.name}): `
        : `${latest.from.name}: `;
    return `${prefix}${sentences[0]}`.slice(0, 260);
  }

  return `${latest.from.name} по теме «${subject}»: ${cleanText.slice(0, 180)}`;
}

export function formatThreadTimestamp(isoDate: string, now = new Date('2026-12-16T12:00:00Z')): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const sameDay =
    date.getUTCFullYear() === now.getUTCFullYear() &&
    date.getUTCMonth() === now.getUTCMonth() &&
    date.getUTCDate() === now.getUTCDate();

  if (sameDay) {
    return date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
    });
  }

  const yesterday = new Date(now.getTime() - 86_400_000);
  const isYesterday =
    date.getUTCFullYear() === yesterday.getUTCFullYear() &&
    date.getUTCMonth() === yesterday.getUTCMonth() &&
    date.getUTCDate() === yesterday.getUTCDate();

  if (isYesterday) {
    return 'Вчера';
  }

  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function formatMessageFullDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const CATEGORY_LABELS: Record<MailCategory, string> = {
  all: 'Все',
  primary: 'Входящие',
  important: 'Важное',
  updates: 'Уведомления',
  promotions: 'Промо',
};

export const FOLDER_LABELS: Record<MailFolder, string> = {
  inbox: 'Входящие',
  starred: 'Отмеченные',
  sent: 'Отправленные',
  drafts: 'Черновики',
  archive: 'Архив',
  trash: 'Корзина',
};

export const THREAD_CATEGORY_BADGE: Record<ThreadCategory, string> = {
  primary: 'Основное',
  important: 'Важное',
  updates: 'Уведомления',
  promotions: 'Промо',
};
