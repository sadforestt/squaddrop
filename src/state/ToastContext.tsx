import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

export type ToastTone = 'success' | 'info' | 'error';
export interface ToastData {
  id: number;
  text: string;
  tone: ToastTone;
}

type ShowToast = (text: string, tone?: ToastTone) => void;

const ShowToastContext = createContext<ShowToast | null>(null);
const ToastDataContext = createContext<ToastData | null>(null);

const VISIBLE_MS = 3000;

export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<ToastData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback<ShowToast>((text, tone = 'info') => {
    clearTimeout(timer.current);
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, text, tone }));
    timer.current = setTimeout(() => setToast(null), VISIBLE_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ShowToastContext.Provider value={showToast}>
      <ToastDataContext.Provider value={toast}>{children}</ToastDataContext.Provider>
    </ShowToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const context = useContext(ShowToastContext);
  if (!context) throw new Error('useToast braucht einen ToastProvider');
  return context;
}

export const useToastData = () => useContext(ToastDataContext);
