import React, { useState } from 'react';
import {
  Archive,
  Download,
  FileText,
  Inbox,
  LogIn,
  LogOut,
  Mail,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PenSquare,
  RotateCcw,
  Send,
  Share,
  Star,
  Sun,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { MailFolder, RuntimeMode, ThemeMode, UnreadCounts } from '../types/mail';

interface SidebarProps {
  activeFolder: MailFolder;
  activeLabel: string | null;
  labels: string[];
  unreadCounts: UnreadCounts;
  theme: ThemeMode;
  mode: RuntimeMode;
  hasLiveConfig: boolean;
  isLiveSignedIn: boolean;
  userEmail: string;
  collapsed: boolean;
  isDrawer?: boolean;
  onSelectFolder: (folder: MailFolder) => void;
  onSelectLabel: (label: string) => void;
  onCompose: () => void;
  onToggleTheme: () => void;
  onToggleCollapse: () => void;
  onCloseDrawer?: () => void;
  onConnectLive: () => void;
  onSwitchToDemo: () => void;
  onResetDemo: () => void;
}

const FOLDER_ITEMS: Array<{
  id: MailFolder;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'inbox', label: 'Входящие', icon: Inbox },
  { id: 'starred', label: 'Отмеченные', icon: Star },
  { id: 'sent', label: 'Отправленные', icon: Send },
  { id: 'drafts', label: 'Черновики', icon: FileText },
  { id: 'archive', label: 'Архив', icon: Archive },
  { id: 'trash', label: 'Корзина', icon: Trash2 },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeFolder,
  activeLabel,
  labels,
  unreadCounts,
  theme,
  mode,
  hasLiveConfig,
  isLiveSignedIn,
  userEmail,
  collapsed,
  isDrawer = false,
  onSelectFolder,
  onSelectLabel,
  onCompose,
  onToggleTheme,
  onToggleCollapse,
  onCloseDrawer,
  onConnectLive,
  onSwitchToDemo,
  onResetDemo,
}) => {
  const { isInstallable, isInstalled, isAppleTouch, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const isCompact = collapsed && !isDrawer;

  const getFolderCount = (folder: MailFolder): number => {
    return unreadCounts[folder];
  };

  return (
    <aside
      aria-label="Навигация по папкам"
      className={`flex h-full flex-col border-r border-[#E4E4E7] bg-[#F4F4F5] text-[#09090B] transition-[width] duration-200 dark:border-[#27272A] dark:bg-[#111113] dark:text-[#FAFAFA] pt-safe pb-safe pl-safe ${
        isDrawer ? 'w-[272px]' : isCompact ? 'w-[72px]' : 'w-[240px]'
      }`}
    >
      {/* Brand & Collapse / Close Header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-[#E4E4E7] px-3 dark:border-[#27272A] ${
          isCompact ? 'justify-center' : 'justify-between'
        }`}
      >
        {!isCompact && (
          <div className="flex min-w-0 items-center gap-2.5 pl-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="truncate text-[15px] font-semibold tracking-tight whitespace-nowrap">
              Почта Zero
            </span>
          </div>
        )}

        {isDrawer ? (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Закрыть меню"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#E4E4E7]/70 hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#27272A] dark:hover:text-[#FAFAFA]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCompact ? 'Развернуть боковую панель' : 'Свернуть боковую панель'}
            title={isCompact ? 'Развернуть панель' : 'Свернуть панель'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#E4E4E7]/70 hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#27272A] dark:hover:text-[#FAFAFA]"
          >
            {isCompact ? (
              <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Primary Compose Action */}
      <div className="p-3">
        <button
          type="button"
          onClick={onCompose}
          aria-label="Новое письмо"
          className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-3 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap ${
            isCompact ? 'px-0' : ''
          }`}
        >
          <PenSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!isCompact && <span>Новое письмо</span>}
        </button>
      </div>

      {/* Folders & Labels Navigation */}
      <nav className="mail-scroll flex-1 overflow-y-auto px-2 pb-3" aria-label="Папки и ярлыки">
        <ul className="space-y-0.5">
          {FOLDER_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeLabel === null && activeFolder === id;
            const count = getFolderCount(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onSelectFolder(id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={count > 0 ? `${label} (${count})` : label}
                  title={isCompact ? label : undefined}
                  className={`flex min-h-[44px] w-full items-center rounded-lg px-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isCompact ? 'justify-center px-0' : 'justify-between gap-2'
                  } ${
                    isActive
                      ? 'bg-[#E4E4E7] font-semibold text-[#09090B] dark:bg-[#27272A] dark:text-[#FAFAFA]'
                      : 'font-medium text-[#71717A] hover:bg-[#E4E4E7]/60 hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        isActive ? 'text-[#2563EB]' : ''
                      }`}
                      aria-hidden="true"
                    />
                    {!isCompact && <span className="truncate">{label}</span>}
                  </span>

                  {!isCompact && count > 0 && (
                    <span
                      data-testid={`folder-count-${id}`}
                      className={`tabular-nums text-xs ${
                        isActive
                          ? 'font-semibold text-[#09090B] dark:text-[#FAFAFA]'
                          : 'font-medium text-[#71717A] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Labels Section */}
        {!isCompact && labels.length > 0 && (
          <div className="mt-5 border-t border-[#E4E4E7] pt-4 dark:border-[#27272A]">
            <p className="mb-1.5 px-2.5 text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
              Ярлыки
            </p>
            <ul className="space-y-0.5">
              {labels.map((label) => {
                const isSelected = activeLabel === label;
                const unread = unreadCounts.labels[label] ?? 0;
                return (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => onSelectLabel(label)}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                        isSelected
                          ? 'bg-[#E4E4E7] font-semibold text-[#09090B] dark:bg-[#27272A] dark:text-[#FAFAFA]'
                          : 'font-medium text-[#71717A] hover:bg-[#E4E4E7]/60 hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Tag className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{label}</span>
                      </span>
                      {unread > 0 && (
                        <span className="tabular-nums text-xs text-[#71717A] dark:text-[#A1A1AA]">
                          {unread}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      {/* Footer: Mode Status, Theme Toggle, PWA Install */}
      <div className="shrink-0 space-y-1.5 border-t border-[#E4E4E7] p-2.5 dark:border-[#27272A]">
        {!isCompact && (
          <div className="px-2 py-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-[#09090B] dark:text-[#FAFAFA]">
                {userEmail}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
              {mode === 'LIVE' ? 'Подключён Gmail' : 'Локальный профиль'}
            </p>
          </div>
        )}

        {/* Mode Switch / Google Sign-In */}
        {mode === 'LIVE' && isLiveSignedIn ? (
          <button
            type="button"
            onClick={onSwitchToDemo}
            aria-label="Выйти из Gmail и перейти в демо-режим"
            title="Выйти в демо-режим"
            className={`flex min-h-[44px] w-full items-center rounded-lg px-2.5 text-xs font-medium text-[#71717A] transition-colors hover:bg-[#E4E4E7]/70 hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA] ${
              isCompact ? 'justify-center px-0' : 'gap-2.5'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Выйти в демо-режим</span>}
          </button>
        ) : hasLiveConfig ? (
          <button
            type="button"
            onClick={onConnectLive}
            aria-label="Войти через Google Gmail"
            title="Войти через Google"
            className={`flex min-h-[44px] w-full items-center rounded-lg px-2.5 text-xs font-medium text-[#2563EB] transition-colors hover:bg-[#2563EB]/10 ${
              isCompact ? 'justify-center px-0' : 'gap-2.5'
            }`}
          >
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCompact && <span className="truncate">Подключить Gmail</span>}
          </button>
        ) : (
          !isCompact && (
            <button
              type="button"
              onClick={onResetDemo}
              aria-label="Сбросить демо-данные"
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-[#71717A] transition-colors hover:bg-[#E4E4E7]/70 hover:text-[#09090B] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Сбросить демо-почту</span>
            </button>
          )
        )}

        {/* PWA Install Trigger */}
        {!isInstalled && (isInstallable || isAppleTouch) && (
          <button
            type="button"
            onClick={() => {
              if (isInstallable) {
                void install();
              } else {
                setShowIOSGuide(true);
              }
            }}
            aria-label="Установить приложение на экран Домой"
            title="Установить PWA"
            className={`flex min-h-[44px] w-full items-center rounded-lg px-2.5 text-xs font-medium text-[#2563EB] transition-colors hover:bg-[#2563EB]/10 ${
              isCompact ? 'justify-center px-0' : 'gap-2.5'
            }`}
          >
            {isInstallable ? (
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Share className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {!isCompact && (
              <span className="truncate">
                {isInstallable ? 'Установить PWA' : 'На экран «Домой»'}
              </span>
            )}
          </button>
        )}

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'
          }
          title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          className={`flex min-h-[44px] w-full items-center rounded-lg px-2.5 text-xs font-medium text-[#71717A] transition-colors hover:bg-[#E4E4E7]/70 hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#18181B] dark:hover:text-[#FAFAFA] ${
            isCompact ? 'justify-center px-0' : 'gap-2.5'
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {!isCompact && (
            <span className="truncate">
              {theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            </span>
          )}
        </button>
      </div>

      {/* iPadOS / iOS Safari Add to Home Screen Guide */}
      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] p-5 text-[#09090B] shadow-xl dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA]">
            <h2 id="ios-install-title" className="text-base font-semibold">
              Установка на iPad / iPhone
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#71717A] dark:text-[#A1A1AA]">
              1. Нажмите кнопку «Поделиться» в панели инструментов Safari.
              <br />
              2. Выберите пункт «На экран „Домой“».
              <br />
              3. Подтвердите добавление — Почта Zero откроется в полноэкранном
              режиме iPadOS.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#2563EB] text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
