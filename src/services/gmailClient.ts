import { INITIAL_MOCK_THREADS, MOCK_USER } from '../data/mockThreads';
import type {
  ComposePayload,
  EmailAttachment,
  EmailMessage,
  EmailThread,
  HealthStatus,
  MailFolder,
  RuntimeMode,
  ThreadCategory,
} from '../types/mail';
import { buildExtractiveSummary, parseEmailList } from '../utils/mailLogic';

const DB_NAME = 'pochta_zero_db';
const DB_VERSION = 1;
const STORE_NAME = 'mail_state';
const THREADS_KEY = 'threads_v1';
const LOCAL_STORAGE_KEY = 'pochta_zero_threads_v1';

const INVALID_CLIENT_IDS = new Set([
  '',
  'demo',
  'your_google_oauth_client_id_here',
]);

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              error?: string;
              error_description?: string;
            }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export function getConfiguredGoogleClientId(): string | null {
  const raw = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
  if (!raw || INVALID_CLIENT_IDS.has(raw.toLowerCase())) {
    return null;
  }
  return raw;
}

export function detectInitialMode(): RuntimeMode {
  return getConfiguredGoogleClientId() ? 'LIVE' : 'SIMULATION';
}

function openMailDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readThreadsFromStorage(): Promise<EmailThread[] | null> {
  const db = await openMailDb();
  if (db) {
    const fromDb = await new Promise<EmailThread[] | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(THREADS_KEY);
        getReq.onsuccess = () => {
          resolve(Array.isArray(getReq.result) ? (getReq.result as EmailThread[]) : null);
        };
        getReq.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (fromDb && fromDb.length > 0) return fromDb;
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as EmailThread[]) : null;
  } catch {
    return null;
  }
}

async function writeThreadsToStorage(threads: EmailThread[]): Promise<void> {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Ignore storage quota issues
  }

  const db = await openMailDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(threads, THREADS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Не удалось загрузить Google Identity Services')),
        { once: true }
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Не удалось загрузить Google Identity Services'));
    document.head.appendChild(script);
  });
}

function decodeBase64Url(input: string): string {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalized);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function parseFromHeader(raw: string): { name: string; email: string } {
  const match = raw.match(/^(?:"?([^"]*)"?\s)?<?([^<>@\s]+@[^<>@\s]+)>?$/);
  if (match) {
    const email = match[2].trim();
    const name = (match[1] ?? '').trim() || email.split('@')[0];
    return { name, email };
  }
  return { name: raw || 'Неизвестный отправитель', email: raw || '' };
}

interface GmailPayloadPart {
  mimeType?: string;
  filename?: string;
  body?: { data?: string; size?: number; attachmentId?: string };
  parts?: GmailPayloadPart[];
  headers?: Array<{ name: string; value: string }>;
}

function extractBodyAndAttachments(part?: GmailPayloadPart): {
  body: string;
  attachments: EmailAttachment[];
} {
  if (!part) return { body: '', attachments: [] };
  const attachments: EmailAttachment[] = [];
  let plainText = '';
  let fallbackText = '';

  const walk = (node: GmailPayloadPart) => {
    if (node.filename && node.body?.attachmentId) {
      const sizeBytes = node.body.size ?? 0;
      const sizeLabel =
        sizeBytes > 1024 * 1024
          ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
      attachments.push({
        id: node.body.attachmentId,
        name: node.filename,
        size: sizeLabel,
        mimeType: node.mimeType ?? 'application/octet-stream',
      });
    }
    if (node.mimeType === 'text/plain' && node.body?.data && !plainText) {
      plainText = decodeBase64Url(node.body.data);
    } else if (node.mimeType === 'text/html' && node.body?.data && !fallbackText) {
      const html = decodeBase64Url(node.body.data);
      fallbackText = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }
    if (Array.isArray(node.parts)) {
      for (const child of node.parts) walk(child);
    }
  };

  walk(part);
  return { body: plainText || fallbackText || '', attachments };
}

function mapGmailLabels(labelIds: string[]): {
  folder: Exclude<MailFolder, 'starred'>;
  category: ThreadCategory;
  isUnread: boolean;
  isStarred: boolean;
  labels: string[];
} {
  const set = new Set(labelIds);
  let folder: Exclude<MailFolder, 'starred'> = 'archive';
  if (set.has('TRASH')) folder = 'trash';
  else if (set.has('DRAFT')) folder = 'drafts';
  else if (set.has('INBOX')) folder = 'inbox';
  else if (set.has('SENT')) folder = 'sent';

  let category: ThreadCategory = 'primary';
  if (set.has('IMPORTANT')) category = 'important';
  else if (set.has('CATEGORY_UPDATES')) category = 'updates';
  else if (set.has('CATEGORY_PROMOTIONS')) category = 'promotions';

  const customLabels = labelIds.filter(
    (id) =>
      ![
        'INBOX',
        'SENT',
        'DRAFT',
        'TRASH',
        'SPAM',
        'UNREAD',
        'STARRED',
        'IMPORTANT',
        'CATEGORY_PERSONAL',
        'CATEGORY_UPDATES',
        'CATEGORY_PROMOTIONS',
        'CATEGORY_SOCIAL',
        'CATEGORY_FORUMS',
      ].includes(id)
  );

  return {
    folder,
    category,
    isUnread: set.has('UNREAD'),
    isStarred: set.has('STARRED'),
    labels: customLabels,
  };
}

class UnifiedGmailClient {
  private accessToken: string | null = null;
  private liveUserEmail: string | null = null;
  private mode: RuntimeMode = 'SIMULATION';

  getMode(): RuntimeMode {
    return this.mode;
  }

  setMode(nextMode: RuntimeMode): void {
    this.mode = nextMode;
  }

  hasLiveConfig(): boolean {
    return getConfiguredGoogleClientId() !== null;
  }

  isLiveAuthenticated(): boolean {
    return this.accessToken !== null;
  }

  getActiveUser(): { name: string; email: string } {
    if (this.mode === 'LIVE' && this.liveUserEmail) {
      return { name: this.liveUserEmail.split('@')[0], email: this.liveUserEmail };
    }
    return MOCK_USER;
  }

  async checkBackendHealth(): Promise<HealthStatus> {
    try {
      const response = await fetch('/api/health');
      if (!response.ok) return { ok: false, isAiConfigured: false };
      const data = (await response.json()) as Partial<HealthStatus>;
      return {
        ok: Boolean(data.ok),
        isAiConfigured: Boolean(data.isAiConfigured),
      };
    } catch {
      return { ok: false, isAiConfigured: false };
    }
  }

  async signInLive(): Promise<{ email: string }> {
    const clientId = getConfiguredGoogleClientId();
    if (!clientId) {
      throw new Error(
        'Укажите VITE_GOOGLE_CLIENT_ID в .env для входа через Google OAuth2.'
      );
    }

    await loadGoogleIdentityScript();
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      throw new Error('Google Identity Services недоступны в этом браузере.');
    }

    const token = await new Promise<string>((resolve, reject) => {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope:
          'https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.send',
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            reject(
              new Error(
                resp.error_description || resp.error || 'Авторизация Google отменена.'
              )
            );
            return;
          }
          resolve(resp.access_token);
        },
      });
      tokenClient.requestAccessToken({ prompt: 'consent' });
    });

    this.accessToken = token;
    this.mode = 'LIVE';

    const profileRes = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/profile',
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!profileRes.ok) {
      this.accessToken = null;
      this.mode = 'SIMULATION';
      throw new Error('Не удалось получить профиль Gmail после входа.');
    }
    const profile = (await profileRes.json()) as { emailAddress?: string };
    this.liveUserEmail = profile.emailAddress ?? 'user@gmail.com';
    return { email: this.liveUserEmail };
  }

  signOutLive(): void {
    if (this.accessToken && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(this.accessToken);
    }
    this.accessToken = null;
    this.liveUserEmail = null;
    this.mode = 'SIMULATION';
  }

  async loadThreads(): Promise<EmailThread[]> {
    if (this.mode === 'LIVE' && this.accessToken) {
      return this.fetchLiveGmailThreads();
    }
    const stored = await readThreadsFromStorage();
    if (stored) return stored;
    const seeded = structuredClone(INITIAL_MOCK_THREADS);
    await writeThreadsToStorage(seeded);
    return seeded;
  }

  async saveSimulationThreads(threads: EmailThread[]): Promise<void> {
    if (this.mode === 'SIMULATION') {
      await writeThreadsToStorage(threads);
    }
  }

  async resetSimulationData(): Promise<EmailThread[]> {
    const fresh = structuredClone(INITIAL_MOCK_THREADS);
    await writeThreadsToStorage(fresh);
    return fresh;
  }

  private async fetchLiveGmailThreads(): Promise<EmailThread[]> {
    const token = this.accessToken;
    if (!token) throw new Error('Требуется авторизация Gmail.');

    const listRes = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/threads?maxResults=20',
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!listRes.ok) {
      throw new Error(`Ошибка Gmail API (${listRes.status})`);
    }
    const listData = (await listRes.json()) as { threads?: Array<{ id: string }> };
    const threadIds = (listData.threads ?? []).map((t) => t.id);

    const detailed = await Promise.all(
      threadIds.map(async (id) => {
        const res = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(id)}?format=full`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!res.ok) return null;
        return (await res.json()) as {
          id: string;
          messages?: Array<{
            id: string;
            internalDate?: string;
            labelIds?: string[];
            payload?: GmailPayloadPart;
          }>;
        };
      })
    );

    const mapped: EmailThread[] = [];
    for (const item of detailed) {
      if (!item || !item.messages || item.messages.length === 0) continue;

      const allLabelIds = new Set<string>();
      const messages: EmailMessage[] = item.messages.map((m) => {
        for (const l of m.labelIds ?? []) allLabelIds.add(l);
        const headers = m.payload?.headers ?? [];
        const getHeader = (name: string) =>
          headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';

        const from = parseFromHeader(getHeader('From'));
        const to = parseEmailList(getHeader('To'));
        const { body, attachments } = extractBodyAndAttachments(m.payload);
        const timestamp = m.internalDate
          ? new Date(Number(m.internalDate)).toISOString()
          : new Date().toISOString();

        return {
          id: m.id,
          from,
          to,
          date: timestamp,
          body,
          attachments: attachments.length > 0 ? attachments : undefined,
        };
      });

      const firstHeaders = item.messages[0].payload?.headers ?? [];
      const subject =
        firstHeaders.find((h) => h.name.toLowerCase() === 'subject')?.value ||
        '(Без темы)';
      const { folder, category, isUnread, isStarred, labels } = mapGmailLabels(
        Array.from(allLabelIds)
      );

      mapped.push({
        id: item.id,
        subject,
        folder,
        category,
        isUnread,
        isStarred,
        labels,
        updatedAt: messages[messages.length - 1].date,
        aiSummary: buildExtractiveSummary(subject, messages),
        messages,
      });
    }

    return mapped;
  }

  async modifyLiveThread(
    threadId: string,
    addLabelIds: string[],
    removeLabelIds: string[]
  ): Promise<void> {
    if (this.mode !== 'LIVE' || !this.accessToken) return;
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}/modify`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ addLabelIds, removeLabelIds }),
      }
    );
    if (!res.ok) {
      throw new Error(`Не удалось обновить цепочку в Gmail (${res.status})`);
    }
  }

  async trashLiveThread(threadId: string): Promise<void> {
    if (this.mode !== 'LIVE' || !this.accessToken) return;
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}/trash`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.accessToken}` },
      }
    );
    if (!res.ok) {
      throw new Error(`Не удалось удалить цепочку в Gmail (${res.status})`);
    }
  }

  async sendLiveEmail(payload: ComposePayload): Promise<void> {
    if (this.mode !== 'LIVE' || !this.accessToken) return;
    const recipients = parseEmailList(payload.to).join(', ');
    const encodedSubject = `=?UTF-8?B?${btoa(
      unescape(encodeURIComponent(payload.subject || '(Без темы)'))
    )}?=`;

    const headers = [
      `To: ${recipients}`,
      payload.cc ? `Cc: ${parseEmailList(payload.cc).join(', ')}` : '',
      `Subject: ${encodedSubject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="UTF-8"',
      '',
      payload.body,
    ]
      .filter((line, idx, arr) => !(line === '' && idx < arr.length - 2))
      .join('\r\n');

    const raw = encodeBase64Url(headers);
    const body: { raw: string; threadId?: string } = { raw };
    if (payload.replyToThreadId) {
      body.threadId = payload.replyToThreadId;
    }

    const res = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );
    if (!res.ok) {
      throw new Error(`Ошибка отправки Gmail (${res.status})`);
    }
  }

  async summarizeThread(
    thread: EmailThread
  ): Promise<{ summary: string; source: 'gemini' | 'extractive' }> {
    try {
      const response = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: thread.subject,
          messages: thread.messages.map((m) => ({
            fromName: m.from.name,
            fromEmail: m.from.email,
            date: m.date,
            body: m.body,
          })),
        }),
      });
      if (!response.ok) {
        return {
          summary: buildExtractiveSummary(thread.subject, thread.messages),
          source: 'extractive',
        };
      }
      const data = (await response.json()) as {
        summary?: string;
        source?: 'gemini' | 'extractive';
      };
      return {
        summary: data.summary || buildExtractiveSummary(thread.subject, thread.messages),
        source: data.source === 'gemini' ? 'gemini' : 'extractive',
      };
    } catch {
      return {
        summary: buildExtractiveSummary(thread.subject, thread.messages),
        source: 'extractive',
      };
    }
  }

  async generateReplyDraft(params: {
    subject: string;
    senderName: string;
    lastMessage: string;
    instruction?: string;
  }): Promise<{ draft: string; source: 'gemini' | 'extractive' }> {
    try {
      const response = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!response.ok) {
        return {
          draft: `Здравствуйте, ${params.senderName.split(' ')[0] || 'коллега'}!\n\nСпасибо за письмо по теме «${params.subject}». Изучу детали и вернусь с ответом в ближайшее время.\n\nС уважением,`,
          source: 'extractive',
        };
      }
      const data = (await response.json()) as {
        draft?: string;
        source?: 'gemini' | 'extractive';
      };
      return {
        draft: data.draft ?? '',
        source: data.source === 'gemini' ? 'gemini' : 'extractive',
      };
    } catch {
      return {
        draft: `Здравствуйте!\n\nСпасибо за письмо по теме «${params.subject}». Вернусь с деталями в ближайшее время.\n\nС уважением,`,
        source: 'extractive',
      };
    }
  }
}

export const gmailClient = new UnifiedGmailClient();
