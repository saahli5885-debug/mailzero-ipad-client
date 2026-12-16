import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileText,
  Mail,
  MailOpen,
  Paperclip,
  RefreshCw,
  Reply,
  Send,
  Sparkles,
  Star,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { EmailMessage, EmailThread } from '../types/mail';
import {
  formatMessageFullDate,
  getInitials,
  splitQuotedBody,
  THREAD_CATEGORY_BADGE,
} from '../utils/mailLogic';

interface ThreadViewProps {
  thread: EmailThread | null;
  showBackButton: boolean;
  isSummarizing: boolean;
  isDraftingReply: boolean;
  isAiConfigured: boolean;
  onBack: () => void;
  onToggleStar: (threadId: string) => void;
  onToggleUnread: (threadId: string) => void;
  onArchive: (threadId: string) => void;
  onDelete: (threadId: string) => void;
  onOpenComposeReply: (thread: EmailThread) => void;
  onQuickReply: (threadId: string, body: string) => Promise<void>;
  onRefreshSummary: (thread: EmailThread) => Promise<void>;
  onGenerateQuickDraft: (thread: EmailThread) => Promise<string>;
}

const MessageItem: React.FC<{ message: EmailMessage; isLast: boolean }> = ({
  message,
  isLast,
}) => {
  const [quoteExpanded, setQuoteExpanded] = useState(false);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const { mainText, quotedText } = splitQuotedBody(message.body);

  return (
    <article
      className={`rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] p-4 dark:border-[#27272A] dark:bg-[#18181B] ${
        isLast ? '' : 'opacity-95'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4F4F5] text-xs font-semibold text-[#09090B] dark:bg-[#27272A] dark:text-[#FAFAFA]"
          >
            {getInitials(message.from.name)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="truncate text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                {message.from.name}
              </span>
              <span className="truncate text-xs text-[#71717A] dark:text-[#A1A1AA]">
                {message.from.email}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Кому: {message.to.join(', ')}
            </p>
          </div>
        </div>

        <time
          dateTime={message.date}
          className="tabular-nums shrink-0 text-xs text-[#71717A] dark:text-[#A1A1AA]"
        >
          {formatMessageFullDate(message.date)}
        </time>
      </div>

      {/* Main Message Body (rendered purely as safe text nodes) */}
      <div className="mt-4 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#09090B] dark:text-[#FAFAFA]">
        {mainText || ' '}
      </div>

      {/* Quote Folding Control */}
      {quotedText && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setQuoteExpanded((prev) => !prev)}
            aria-expanded={quoteExpanded}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-medium text-[#71717A] transition-colors hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:border-[#27272A] dark:bg-[#111113] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
          >
            {quoteExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Скрыть цитату</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Показать цитату</span>
              </>
            )}
          </button>

          {quoteExpanded && (
            <div className="mt-2.5 rounded-xl border border-[#E4E4E7] bg-[#F4F4F5]/70 p-3 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#71717A] dark:border-[#27272A] dark:bg-[#111113] dark:text-[#A1A1AA]">
              {quotedText}
            </div>
          )}
        </div>
      )}

      {/* Attachments */}
      {message.attachments && message.attachments.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E4E4E7] pt-3 dark:border-[#27272A]">
          {message.attachments.map((att) => (
            <button
              key={att.id}
              type="button"
              onClick={() => {
                setDownloadedId(att.id);
                window.setTimeout(() => {
                  setDownloadedId((curr) => (curr === att.id ? null : curr));
                }, 2200);
              }}
              aria-label={`Вложение ${att.name} (${att.size})`}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-3 text-left transition-colors hover:border-[#2563EB]/60 focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:border-[#27272A] dark:bg-[#111113]"
            >
              <FileText
                className="h-4 w-4 shrink-0 text-[#2563EB]"
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block max-w-[180px] truncate text-xs font-medium text-[#09090B] dark:text-[#FAFAFA]">
                  {att.name}
                </span>
                <span className="tabular-nums block text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                  {downloadedId === att.id ? 'Открыто локально' : att.size}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </article>
  );
};

export const ThreadView: React.FC<ThreadViewProps> = ({
  thread,
  showBackButton,
  isSummarizing,
  isDraftingReply,
  isAiConfigured,
  onBack,
  onToggleStar,
  onToggleUnread,
  onArchive,
  onDelete,
  onOpenComposeReply,
  onQuickReply,
  onRefreshSummary,
  onGenerateQuickDraft,
}) => {
  const [summaryExpanded, setSummaryExpanded] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [isSendingReply, setIsSendingReply] = useState(false);

  useEffect(() => {
    setReplyText('');
    setReplyError(null);
    setSummaryExpanded(true);
  }, [thread?.id]);

  if (!thread) {
    return (
      <main
        aria-label="Просмотр письма"
        className="flex h-full flex-1 flex-col items-center justify-center bg-[#FFFFFF] px-8 text-center text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E4E4E7] bg-[#F4F4F5] text-[#71717A] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA]">
          <Mail className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold">Выберите цепочку писем</h2>
        <p className="mt-1 max-w-xs text-sm text-[#71717A] dark:text-[#A1A1AA]">
          Откройте письмо слева, чтобы прочитать переписку, посмотреть ИИ-саммари или
          быстро ответить.
        </p>
      </main>
    );
  }

  const handleSendQuickReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) {
      setReplyError('Введите текст ответа перед отправкой.');
      return;
    }
    setReplyError(null);
    setIsSendingReply(true);
    try {
      await onQuickReply(thread.id, replyText.trim());
      setReplyText('');
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : 'Не удалось отправить ответ.'
      );
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleAiDraft = async () => {
    setReplyError(null);
    const draft = await onGenerateQuickDraft(thread);
    if (draft) {
      setReplyText(draft);
    }
  };

  const totalAttachments = thread.messages.reduce(
    (sum, m) => sum + (m.attachments?.length ?? 0),
    0
  );

  return (
    <main
      aria-label="Просмотр письма"
      className="flex h-full min-w-0 flex-1 flex-col bg-[#FFFFFF] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA] pt-safe pb-safe pr-safe"
    >
      {/* Actions Toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E4E4E7] px-3 dark:border-[#27272A]">
        <div className="flex items-center gap-1">
          {showBackButton && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Назад к списку писем"
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-[#2563EB] transition-colors hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-[#2563EB] md:hidden dark:hover:bg-[#18181B]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Назад</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onArchive(thread.id)}
            aria-label="Архивировать"
            title="Архивировать"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]"
          >
            <Archive className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(thread.id)}
            aria-label="Удалить"
            title="Удалить"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#F87171]"
          >
            <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onToggleUnread(thread.id)}
            aria-label={
              thread.isUnread
                ? 'Отметить как прочитанное'
                : 'Отметить как непрочитанное'
            }
            title={
              thread.isUnread
                ? 'Отметить прочитанным'
                : 'Отметить непрочитанным'
            }
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]"
          >
            {thread.isUnread ? (
              <MailOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleStar(thread.id)}
            aria-label={thread.isStarred ? 'Снять звезду' : 'Отметить звездой'}
            aria-pressed={thread.isStarred}
            title={thread.isStarred ? 'Снять звезду' : 'Отметить звездой'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#18181B]"
          >
            <Star
              className={`h-[18px] w-[18px] ${
                thread.isStarred ? 'fill-[#F59E0B] text-[#F59E0B]' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenComposeReply(thread)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-sm font-medium text-[#09090B] transition-colors hover:bg-[#E4E4E7] focus-visible:outline-2 focus-visible:outline-[#2563EB] whitespace-nowrap dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
        >
          <Reply className="h-4 w-4" aria-hidden="true" />
          <span>Ответить</span>
        </button>
      </header>

      {/* Scrollable Thread Content */}
      <div className="mail-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Subject & Quiet Unboxed Metadata */}
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#09090B] [text-wrap:balance] dark:text-[#FAFAFA]">
              {thread.subject}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
              <span>{THREAD_CATEGORY_BADGE[thread.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {thread.messages.length}{' '}
                {thread.messages.length === 1
                  ? 'сообщение'
                  : thread.messages.length < 5
                    ? 'сообщения'
                    : 'сообщений'}
              </span>
              {totalAttachments > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    {totalAttachments}
                  </span>
                </>
              )}
              {thread.labels.map((label) => (
                <React.Fragment key={label}>
                  <span aria-hidden="true">·</span>
                  <span>{label}</span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Collapsible AI Summary Card */}
          <section
            aria-label="ИИ-саммари цепочки"
            className="rounded-2xl border border-[#E4E4E7] bg-[#F4F4F5] dark:border-[#27272A] dark:bg-[#111113]"
          >
            <div className="flex items-center justify-between gap-2 px-3 py-1">
              <button
                type="button"
                onClick={() => setSummaryExpanded((prev) => !prev)}
                aria-expanded={summaryExpanded}
                className="flex min-h-[44px] flex-1 items-center gap-2 text-left text-xs font-semibold text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#FAFAFA]"
              >
                <Sparkles
                  className="h-4 w-4 shrink-0 text-[#2563EB]"
                  aria-hidden="true"
                />
                <span>ИИ-саммари</span>
                <span className="font-normal text-[#71717A] dark:text-[#A1A1AA]">
                  {isAiConfigured ? '· Gemini' : '· Локальный анализ'}
                </span>
                {summaryExpanded ? (
                  <ChevronUp
                    className="ml-1 h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronDown
                    className="ml-1 h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => void onRefreshSummary(thread)}
                disabled={isSummarizing}
                aria-label="Обновить ИИ-саммари"
                title="Обновить ИИ-саммари"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#E4E4E7]/70 hover:text-[#09090B] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#27272A] dark:hover:text-[#FAFAFA]"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isSummarizing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {summaryExpanded && (
              <div className="border-t border-[#E4E4E7] px-4 py-3 text-sm leading-relaxed text-[#09090B]/90 dark:border-[#27272A] dark:text-[#FAFAFA]/90">
                {isSummarizing
                  ? 'Формируем краткое содержание переписки...'
                  : thread.aiSummary ||
                    'Нажмите «Обновить», чтобы сформировать краткое саммари этой цепочки.'}
              </div>
            )}
          </section>

          {/* Chronological Messages */}
          <div className="space-y-3">
            {thread.messages.map((message, index) => (
              <MessageItem
                key={message.id}
                message={message}
                isLast={index === thread.messages.length - 1}
              />
            ))}
          </div>

          {/* Inline Quick-Reply Box */}
          <form
            onSubmit={handleSendQuickReply}
            aria-label="Быстрый ответ"
            className="rounded-2xl border border-[#E4E4E7] bg-[#F4F4F5] p-3.5 dark:border-[#27272A] dark:bg-[#111113]"
          >
            <label
              htmlFor="quick-reply-textarea"
              className="mb-2 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]"
            >
              Быстрый ответ для{' '}
              {thread.messages[thread.messages.length - 1]?.from.name}
            </label>
            <textarea
              id="quick-reply-textarea"
              rows={3}
              value={replyText}
              onChange={(e) => {
                setReplyText(e.target.value);
                if (replyError) setReplyError(null);
              }}
              placeholder="Напишите ответ..."
              className="w-full resize-y rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-3 text-sm text-[#09090B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]"
            />

            {replyError && (
              <p
                role="alert"
                className="mt-2 text-xs font-medium text-[#DC2626] dark:text-[#F87171]"
              >
                {replyError}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void handleAiDraft()}
                disabled={isDraftingReply}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#09090B] transition-colors hover:bg-[#E4E4E7]/60 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
              >
                <Wand2
                  className={`h-4 w-4 text-[#2563EB] ${
                    isDraftingReply ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {isDraftingReply ? 'Генерация...' : 'ИИ-черновик'}
                </span>
              </button>

              <button
                type="submit"
                disabled={isSendingReply}
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{isSendingReply ? 'Отправка...' : 'Отправить'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};
