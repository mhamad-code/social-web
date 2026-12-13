import { useCallback, useEffect, useState } from "react";
import { Icon } from "../components/icon";
import { ErrorNotice, ErrorState, Spinner } from "../components/state";
import { showToast } from "../components/toast";
import { banUser, deleteAdminReport, getAdminReports, unbanUser, type AdminReport } from "../lib/api";
import { ApiError } from "../lib/api/client";
import { errorText, fullDate } from "../lib/format";

// The API sends the report type in English; the screen shows Arabic.
const TYPE_LABELS: Record<string, string> = {
  post: "منشور",
  comment: "تعليق",
  user: "مستخدم",
  message: "رسالة",
};

function typeLabel(type?: string | null) {
  const value = (type ?? "").toLowerCase();
  return TYPE_LABELS[value] ?? (value ? type : "غير معروف");
}

// The server decides who is an administrator: 200 = allowed, 401 = signed out,
// 403 = not the administrator. The screen only reflects that answer.
type Access = "loading" | "ok" | "denied" | "expired" | "error";

function reportDate(report: AdminReport) {
  return typeof report.created_at === "string" && report.created_at ? fullDate(report.created_at) : "";
}

export function AdminReportsPage() {
  const [access, setAccess] = useState<Access>("loading");
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<AdminReport | null>(null);
  const [banTarget, setBanTarget] = useState<AdminReport | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getAdminReports();
      setReports(list);
      setAccess("ok");
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 403) setAccess("denied");
      else if (status === 401) setAccess("expired");
      else {
        setError(errorText(err));
        setAccess(previous => (previous === "ok" ? previous : "error"));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (access === "loading") {
    return (
      <>
        <div className="page-head"><h1>إدارة البلاغات</h1></div>
        <Spinner label="جارٍ التحقق من صلاحية الوصول" />
      </>
    );
  }

  if (access === "denied") {
    return (
      <>
        <div className="page-head"><h1>إدارة البلاغات</h1></div>
        <div className="state">
          <Icon name="lock" size={44} />
          <h2>لا تملك صلاحية الوصول</h2>
          <p>هذه الصفحة متاحة لحساب المشرف فقط.</p>
        </div>
      </>
    );
  }

  if (access === "expired") {
    return (
      <>
        <div className="page-head"><h1>إدارة البلاغات</h1></div>
        <div className="state">
          <Icon name="lock" size={44} />
          <h2>الجلسة غير صالحة</h2>
          <p>سجّل الدخول من جديد، ثم عد إلى هذه الصفحة.</p>
        </div>
      </>
    );
  }

  if (access === "error" && reports.length === 0) {
    return (
      <>
        <div className="page-head"><h1>إدارة البلاغات</h1></div>
        <ErrorState message={error} onRetry={() => void load()} />
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>إدارة البلاغات</h1>
        {reports.length > 0 && <span className="head-meta">{reports.length} بلاغ</span>}
        <button type="button" className="icon-btn" aria-label="تحديث قائمة البلاغات" title="تحديث" onClick={() => void load()} disabled={loading}>
          <Icon name="reload" size={18} />
        </button>
      </div>

      {error && <div style={{ padding: "12px 16px" }}><ErrorNotice message={error} /></div>}
      {loading && reports.length > 0 && <Spinner label="جارٍ التحديث" />}

      {!loading && reports.length === 0 && (
        <div className="state">
          <Icon name="flag" size={44} />
          <h2>لا توجد بلاغات</h2>
          <p>لم يصل أي بلاغ إلى الإدارة حتى الآن.</p>
        </div>
      )}

      <div className="report-list">
        {reports.map((item, index) => {
          const date = reportDate(item);
          return (
            <article className="report-card" key={String(item.id ?? index)}>
              <header className="report-card-head">
                <span className={`chip chip-${(item.type ?? "").toLowerCase()}`}>{typeLabel(item.type)}</span>
                <span className="report-id">#{String(item.id)}</span>
                {date && <time className="report-date">{date}</time>}
              </header>

              <dl className="report-facts">
                <div>
                  <dt>أرسل البلاغ</dt>
                  <dd>@{item.from}</dd>
                </div>
                <div>
                  <dt>العنصر المستهدف</dt>
                  <dd className="report-target">{String(item.target)}</dd>
                </div>
              </dl>

              <p className="report-reason">{item.reason}</p>

              <div className="report-actions">
                <button type="button" className="btn btn-sm btn-outline" onClick={() => setBanTarget(item)}>
                  <Icon name="lock" size={15} />
                  حظر / إلغاء حظر
                </button>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleting(item)}>
                  <Icon name="trash" size={15} />
                  حذف البلاغ
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {deleting && (
        <DeleteReportDialog
          report={deleting}
          onClose={() => setDeleting(null)}
          onDone={() => { setDeleting(null); void load(); }}
        />
      )}

      {banTarget && (
        <BanDialog
          report={banTarget}
          onClose={() => setBanTarget(null)}
          onDone={() => { setBanTarget(null); void load(); }}
        />
      )}
    </>
  );
}

function DeleteReportDialog({ report, onClose, onDone }: { report: AdminReport; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await deleteAdminReport(report.id);
      showToast("تم حذف البلاغ.");
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-report-title" onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div className="modal">
        <div className="modal-head">
          <Icon name="trash" size={20} />
          <h2 id="delete-report-title">حذف البلاغ</h2>
          <button type="button" className="icon-btn" aria-label="إغلاق" onClick={onClose} disabled={busy}><Icon name="close" size={18} /></button>
        </div>
        <p>سيُحذف البلاغ رقم <strong className="report-target">{String(report.id)}</strong> نهائياً. لا يمكن التراجع عن هذه العملية.</p>
        <ErrorNotice message={error} />
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>إلغاء</button>
          <button type="button" className="btn btn-danger" onClick={() => void confirm()} disabled={busy}>{busy ? "جارٍ الحذف…" : "حذف البلاغ"}</button>
        </div>
      </div>
    </div>
  );
}

// A report names the reporter, not the reported account, so the moderator types
// the username. It is prefilled only when the target already is a username.
function defaultUsername(report: AdminReport) {
  const target = String(report.target ?? "").trim();
  if ((report.type ?? "").toLowerCase() === "user" && target && !/^\d+$/.test(target)) return target;
  return "";
}

function BanDialog({ report, onClose, onDone }: { report: AdminReport; onClose: () => void; onDone: () => void }) {
  const [username, setUsername] = useState(() => defaultUsername(report));
  const [busy, setBusy] = useState<"ban" | "unban" | null>(null);
  const [error, setError] = useState("");

  async function run(action: "ban" | "unban") {
    const name = username.trim().replace(/^@/, "");
    if (!name || busy) return;
    setBusy(action);
    setError("");
    try {
      if (action === "ban") await banUser(name);
      else await unbanUser(name);
      showToast(action === "ban" ? `تم حظر @${name}.` : `تم إلغاء حظر @${name}.`);
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ban-title" onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div className="modal">
        <div className="modal-head">
          <Icon name="lock" size={20} />
          <h2 id="ban-title">حظر مستخدم</h2>
          <button type="button" className="icon-btn" aria-label="إغلاق" onClick={onClose} disabled={Boolean(busy)}><Icon name="close" size={18} /></button>
        </div>
        <div className="field">
          <label htmlFor="ban-username">اسم المستخدم</label>
          <input
            id="ban-username"
            className="input"
            value={username}
            onChange={event => setUsername(event.target.value)}
            placeholder="username"
            autoFocus
            dir="ltr"
          />
          <p className="hint">البلاغ يوضّح المُبلِّغ لا صاحب الحساب. اكتب اسم المستخدم الذي تريد حظره أو إلغاء حظره.</p>
        </div>
        <ErrorNotice message={error} />
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={Boolean(busy)}>إغلاق</button>
          <button type="button" className="btn btn-outline" onClick={() => void run("unban")} disabled={Boolean(busy) || !username.trim()}>
            {busy === "unban" ? "جارٍ الإلغاء…" : "إلغاء الحظر"}
          </button>
          <button type="button" className="btn btn-danger" onClick={() => void run("ban")} disabled={Boolean(busy) || !username.trim()}>
            {busy === "ban" ? "جارٍ الحظر…" : "حظر"}
          </button>
        </div>
      </div>
    </div>
  );
}
