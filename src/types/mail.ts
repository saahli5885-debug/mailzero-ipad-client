export type MailFolder =
  | 'inbox'
  | 'starred'
  | 'sent'
  | 'drafts'
  | 'archive'
  | 'trash';

export type MailCategory = 'all' | 'primary' | 'important' | 'updates' | 'promotions';

export type ThreadCategory = 'primary' | 'important' | 'updates' | 'promotions';

export type RuntimeMode = 'SIMULATION' | 'LIVE';

export type ThemeMode = 'dark' | 'light';

export interface EmailAddress {
  name: string;
  email: string;
}

export interface EmailAttachment {
  id: string;
  name: string;
  size: string;
  mimeType: string;
}

export interface EmailMessage {
  id: string;
  from: EmailAddress;
  to: string[];
  cc?: string[];
  date: string;
  body: string;
  attachments?: EmailAttachment[];
}

export interface EmailThread {
  id: string;
  subject: string;
  folder: Exclude<MailFolder, 'starred'>;
  category: ThreadCategory;
  isUnread: boolean;
  isStarred: boolean;
  labels: string[];
  updatedAt: string;
  aiSummary?: string;
  messages: EmailMessage[];
}

export interface ComposePayload {
  to: string;
  cc?: string;
  subject: string;
  body: string;
  replyToThreadId?: string;
  draftThreadId?: string;
}

export interface HealthStatus {
  ok: boolean;
  isAiConfigured: boolean;
}

export interface UnreadCounts {
  inbox: number;
  starred: number;
  sent: number;
  drafts: number;
  archive: number;
  trash: number;
  categories: Record<ThreadCategory, number>;
  labels: Record<string, number>;
}

export interface UndoAction {
  id: string;
  type: 'archive' | 'trash';
  threadId: string;
  previousFolder: Exclude<MailFolder, 'starred'>;
  previousUnread: boolean;
  label: string;
}
