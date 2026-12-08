import { useEffect } from "react";
import styles from "./Toast.module.css";

export function Toast({ message, onDismiss }: { message: string; onDismiss: (message: string) => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => onDismiss(""), 3300);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div role="status" aria-atomic="true" className="pointer-events-none fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-[10000] flex justify-center">
      {message && (
        <div key={message} className={`${styles.aviso} max-w-sm rounded-xl border border-slate-600 bg-slate-900/95 px-4 py-3 text-center text-sm font-medium text-slate-100 shadow-lg shadow-black/40`}>
          {message}
        </div>
      )}
    </div>
  );
}
