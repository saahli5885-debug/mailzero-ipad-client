import React from 'react';
import {
  Menu,
  Paperclip,
  PenSquare,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { EmailThread, MailCategory, MailFolder, RuntimeMode } from '../types/mail';
import {
  CATEGORY_LABELS,
  FOLDER_LABELS,
  formatThreadTimestamp,
  splitQuotedBody,
} from '../utils/mailLogic';

interface ThreadListProps {
  threads: EmailThread[];
  selectedThreadId: string | null;
  activeFolder: MailFolder;
  activeLabel: string | null;
  activeCategory: MailCategory;
  searchQuery: string;
  mode: RuntimeMode;
  isSyncing: boolean;
  showMenuButton: boolean;
  onOpenMenu: () => void;
  onSelectThread: (threadId: string) => void;
  onToggleStar: (threadId: string) => void;
  onCategoryChange: (category: MailCategory) => void;
  onSearchChange: (query: string) => void;
  onSync: () => void;
  onCompose: () => void;
}

const INBOX_CATEGORIES: MailCategory[] = ['all', 'important', 'updates', 'promotions'];

export const ThreadList: React.FC<ThreadListProps> = ({
  threads,
  selectedThreadId,
  activeFolder,
  activeLabel,
  activeCategory,
  searchQuery,
  mode,
  isSyncing,
  showMenuButton,
  onOpenMenu,
  onSelectThread,
  onToggleStar,
  onCategoryChange,
  onSearchChange,
  onSync,
  onCompose,
}) => {
  const title = activeLabel ?? FOLDER_LABELS[activeFolder];

  return (
    <section
      aria-label="Список цепочек писем"
      className="flex h-full w-full flex-col border-r border-[#E4E4E7] bg-[#FFFFFF] text-[#09090B] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#FAFAFA] pt-safe pb-safe"
    >
      {/* Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E4E4E7] px-3 dark:border-[#27272A]">
        <div className="flex min-w-0 items-center gap-1.5">
          {showMenuButton && (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Открыть навигацию"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] lg:hidden dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <div className="min-w-0 pl-1">
            <h1 className="truncate text-[16px] font-semibold tracking-tight leading-tight">
              {title}
            </h1>
            {mode === 'SIMULATION' && (
              <p className="truncate text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                Демо-режим (Preview)
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            aria-label="Обновить почту"
            title="Обновить"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#09090B] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]"
          >
            <RefreshCw
              className={`h-[18px] w-[18px] ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>

          {showMenuButton && (
            <button
              type="button"
              onClick={onCompose}
              aria-label="Новое письмо"
              title="Новое письмо"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#2563EB] text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] lg:hidden"
            >
              <PenSquare className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Search Input & Category Filter Bar */}
      <div className="shrink-0 space-y-2.5 border-b border-[#E4E4E7] p-3 dark:border-[#27272A]">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Поиск писем..."
            aria-label="Поиск писем"
            className="min-h-[44px] w-full rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] py-2 pl-9 pr-10 text-sm text-[#09090B] placeholder:text-[#71717A] transition-colors focus:border-[#2563EB] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA] dark:focus:bg-[#111113]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Очистить поиск"
              className="absolute right-0.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#71717A] hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category Filter Tabs (only in Inbox when no label filter is active) */}
        {activeFolder === 'inbox' && activeLabel === null && (
          <div
            role="tablist"
            aria-label="Фильтр категорий входящих"
            className="flex items-center gap-1 rounded-xl bg-[#F4F4F5] p-1 dark:bg-[#18181B]"
          >
            {INBOX_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(cat)}
                  className={`flex min-h-[44px] flex-auto items-center justify-center rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isActive
                      ? 'bg-[#FFFFFF] text-[#09090B] shadow-xs dark:bg-[#27272A] dark:text-[#FAFAFA]'
                      : 'text-[#71717A] hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]'
                  }`}
                >
                  <span>{CATEGORY_LABELS[cat]}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Scrollable Thread Rows */}
      <div className="mail-scroll flex-1 overflow-y-auto" data-testid="thread-list">
        {threads.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-medium text-[#09090B] dark:text-[#FAFAFA]">
              Писем не найдено
            </p>
            <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
              {searchQuery
                ? 'Попробуйте изменить поисковый запрос или сбросить фильтр.'
                : 'В этой папке пока нет цепочек сообщений.'}
            </p>
            {(searchQuery || activeCategory !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onCategoryChange('all');
                }}
                className="mt-4 flex min-h-[44px] items-center rounded-xl border border-[#E4E4E7] px-4 text-xs font-medium text-[#09090B] transition-colors hover:bg-[#F4F4F5] dark:border-[#27272A] dark:text-[#FAFAFA] dark:hover:bg-[#18181B]"
              >
                Сбросить фильтры
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
            {threads.map((thread) => {
              const latest = thread.messages[thread.messages.length - 1];
              const isSelected = thread.id === selectedThreadId;
              const previewText = latest
                ? splitQuotedBody(latest.body).mainText.replace(/\s+/g, ' ')
                : '';
              const hasAttachments = thread.messages.some(
                (m) => (m.attachments?.length ?? 0) > 0
              );

              return (
                <li key={thread.id} className="relative">
                  <div
                    className={`flex items-stretch transition-colors ${
                      isSelected
                        ? 'bg-[#2563EB]/10 dark:bg-[#2563EB]/15'
                        : 'hover:bg-[#F4F4F5]/70 dark:hover:bg-[#111113]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectThread(thread.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      aria-label={`${thread.isUnread ? 'Непрочитано: ' : ''}${
                        latest?.from.name ?? 'Отправитель'
                      } — ${thread.subject}`}
                      className="flex min-h-[76px] min-w-0 flex-1 flex-col justify-center py-3 pl-3.5 pr-1 text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#2563EB]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              thread.isUnread ? 'bg-[#2563EB]' : 'bg-transparent'
                            }`}
                          />
                          <span
                            className={`truncate text-sm ${
                              thread.isUnread
                                ? 'font-semibold text-[#09090B] dark:text-[#FAFAFA]'
                                : 'font-medium text-[#09090B]/85 dark:text-[#FAFAFA]/85'
                            }`}
                          >
                            {latest?.from.name ?? 'Неизвестно'}
                          </span>
                          {thread.messages.length > 1 && (
                            <span className="tabular-nums shrink-0 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                              ({thread.messages.length})
                            </span>
                          )}
                        </div>

                        <span className="tabular-nums shrink-0 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                          {formatThreadTimestamp(thread.updatedAt)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center gap-1.5 pl-4">
                        <p
                          className={`truncate text-[13px] ${
                            thread.isUnread
                              ? 'font-semibold text-[#09090B] dark:text-[#FAFAFA]'
                              : 'font-normal text-[#09090B]/90 dark:text-[#FAFAFA]/90'
                          }`}
                        >
                          {thread.subject}
                        </p>
                        {hasAttachments && (
                          <Paperclip
                            className="h-3.5 w-3.5 shrink-0 text-[#71717A] dark:text-[#A1A1AA]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <p className="mt-0.5 truncate pl-4 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        {previewText || 'Без текста'}
                      </p>

                      {thread.labels.length > 0 && (
                        <div className="mt-1 flex items-center gap-1.5 pl-4 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                          {thread.labels.map((lbl, idx) => (
                            <React.Fragment key={lbl}>
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <span className="truncate">{lbl}</span>
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </button>

                    <div className="flex shrink-0 items-center pr-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleStar(thread.id)}
                        aria-label={
                          thread.isStarred
                            ? `Убрать отметку с «${thread.subject}»`
                            : `Отметить звездой «${thread.subject}»`
                        }
                        aria-pressed={thread.isStarred}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#E4E4E7]/60 focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#27272A]"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            thread.isStarred
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
