import React, { useEffect, useState } from 'react';
import { Save, Send, Wand2, X } from 'lucide-react';
import type { ComposePayload } from '../types/mail';
import { validateComposePayload } from '../utils/mailLogic';

interface ComposeModalProps {
  isOpen: boolean;
  initialValues?: Partial<ComposePayload>;
  isDraftingAi: boolean;
  onClose: () => void;
  onSend: (payload: ComposePayload) => Promise<void>;
  onSaveDraft: (payload: ComposePayload) => void;
  onGenerateDraft: (subject: string, to: string, body: string) => Promise<string>;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  isOpen,
  initialValues,
  isDraftingAi,
  onClose,
  onSend,
  onSaveDraft,
  onGenerateDraft,
}) => {
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTo(initialValues?.to ?? '');
    setCc(initialValues?.cc ?? '');
    setSubject(initialValues?.subject ?? '');
    setBody(initialValues?.body ?? '');
    setValidationError(null);
    setIsSending(false);
  }, [isOpen, initialValues]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: ComposePayload = {
      to,
      cc: cc.trim() || undefined,
      subject,
      body,
      replyToThreadId: initialValues?.replyToThreadId,
      draftThreadId: initialValues?.draftThreadId,
    };

    const result = validateComposePayload(payload);
    if (!result.valid) {
      setValidationError(result.error ?? 'Проверьте заполненные поля.');
      return;
    }

    setValidationError(null);
    setIsSending(true);
    try {
      await onSend(payload);
      onClose();
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Ошибка отправки письма.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveDraftClick = () => {
    onSaveDraft({
      to,
      cc: cc.trim() || undefined,
      subject,
      body,
      draftThreadId: initialValues?.draftThreadId,
    });
    onClose();
  };

  const handleAiAssist = async () => {
    setValidationError(null);
    const text = await onGenerateDraft(subject, to, body);
    if (text) {
      setBody(text);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compose-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#E4E4E7] bg-[#FFFFFF] text-[#09090B] shadow-2xl sm:rounded-2xl dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] pb-safe">
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E4E4E7] px-4 dark:border-[#27272A]">
          <h2
            id="compose-modal-title"
            className="text-base font-semibold tracking-tight"
          >
            {initialValues?.replyToThreadId ? 'Ответ на письмо' : 'Новое письмо'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно письма"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:text-[#A1A1AA] dark:hover:bg-[#27272A] dark:hover:text-[#FAFAFA]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-1 flex-col overflow-y-auto"
        >
          <div className="space-y-3 p-4">
            <div>
              <label
                htmlFor="compose-to"
                className="mb-1 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]"
              >
                Кому
              </label>
              <input
                id="compose-to"
                type="email"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="name@company.com"
                autoComplete="email"
                className="min-h-[44px] w-full rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-sm text-[#09090B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#27272A] dark:bg-[#111113] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]"
              />
            </div>

            <div>
              <label
                htmlFor="compose-cc"
                className="mb-1 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]"
              >
                Копия (необязательно)
              </label>
              <input
                id="compose-cc"
                type="email"
                value={cc}
                onChange={(e) => {
                  setCc(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="team@company.com"
                className="min-h-[44px] w-full rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-sm text-[#09090B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#27272A] dark:bg-[#111113] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]"
              />
            </div>

            <div>
              <label
                htmlFor="compose-subject"
                className="mb-1 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]"
              >
                Тема
              </label>
              <input
                id="compose-subject"
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Тема письма"
                className="min-h-[44px] w-full rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-3.5 text-sm text-[#09090B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#27272A] dark:bg-[#111113] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]"
              />
            </div>

            <div>
              <label
                htmlFor="compose-body"
                className="mb-1 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]"
              >
                Сообщение
              </label>
              <textarea
                id="compose-body"
                rows={7}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Введите текст письма..."
                className="w-full resize-y rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] p-3.5 text-sm leading-relaxed text-[#09090B] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#27272A] dark:bg-[#111113] dark:text-[#FAFAFA] dark:placeholder:text-[#A1A1AA]"
              />
            </div>

            {validationError && (
              <div
                role="alert"
                data-testid="compose-validation-error"
                className="rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#F87171]"
              >
                {validationError}
              </div>
            )}
          </div>

          {/* Footer Toolbar */}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4E7] bg-[#F4F4F5]/60 px-4 py-3 dark:border-[#27272A] dark:bg-[#111113]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleAiAssist()}
                disabled={isDraftingAi}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-xs font-medium text-[#09090B] transition-colors hover:bg-[#E4E4E7]/60 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
              >
                <Wand2
                  className={`h-4 w-4 text-[#2563EB] ${
                    isDraftingAi ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                />
                <span>{isDraftingAi ? 'Генерация...' : 'ИИ-черновик'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveDraftClick}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-3 text-xs font-medium text-[#71717A] transition-colors hover:text-[#09090B] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:border-[#27272A] dark:bg-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#FAFAFA]"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>В черновики</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isSending ? 'Отправка...' : 'Отправить'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
