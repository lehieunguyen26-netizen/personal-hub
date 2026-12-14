'use client';

import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; text: string }
interface ConfirmOpts { title: string; message?: string; confirmText?: string; danger?: boolean }

interface UiCtx {
  toast: (text: string, kind?: ToastKind) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
}

const Ctx = createContext<UiCtx | null>(null);

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<ConfirmOpts | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const idRef = useRef(0);

  const toast = useCallback((text: string, kind: ToastKind = 'success') => {
    const id = ++idRef.current;
    setToasts((t) => [...t.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3200);
  }, []);

  const confirm = useCallback((opts: ConfirmOpts) => {
    setDialog(opts);
    return new Promise<boolean>((res) => {
      resolver.current = res;
    });
  }, []);

  const close = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setDialog(null);
  };

  const icon = (k: ToastKind) =>
    k === 'success' ? <CheckCircle2 className="h-4 w-4 text-mountain" /> : k === 'error' ? <XCircle className="h-4 w-4 text-cinnabar" /> : <Info className="h-4 w-4 text-gold-dark" />;

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="glass pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl px-4 py-2.5 text-sm text-wood shadow-paper page-enter">
            <span className="mt-0.5 shrink-0">{icon(t.kind)}</span>
            <span className="flex-1">{t.text}</span>
            <button className="text-wood/50 hover:text-wood" onClick={() => setToasts((x) => x.filter((i) => i.id !== t.id))} aria-label="Đóng">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <Modal open={!!dialog} onClose={() => close(false)} title={dialog?.title || ''} size="sm">
        <div className="space-y-4">
          <div className="flex gap-3">
            <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${dialog?.danger ? 'text-cinnabar' : 'text-gold-dark'}`} />
            <p className="text-sm text-wood/85">{dialog?.message || 'Bạn có chắc chắn muốn thực hiện thao tác này?'}</p>
          </div>
          <div className="flex justify-end gap-2">
            <button className="btn-soft" onClick={() => close(false)}>Hủy</button>
            <button className={dialog?.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)} autoFocus>
              {dialog?.confirmText || 'Đồng ý'}
            </button>
          </div>
        </div>
      </Modal>
    </Ctx.Provider>
  );
}

export function useUi() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useUi phải nằm trong UiProvider');
  return c;
}
