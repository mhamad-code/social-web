import type { ReactNode } from "react";
import { Icon } from "./icon";

export function Spinner({ label = "جارٍ التحميل" }: { label?: string }) {
  return (
    <div className="loading-row" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({ icon = "image", title, description, action }: {
  icon?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state">
      <Icon name={icon} size={44} />
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state" role="alert">
      <Icon name="alert" size={40} />
      <h2>تعذّر تحميل المحتوى</h2>
      <p>{message}</p>
      {onRetry && <button type="button" className="btn btn-outline" onClick={onRetry}>إعادة المحاولة</button>}
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  if (!message) return null;
  return <p className="alert alert-error" role="alert">{message}</p>;
}
