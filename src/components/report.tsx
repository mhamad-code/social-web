import { useState, type FormEvent } from "react";
import { report, type ReportType } from "../lib/api";
import { useAction } from "../lib/hooks";
import { showToast } from "./toast";
import { ErrorNotice } from "./state";
import { Icon } from "./icon";

export function ReportDialog({ type, target, label, onClose }: {
  type: ReportType;
  target: string | number;
  label: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const action = useAction();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) return;
    const ok = await action.run(() => report({ type, target, reason: reason.trim() }));
    if (ok) {
      showToast("تم إرسال الإبلاغ.");
      onClose();
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="report-title" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <Icon name="flag" size={20} />
          <h2 id="report-title">الإبلاغ عن {label}</h2>
          <button type="button" className="icon-btn" aria-label="إغلاق" onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
        <div className="field">
          <label htmlFor="report-reason">سبب الإبلاغ</label>
          <textarea id="report-reason" className="textarea" value={reason} onChange={event => setReason(event.target.value)} maxLength={500} required placeholder="اشرح سبب الإبلاغ باختصار" autoFocus />
        </div>
        <ErrorNotice message={action.error} />
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>إلغاء</button>
          <button type="submit" className="btn btn-primary" disabled={action.busy || !reason.trim()}>{action.busy ? "جارٍ الإرسال…" : "إرسال الإبلاغ"}</button>
        </div>
      </form>
    </div>
  );
}
