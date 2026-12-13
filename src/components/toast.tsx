import { useEffect, useState } from "react";
import { Icon } from "./icon";

const TOAST_EVENT = "social-toast";
let toastId = 0;
type Toast = { id: number; message: string };

export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent<Toast>(TOAST_EVENT, { detail: { id: ++toastId, message } }));
}

export function ToastViewport() {
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    function receive(event: Event) {
      setToast((event as CustomEvent<Toast>).detail);
    }
    window.addEventListener(TOAST_EVENT, receive);
    return () => window.removeEventListener(TOAST_EVENT, receive);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div className="toast">
          <Icon name="check" size={18} />
          <span>{toast.message}</span>
          <button type="button" aria-label="إغلاق التنبيه" onClick={() => setToast(null)}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
