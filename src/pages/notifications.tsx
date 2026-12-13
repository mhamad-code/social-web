import { useState } from "react";
import { Avatar } from "../components/avatar";
import { Icon } from "../components/icon";
import { ErrorState } from "../components/state";
import { showToast } from "../components/toast";
import { Link } from "../router";
import { getNotifications, readNotifications } from "../lib/api";
import type { NotificationItem } from "../lib/api/types";
import { normalizeUser, timeAgo } from "../lib/format";
import { useAsync } from "../lib/hooks";

function normalize(item: Record<string, unknown>): NotificationItem | null {
  if (!item || typeof item !== "object") return null;
  const actor = normalizeUser(item.actor) ?? normalizeUser(item.user);
  return {
    id: (item.id as NotificationItem["id"]) ?? Math.random().toString(36),
    type: typeof item.type === "string" ? item.type : typeof item.kind === "string" ? item.kind : "",
    read: item.read === true || Boolean(item.read_at),
    actor,
    post: (item.post as NotificationItem["post"]) ?? null,
    created_at: typeof item.created_at === "string" ? item.created_at : undefined,
  };
}

function messageFor(type?: string | null) {
  const value = (type ?? "").toLowerCase();
  if (value.includes("follow")) return "بدأ بمتابعتك";
  if (value.includes("like")) return "أعجب بمنشورك";
  if (value.includes("comment")) return "علّق على منشورك";
  if (value.includes("reply") || value.includes("mention")) return "أشار إليك في منشور";
  if (value.includes("message")) return "أرسل لك رسالة";
  return "تفاعل معك";
}

export function NotificationsPage() {
  const state = useAsync(() => getNotifications(1, 30), []);
  const [busy, setBusy] = useState(false);

  const items = (state.data?.items ?? []).map(normalize).filter((item): item is NotificationItem => Boolean(item));
  const unread = state.data?.unread ?? items.filter(item => !item.read).length;

  async function markRead() {
    if (busy) return;
    setBusy(true);
    try {
      await readNotifications();
      showToast("تم تعليم الإشعارات كمقروءة.");
      state.reload();
    } catch {
      showToast("تعذّر تعليم الإشعارات كمقروءة.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>الإشعارات</h1>
        {unread > 0 && <span className="head-meta">{unread} غير مقروء</span>}
        <button type="button" className="btn btn-sm btn-outline" onClick={() => void markRead()} disabled={busy || unread === 0}>
          {busy ? "جارٍ…" : "تعليم كمقروء"}
        </button>
      </div>

      {state.loading && <div className="skeleton" />}
      {state.error && <ErrorState message={state.error} onRetry={state.reload} />}
      {!state.loading && !state.error && items.length === 0 && (
        <div className="state"><Icon name="bell" size={40} /><h2>لا توجد إشعارات</h2><p>ستظهر هنا التفاعلات والمتابعات الجديدة.</p></div>
      )}

      {items.map(item => {
        const actor = item.actor;
        const content = (
          <>
            <Avatar src={actor?.profile_image} name={actor?.name} username={actor?.username} />
            <span>
              <span className="chat-row-top">
                <strong>{actor?.name || actor?.username || "مستخدم"}</strong>
                {actor?.username && <span className="muted">@{actor.username}</span>}
                <span className="muted">·</span>
                <span className="muted">{timeAgo(item.created_at)}</span>
              </span>
              <span className="chat-row-bubble">{messageFor(item.type)}</span>
              {item.post?.body && <span className="chat-row-bubble" style={{ color: "var(--x-muted)" }}>{item.post.body.slice(0, 90)}</span>}
            </span>
            {!item.read && <span className="badge" aria-label="غير مقروء">1</span>}
            {item.post && <Icon name="chevron" size={16} />}
          </>
        );
        return item.post
          ? <Link key={String(item.id)} to={`/post/${item.post.id}`} className="chat-row">{content}</Link>
          : actor
            ? <Link key={String(item.id)} to={`/u/${actor.username}`} className="chat-row">{content}</Link>
            : <div key={String(item.id)} className="chat-row">{content}</div>;
      })}
    </>
  );
}
