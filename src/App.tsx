import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Undo2, WifiOff } from 'lucide-react';
import { ComposeModal } from './components/ComposeModal';
import { Sidebar } from './components/Sidebar';
import { ThreadList } from './components/ThreadList';
import { ThreadView } from './components/ThreadView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { gmailClient } from './services/gmailClient';
import type {
  ComposePayload,
  EmailThread,
  MailCategory,
  MailFolder,
  RuntimeMode,
  ThemeMode,
  UndoAction,
} from './types/mail';
import {
  buildExtractiveSummary,
  calculateUnreadCounts,
  filterThreads,
  getAllLabels,
  parseEmailList,
} from './utils/mailLogic';

const THEME_STORAGE_KEY = 'pochta_zero_theme_v1';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Fallback to dark default
  }
  return 'dark';
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [mode, setMode] = useState<RuntimeMode>('SIMULATION');
  const [isAiConfigured, setIsAiConfigured] = useState(false);
  const [isLiveSignedIn, setIsLiveSignedIn] = useState(false);

  const [threads, setThreads] = useState<EmailThread[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const [activeFolder, setActiveFolder] = useState<MailFolder>('inbox');
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<MailCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  const [composeOpen, setComposeOpen] = useState(false);
  const [composeInitial, setComposeInitial] = useState<
    Partial<ComposePayload> | undefined
  >(undefined);

  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isDraftingReply, setIsDraftingReply] = useState(false);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const undoTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  // Sync Tailwind dark class instantaneously without transition flicker
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
    return () => {
      window.cancelAnimationFrame(raf);
      root.classList.remove('theme-switching');
    };
  }, [theme]);

  const showNotice = useCallback((message: string) => {
    setStatusNotice(message);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
    }, 3500);
  }, []);

  // Initial load: threads + backend AI health check
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      setIsLoading(true);
      try {
        const [loadedThreads, health] = await Promise.all([
          gmailClient.loadThreads(),
          gmailClient.checkBackendHealth(),
        ]);
        if (!active) return;
        setThreads(loadedThreads);
        setIsAiConfigured(health.isAiConfigured);
        const firstInbox = loadedThreads.find((t) => t.folder === 'inbox');
        setSelectedThreadId(firstInbox?.id ?? loadedThreads[0]?.id ?? null);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  // Persist Simulation state on changes
  const persistThreads = useCallback(
    (updater: (prev: EmailThread[]) => EmailThread[]) => {
      setThreads((prev) => {
        const next = updater(prev);
        void gmailClient.saveSimulationThreads(next);
        return next;
      });
    },
    []
  );

  const unreadCounts = useMemo(() => calculateUnreadCounts(threads), [threads]);
  const labels = useMemo(() => getAllLabels(threads), [threads]);

  const filteredThreads = useMemo(
    () =>
      filterThreads(threads, {
        folder: activeFolder,
        category: activeCategory,
        activeLabel,
        query: searchQuery,
      }),
    [threads, activeFolder, activeCategory, activeLabel, searchQuery]
  );

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId]
  );

  // Keep selected thread aligned with current list on desktop/tablet
  useEffect(() => {
    if (filteredThreads.length === 0) {
      return;
    }
    if (!selectedThreadId || !filteredThreads.some((t) => t.id === selectedThreadId)) {
      setSelectedThreadId(filteredThreads[0].id);
    }
  }, [filteredThreads, selectedThreadId]);

  const handleSelectFolder = useCallback((folder: MailFolder) => {
    setActiveFolder(folder);
    setActiveLabel(null);
    if (folder !== 'inbox') {
      setActiveCategory('all');
    }
    setDrawerOpen(false);
    setMobileShowThread(false);
  }, []);

  const handleSelectLabel = useCallback((label: string) => {
    setActiveLabel(label);
    setDrawerOpen(false);
    setMobileShowThread(false);
  }, []);

  const handleSelectThread = useCallback(
    (threadId: string) => {
      setSelectedThreadId(threadId);
      setMobileShowThread(true);

      const target = threads.find((t) => t.id === threadId);
      if (target?.isUnread) {
        persistThreads((prev) =>
          prev.map((t) => (t.id === threadId ? { ...t, isUnread: false } : t))
        );
        void gmailClient.modifyLiveThread(threadId, [], ['UNREAD']).catch(() => {});
      }
    },
    [threads, persistThreads]
  );

  const handleToggleStar = useCallback(
    (threadId: string) => {
      const target = threads.find((t) => t.id === threadId);
      if (!target) return;
      const nextStar = !target.isStarred;
      persistThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, isStarred: nextStar } : t))
      );
      void gmailClient
        .modifyLiveThread(
          threadId,
          nextStar ? ['STARRED'] : [],
          nextStar ? [] : ['STARRED']
        )
        .catch(() => {});
    },
    [threads, persistThreads]
  );

  const handleToggleUnread = useCallback(
    (threadId: string) => {
      const target = threads.find((t) => t.id === threadId);
      if (!target) return;
      const nextUnread = !target.isUnread;
      persistThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, isUnread: nextUnread } : t))
      );
      void gmailClient
        .modifyLiveThread(
          threadId,
          nextUnread ? ['UNREAD'] : [],
          nextUnread ? [] : ['UNREAD']
        )
        .catch(() => {});
    },
    [threads, persistThreads]
  );

  const triggerUndoToast = useCallback((action: UndoAction) => {
    setUndoAction(action);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => {
      setUndoAction(null);
    }, 5000);
  }, []);

  const handleArchive = useCallback(
    (threadId: string) => {
      const target = threads.find((t) => t.id === threadId);
      if (!target || target.folder === 'archive') return;

      const nextList = filteredThreads.filter((t) => t.id !== threadId);
      setSelectedThreadId(nextList[0]?.id ?? null);
      setMobileShowThread(false);

      persistThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? { ...t, folder: 'archive', isUnread: false } : t
        )
      );

      void gmailClient.modifyLiveThread(threadId, [], ['INBOX']).catch(() => {});

      triggerUndoToast({
        id: `undo_${Date.now()}`,
        type: 'archive',
        threadId,
        previousFolder: target.folder,
        previousUnread: target.isUnread,
        label: 'Цепочка перемещена в архив',
      });
    },
    [threads, filteredThreads, persistThreads, triggerUndoToast]
  );

  const handleDelete = useCallback(
    (threadId: string) => {
      const target = threads.find((t) => t.id === threadId);
      if (!target) return;

      const nextList = filteredThreads.filter((t) => t.id !== threadId);
      setSelectedThreadId(nextList[0]?.id ?? null);
      setMobileShowThread(false);

      if (target.folder === 'trash') {
        persistThreads((prev) => prev.filter((t) => t.id !== threadId));
        showNotice('Цепочка удалена навсегда');
        return;
      }

      persistThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, folder: 'trash' } : t))
      );

      void gmailClient.trashLiveThread(threadId).catch(() => {});

      triggerUndoToast({
        id: `undo_${Date.now()}`,
        type: 'trash',
        threadId,
        previousFolder: target.folder,
        previousUnread: target.isUnread,
        label: 'Цепочка перемещена в корзину',
      });
    },
    [threads, filteredThreads, persistThreads, triggerUndoToast, showNotice]
  );

  const handleUndo = useCallback(() => {
    if (!undoAction) return;
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);

    const { threadId, previousFolder, previousUnread } = undoAction;
    persistThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, folder: previousFolder, isUnread: previousUnread }
          : t
      )
    );
    setSelectedThreadId(threadId);
    setUndoAction(null);
    showNotice('Действие отменено');
  }, [undoAction, persistThreads, showNotice]);

  const handleSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const [loaded, health] = await Promise.all([
        gmailClient.loadThreads(),
        gmailClient.checkBackendHealth(),
      ]);
      setThreads(loaded);
      setIsAiConfigured(health.isAiConfigured);
      showNotice('Почта синхронизирована');
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Ошибка синхронизации почты'
      );
    } finally {
      setIsSyncing(false);
    }
  }, [showNotice]);

  const handleOpenComposeNew = useCallback(() => {
    setComposeInitial(undefined);
    setComposeOpen(true);
    setDrawerOpen(false);
  }, []);

  const handleOpenComposeReply = useCallback((thread: EmailThread) => {
    const latest = thread.messages[thread.messages.length - 1];
    const activeUser = gmailClient.getActiveUser();
    const recipient =
      latest && latest.from.email !== activeUser.email
        ? latest.from.email
        : latest?.to[0] ?? '';
    const replySubject = thread.subject.startsWith('Re:')
      ? thread.subject
      : `Re: ${thread.subject}`;

    setComposeInitial({
      to: recipient,
      subject: replySubject,
      body: '',
      replyToThreadId: thread.id,
    });
    setComposeOpen(true);
  }, []);

  const handleSendEmail = useCallback(
    async (payload: ComposePayload) => {
      const activeUser = gmailClient.getActiveUser();
      const nowIso = new Date().toISOString();
      const recipients = parseEmailList(payload.to);

      if (mode === 'LIVE' && isLiveSignedIn) {
        await gmailClient.sendLiveEmail(payload);
      }

      const newMessage = {
        id: `msg_${Date.now()}`,
        from: activeUser,
        to: recipients,
        cc: payload.cc ? parseEmailList(payload.cc) : undefined,
        date: nowIso,
        body: payload.body.trim(),
      };

      if (payload.replyToThreadId) {
        persistThreads((prev) =>
          prev.map((t) => {
            if (t.id !== payload.replyToThreadId) return t;
            const updatedMessages = [...t.messages, newMessage];
            return {
              ...t,
              updatedAt: nowIso,
              isUnread: false,
              messages: updatedMessages,
              aiSummary: buildExtractiveSummary(t.subject, updatedMessages),
            };
          })
        );
        showNotice('Ответ отправлен');
        return;
      }

      const newThreadId = `thr_${Date.now()}`;
      const cleanSubject = payload.subject.trim() || '(Без темы)';
      const newThread: EmailThread = {
        id: newThreadId,
        subject: cleanSubject,
        folder: 'sent',
        category: 'primary',
        isUnread: false,
        isStarred: false,
        labels: [],
        updatedAt: nowIso,
        aiSummary: buildExtractiveSummary(cleanSubject, [newMessage]),
        messages: [newMessage],
      };

      persistThreads((prev) => {
        const withoutDraft = payload.draftThreadId
          ? prev.filter((t) => t.id !== payload.draftThreadId)
          : prev;
        return [newThread, ...withoutDraft];
      });
      showNotice('Письмо отправлено');
    },
    [mode, isLiveSignedIn, persistThreads, showNotice]
  );

  const handleSaveDraft = useCallback(
    (payload: ComposePayload) => {
      const activeUser = gmailClient.getActiveUser();
      const nowIso = new Date().toISOString();
      const cleanSubject = payload.subject.trim() || '(Без темы)';
      const draftId = payload.draftThreadId ?? `thr_draft_${Date.now()}`;

      const draftThread: EmailThread = {
        id: draftId,
        subject: cleanSubject,
        folder: 'drafts',
        category: 'primary',
        isUnread: false,
        isStarred: false,
        labels: [],
        updatedAt: nowIso,
        aiSummary: 'Сохранённый черновик письма.',
        messages: [
          {
            id: `msg_${Date.now()}`,
            from: activeUser,
            to: parseEmailList(payload.to),
            date: nowIso,
            body: payload.body.trim(),
          },
        ],
      };

      persistThreads((prev) => [
        draftThread,
        ...prev.filter((t) => t.id !== draftId),
      ]);
      showNotice('Сохранено в черновики');
    },
    [persistThreads, showNotice]
  );

  const handleQuickReply = useCallback(
    async (threadId: string, body: string) => {
      const target = threads.find((t) => t.id === threadId);
      if (!target) return;
      const latest = target.messages[target.messages.length - 1];
      const activeUser = gmailClient.getActiveUser();
      const to =
        latest && latest.from.email !== activeUser.email
          ? latest.from.email
          : latest?.to[0] ?? 'team@studio.dev';

      await handleSendEmail({
        to,
        subject: target.subject.startsWith('Re:')
          ? target.subject
          : `Re: ${target.subject}`,
        body,
        replyToThreadId: threadId,
      });
    },
    [threads, handleSendEmail]
  );

  const handleRefreshSummary = useCallback(
    async (thread: EmailThread) => {
      setIsSummarizing(true);
      try {
        const result = await gmailClient.summarizeThread(thread);
        persistThreads((prev) =>
          prev.map((t) =>
            t.id === thread.id ? { ...t, aiSummary: result.summary } : t
          )
        );
      } finally {
        setIsSummarizing(false);
      }
    },
    [persistThreads]
  );

  const handleGenerateQuickDraft = useCallback(async (thread: EmailThread) => {
    setIsDraftingReply(true);
    try {
      const latest = thread.messages[thread.messages.length - 1];
      const result = await gmailClient.generateReplyDraft({
        subject: thread.subject,
        senderName: latest?.from.name ?? '',
        lastMessage: latest?.body ?? '',
      });
      return result.draft;
    } finally {
      setIsDraftingReply(false);
    }
  }, []);

  const handleGenerateComposeDraft = useCallback(
    async (subject: string, to: string, body: string) => {
      setIsDraftingReply(true);
      try {
        const result = await gmailClient.generateReplyDraft({
          subject: subject || 'Рабочий вопрос',
          senderName: to.split('@')[0] || '',
          lastMessage: body,
          instruction: body || 'Подготовь короткое деловое письмо.',
        });
        return result.draft;
      } finally {
        setIsDraftingReply(false);
      }
    },
    []
  );

  const handleConnectLive = useCallback(async () => {
    try {
      const { email } = await gmailClient.signInLive();
      setIsLiveSignedIn(true);
      setMode('LIVE');
      setIsSyncing(true);
      const liveThreads = await gmailClient.loadThreads();
      setThreads(liveThreads);
      setSelectedThreadId(liveThreads[0]?.id ?? null);
      showNotice(`Подключён Gmail: ${email}`);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Не удалось подключить Gmail'
      );
    } finally {
      setIsSyncing(false);
    }
  }, [showNotice]);

  const handleSwitchToDemo = useCallback(async () => {
    gmailClient.signOutLive();
    setIsLiveSignedIn(false);
    setMode('SIMULATION');
    const demoThreads = await gmailClient.loadThreads();
    setThreads(demoThreads);
    setSelectedThreadId(demoThreads[0]?.id ?? null);
    showNotice('Переключено в Демо-режим');
  }, [showNotice]);

  const handleResetDemo = useCallback(async () => {
    const fresh = await gmailClient.resetSimulationData();
    setThreads(fresh);
    setActiveFolder('inbox');
    setActiveLabel(null);
    setActiveCategory('all');
    setSearchQuery('');
    setSelectedThreadId(fresh[0]?.id ?? null);
    showNotice('Демо-почта восстановлена');
  }, [showNotice]);

  const activeUser = gmailClient.getActiveUser();

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-[#FFFFFF] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
      {/* Desktop / iPad Landscape Persistent Collapsible Sidebar (>= 1024px) */}
      <div className="hidden lg:flex lg:shrink-0">
        <Sidebar
          activeFolder={activeFolder}
          activeLabel={activeLabel}
          labels={labels}
          unreadCounts={unreadCounts}
          theme={theme}
          mode={mode}
          hasLiveConfig={gmailClient.hasLiveConfig()}
          isLiveSignedIn={isLiveSignedIn}
          userEmail={activeUser.email}
          collapsed={sidebarCollapsed}
          onSelectFolder={handleSelectFolder}
          onSelectLabel={handleSelectLabel}
          onCompose={handleOpenComposeNew}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          onConnectLive={() => void handleConnectLive()}
          onSwitchToDemo={() => void handleSwitchToDemo()}
          onResetDemo={() => void handleResetDemo()}
        />
      </div>

      {/* Tablet Portrait & Compact Slide-Over Sidebar Drawer (< 1024px) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Меню папок"
        >
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">
            <Sidebar
              activeFolder={activeFolder}
              activeLabel={activeLabel}
              labels={labels}
              unreadCounts={unreadCounts}
              theme={theme}
              mode={mode}
              hasLiveConfig={gmailClient.hasLiveConfig()}
              isLiveSignedIn={isLiveSignedIn}
              userEmail={activeUser.email}
              collapsed={false}
              isDrawer
              onSelectFolder={handleSelectFolder}
              onSelectLabel={handleSelectLabel}
              onCompose={handleOpenComposeNew}
              onToggleTheme={() =>
                setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              onToggleCollapse={() => setDrawerOpen(false)}
              onCloseDrawer={() => setDrawerOpen(false)}
              onConnectLive={() => void handleConnectLive()}
              onSwitchToDemo={() => void handleSwitchToDemo()}
              onResetDemo={() => void handleResetDemo()}
            />
          </div>
        </div>
      )}

      {/* Middle Pane: ThreadList (360px on lg+, 320px on md, full-width on compact when list active) */}
      <div
        className={`h-full shrink-0 md:flex md:w-[320px] lg:w-[360px] ${
          mobileShowThread ? 'hidden' : 'flex w-full'
        }`}
      >
        {isLoading ? (
          <div className="flex h-full w-full flex-col gap-3 border-r border-[#E4E4E7] p-4 dark:border-[#27272A]">
            <div className="h-10 w-full animate-pulse rounded-xl bg-[#F4F4F5] dark:bg-[#18181B]" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-[#F4F4F5] dark:bg-[#18181B]" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-[#F4F4F5] dark:bg-[#18181B]" />
            <div className="h-16 w-full animate-pulse rounded-xl bg-[#F4F4F5] dark:bg-[#18181B]" />
          </div>
        ) : (
          <ThreadList
            threads={filteredThreads}
            selectedThreadId={selectedThreadId}
            activeFolder={activeFolder}
            activeLabel={activeLabel}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
            mode={mode}
            isSyncing={isSyncing}
            showMenuButton={true}
            onOpenMenu={() => setDrawerOpen(true)}
            onSelectThread={handleSelectThread}
            onToggleStar={handleToggleStar}
            onCategoryChange={setActiveCategory}
            onSearchChange={setSearchQuery}
            onSync={() => void handleSync()}
            onCompose={handleOpenComposeNew}
          />
        )}
      </div>

      {/* Right Pane: ThreadView (flex-1 on md+, full-width on compact when thread open) */}
      <div
        className={`h-full min-w-0 flex-1 md:flex ${
          mobileShowThread ? 'flex w-full' : 'hidden'
        }`}
      >
        <ThreadView
          thread={selectedThread}
          showBackButton={mobileShowThread}
          isSummarizing={isSummarizing}
          isDraftingReply={isDraftingReply}
          isAiConfigured={isAiConfigured}
          onBack={() => setMobileShowThread(false)}
          onToggleStar={handleToggleStar}
          onToggleUnread={handleToggleUnread}
          onArchive={handleArchive}
          onDelete={handleDelete}
          onOpenComposeReply={handleOpenComposeReply}
          onQuickReply={handleQuickReply}
          onRefreshSummary={handleRefreshSummary}
          onGenerateQuickDraft={handleGenerateQuickDraft}
        />
      </div>

      {/* Compose / Reply Sheet */}
      <ComposeModal
        isOpen={composeOpen}
        initialValues={composeInitial}
        isDraftingAi={isDraftingReply}
        onClose={() => setComposeOpen(false)}
        onSend={handleSendEmail}
        onSaveDraft={handleSaveDraft}
        onGenerateDraft={handleGenerateComposeDraft}
      />

      {/* 5-Second Bottom-Center Undo Toast (respects safe-area-inset-bottom) */}
      {undoAction && (
        <div
          role="status"
          aria-live="polite"
          data-testid="undo-toast"
          className="bottom-safe-toast fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#27272A] bg-[#18181B] px-4 py-1.5 text-sm text-[#FAFAFA] shadow-xl dark:border-[#3F3F46]"
        >
          <span className="whitespace-nowrap">{undoAction.label}</span>
          <button
            type="button"
            onClick={handleUndo}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-[#60A5FA] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#2563EB] whitespace-nowrap"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            <span>Отменить</span>
          </button>
        </div>
      )}

      {/* Subtle Transient Action Notice (when Undo toast is not active) */}
      {!undoAction && statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="bottom-safe-toast fixed left-1/2 z-40 -translate-x-1/2 rounded-2xl border border-[#27272A] bg-[#18181B] px-4 py-2.5 text-xs font-medium text-[#FAFAFA] shadow-lg whitespace-nowrap"
        >
          {statusNotice}
        </div>
      )}

      {/* Offline PWA Banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="assertive"
          className="bottom-safe-toast fixed left-4 z-50 flex items-center gap-2 rounded-xl border border-[#D97706]/40 bg-[#18181B] px-3.5 py-2 text-xs font-medium text-[#FAFAFA] shadow-lg"
        >
          <WifiOff className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          <span>Офлайн-режим — используется локальный кэш</span>
        </div>
      )}
    </div>
  );
}
