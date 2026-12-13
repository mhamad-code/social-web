import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar } from "../components/avatar";
import { Icon } from "../components/icon";
import { ReportDialog } from "../components/report";
import { ErrorNotice, ErrorState, Spinner } from "../components/state";
import { showToast } from "../components/toast";
import { Link, navigate } from "../router";
import {
  acceptChat,
  getUser,
  deleteMessage,
  editMessage,
  getChat,
  listChats,
  loadMessageMedia,
  reactToMessage,
  readChat,
  rejectChat,
  sendMessage,
} from "../lib/api";
import type { Chat, Message } from "../lib/api/types";
import { errorText, expiryText, normalizeUser, reactionList, timeAgo } from "../lib/format";
import { useAction, useAsync, usePolling } from "../lib/hooks";
import { useMe } from "../lib/session-context";

const EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

// GET /chats returns { with, request, unread, last }. The public profile of the
// other account is loaded separately so the row shows a name and image.
function normalizeChat(entry: Record<string, unknown>): Chat | null {
  const username = typeof entry.with === "string" ? entry.with : typeof entry.username === "string" ? entry.username : "";
  if (!username) return null;
  const last = (entry.last ?? entry.last_message ?? null) as Message | null;
  return {
    username,
    last_message: last,
    unread: Number(entry.unread ?? 0) || 0,
    request: entry.request === true,
  };
}

export function ChatsPage() {
  const state = useAsync(async () => {
    const entries = await listChats();
    const chats = entries.map(normalizeChat).filter((chat): chat is Chat => Boolean(chat));
    const profiles = await Promise.all(chats.map(chat => getUser(chat.username).catch(() => null)));
    return chats.map((chat, index) => ({ ...chat, user: profiles[index] ?? undefined }));
  }, []);

  if (state.loading) return <><div className="page-head"><h1>الرسائل</h1></div><div className="skeleton" /></>;
  if (state.error) return <><div className="page-head"><h1>الرسائل</h1></div><ErrorState message={state.error} onRetry={state.reload} /></>;

  const chats = state.data ?? [];

  return (
    <>
      <div className="page-head">
        <h1>الرسائل</h1>
        <button type="button" className="icon-btn" aria-label="تحديث" onClick={state.reload}><Icon name="reload" size={18} /></button>
      </div>
      {chats.length === 0 && (
        <div className="state">
          <Icon name="message" size={44} />
          <h2>لا توجد محادثات</h2>
          <p>افتح ملف مستخدم واضغط «رسالة» لبدء محادثة.</p>
        </div>
      )}
      {chats.map(chat => (
        <Link key={chat.username} to={`/chats/${chat.username}`} className={`chat-row${chat.unread ? " unread" : ""}`}>
          <Avatar src={chat.user?.profile_image} name={chat.user?.name ?? chat.username} username={chat.username} />
          <span>
            <span className="chat-row-top">
              <strong>{chat.user?.name || chat.username}</strong>
              <span className="muted">@{chat.username}</span>
              <span className="muted">·</span>
              <span className="muted">{timeAgo(chat.last_message?.created_at)}</span>
              {chat.request && <span className="badge" style={{ background: "#6d5ce7" }}>طلب</span>}
            </span>
            <span className="chat-row-bubble">
              {chat.last_message
                ? chat.last_message.text || (chat.last_message.has_media ? "📎 مرفق" : "رسالة")
                : "لا توجد رسائل بعد"}
            </span>
          </span>
          {(chat.unread ?? 0) > 0 && <span className="badge">{(chat.unread ?? 0) > 99 ? "99+" : chat.unread}</span>}
        </Link>
      ))}
    </>
  );
}

export function ChatThreadPage({ username }: { username: string }) {
  const me = useMe();
  const initial = useAsync(() => getChat(username), [username]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [request, setRequest] = useState(false);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [ttl, setTtl] = useState("");
  const [once, setOnce] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [reacting, setReacting] = useState<string | null>(null);
  const [reporting, setReporting] = useState<Message | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [media, setMedia] = useState<Record<string, string>>({});
  const [mediaError, setMediaError] = useState("");
  const action = useAction();
  const bottom = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = () => getChat(username).then(page => {
    setMessages(page.messages);
    setRequest(page.request);
  }).catch(() => undefined);

  useEffect(() => {
    if (!initial.data) return;
    setMessages(initial.data.messages);
    setRequest(initial.data.request);
    readChat(username).catch(() => undefined);
  }, [initial.data, username]);

  usePolling(() => { if (document.visibilityState === "visible") void refresh(); }, 5000, true);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  if (initial.loading) return <><div className="page-head"><h1>@{username}</h1></div><Spinner label="جارٍ تحميل المحادثة" /></>;
  if (initial.error) return <><div className="page-head"><h1>@{username}</h1></div><ErrorState message={initial.error} onRetry={initial.reload} /></>;
  if (request) {
    return (
      <>
        <div className="page-head">
          <button type="button" className="icon-btn" aria-label="رجوع" onClick={() => navigate("/chats")}><Icon name="back" size={20} /></button>
          <h1>@{username}</h1>
        </div>
        <div className="state">
          <Icon name="message" size={40} />
          <h2>طلب محادثة</h2>
          <p>قبل الطلب لتتمكّن من الرد على الرسائل. يمكنك أيضاً رفض الطلب.</p>
          <div className="form-row">
            <button type="button" className="btn btn-primary" onClick={async () => {
              try { await acceptChat(username); showToast("قُبل طلب المحادثة."); navigate(`/chats/${username}`, { replace: true }); initial.reload(); }
              catch (error) { showToast(errorText(error)); }
            }}>قبول</button>
            <button type="button" className="btn btn-outline" onClick={async () => {
              try { await rejectChat(username); showToast("رُفض طلب المحادثة."); navigate("/chats"); }
              catch (error) { showToast(errorText(error)); }
            }}>رفض</button>
          </div>
        </div>
      </>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() && !file) return;
    const payload = { text: text.trim() || undefined, file, ttl: ttl ? Number(ttl) : null, once, replyTo: replyTo?.id ?? null };
    const ok = await action.run(() => sendMessage(username, payload));
    if (!ok) return;
    setText("");
    setFile(null);
    setOnce(false);
    setReplyTo(null);
    setTtl("");
    if (fileInput.current) fileInput.current.value = "";
    await refresh();
  }

  async function showMedia(message: Message) {
    setMediaError("");
    if (message.media_url) {
      setMedia(current => ({ ...current, [String(message.id)]: message.media_url as string }));
      return;
    }
    try {
      const url = await loadMessageMedia(username, message.id);
      setMedia(current => ({ ...current, [String(message.id)]: url }));
    } catch (error) {
      setMediaError(errorText(error));
    }
  }

  async function saveEdit(message: Message) {
    if (!editing || !editing.text.trim()) return;
    try {
      await editMessage(username, message.id, editing.text.trim());
      setMessages(items => items.map(item => (String(item.id) === String(message.id) ? { ...item, text: editing.text.trim(), edited: true } : item)));
      setEditing(null);
      showToast("حُفظت الرسالة.");
    } catch (error) {
      showToast(errorText(error));
    }
  }

  async function removeMessage(message: Message) {
    if (!window.confirm("هل تريد حذف هذه الرسالة؟")) return;
    try {
      await deleteMessage(username, message.id);
      setMessages(items => items.filter(item => String(item.id) !== String(message.id)));
      showToast("حُذفت الرسالة.");
    } catch (error) {
      showToast(errorText(error));
    }
  }

  async function react(message: Message, emoji: string) {
    try {
      await reactToMessage(username, message.id, emoji);
      setReacting(null);
      await refresh();
    } catch (error) {
      showToast(errorText(error));
    }
  }

  const fromUser = (message: Message) => (message.from && typeof message.from === "object" ? message.from : null);
  const isMine = (message: Message) => {
    const sender = fromUser(message);
    if (sender) return sender.id === me.id || sender.username === me.username;
    // The API sends the sender username as a plain string.
    return String(message.from) === me.username || String(message.from) === String(me.id);
  };

  return (
    <>
      <div className="page-head">
        <button type="button" className="icon-btn" aria-label="رجوع" onClick={() => navigate("/chats")}><Icon name="back" size={20} /></button>
        <h1 style={{ fontSize: "1.05rem" }}>@{username}</h1>
        <Link to={`/u/${username}`} className="btn btn-sm btn-outline">الملف</Link>
      </div>

      <div className="chat-thread">
        {messages.length === 0 && <div className="state"><h2>لا توجد رسائل</h2><p>اكتب أول رسالة لبدء المحادثة.</p></div>}
        {messages.map(message => {
          const mine = isMine(message);
          const sender = fromUser(message);
          const reactions = reactionList(message.reactions);
          const key = String(message.id);
          const onceLocked = message.once === true && !mine && message.viewed !== true && !revealed[key];
          const onceGone = message.once === true && !mine && message.viewed === true && !revealed[key];
          const editingThis = editing && editing.id === key;
          const replyPreview = message.replyTo && typeof message.replyTo === "object" ? (message.replyTo.text || "رسالة") : null;

          return (
            <div key={key} className={`bubble${mine ? " mine" : ""}`}>
              {!mine && <Avatar src={sender?.profile_image} name={sender?.name} username={sender?.username} size={30} />}
              <div className="bubble-body">
                {replyPreview && <div className="reply-quote">رد على: {replyPreview}</div>}
                {message.has_media && (
                  <div className="bubble-media">
                    {media[key]
                      ? (/\.(mp4|webm|ogg|mp3|m4a|wav)(\?|$)/i.test(media[key]) ? <video controls src={media[key]} style={{ maxWidth: "100%" }} /> : <img src={media[key]} alt="مرفق المحادثة" />)
                      : <button type="button" className="btn btn-sm btn-outline" onClick={() => void showMedia(message)}><Icon name="download" size={16} />عرض المرفق</button>}
                  </div>
                )}
                {editingThis ? (
                  <div className="form" style={{ minWidth: 220 }}>
                    <textarea className="textarea" style={{ minHeight: 60 }} value={editing.text} onChange={event => setEditing({ ...editing, text: event.target.value })} aria-label="تعديل الرسالة" />
                    <div className="form-row" style={{ justifyContent: "flex-end" }}>
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => setEditing(null)}>إلغاء</button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => void saveEdit(message)} disabled={!editing.text.trim()}>حفظ</button>
                    </div>
                  </div>
                ) : onceLocked ? (
                  <button type="button" className="btn btn-sm btn-outline" onClick={() => setRevealed(current => ({ ...current, [key]: true }))}>
                    <Icon name="eye" size={16} />رسالة تُعرض مرة واحدة — اضغط للعرض
                  </button>
                ) : onceGone ? (
                  <span className="hint">تم عرض هذه الرسالة مرة واحدة.</span>
                ) : (
                  message.text && <span>{message.text}</span>
                )}

                {!onceLocked && !onceGone && !editingThis && message.text && message.once === true && <div className="hint" style={{ marginTop: 4 }}>رسالة تُعرض مرة واحدة</div>}
                {message.expires && <div className="hint" style={{ marginTop: 4 }}>رسالة مؤقتة — {expiryText(message.expires)}</div>}

                {reactions.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
                    {reactions.map(reaction => (
                      <span key={reaction.emoji} className="badge" style={{ background: "#22303a", color: "var(--x-text)", fontWeight: 500 }}>{reaction.emoji} {reaction.count}</span>
                    ))}
                  </div>
                )}

                <div className="bubble-meta">
                  <span>{timeAgo(message.created_at)}</span>
                  {message.edited && <span>مُعدّلة</span>}
                  <span className="bubble-menu">
                    <button type="button" aria-label="رد" onClick={() => setReplyTo(message)}>↩</button>
                    <button type="button" aria-label="تفاعل" onClick={() => setReacting(reacting === key ? null : key)}>☺</button>
                    {mine && !message.once && <button type="button" aria-label="تعديل" onClick={() => setEditing({ id: key, text: message.text ?? "" })}><Icon name="edit" size={13} /></button>}
                    {mine && <button type="button" aria-label="حذف" onClick={() => void removeMessage(message)}><Icon name="trash" size={13} /></button>}
                    {!mine && <button type="button" aria-label="إبلاغ" onClick={() => setReporting(message)}><Icon name="flag" size={13} /></button>}
                  </span>
                </div>

                {reacting === key && (
                  <div style={{ display: "flex", gap: 2, marginTop: 6 }}>
                    {EMOJIS.map(emoji => (
                      <button key={emoji} type="button" className="icon-btn" style={{ width: 30, height: 30 }} aria-label={`تفاعل ${emoji}`} onClick={() => void react(message, emoji)}>{emoji}</button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <form className="chat-form" onSubmit={submit}>
        {replyTo && (
          <div className="reply-quote" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>رد على: {replyTo.text || "رسالة"}</span>
            <button type="button" className="icon-btn" aria-label="إلغاء الرد" onClick={() => setReplyTo(null)}><Icon name="close" size={14} /></button>
          </div>
        )}
        {file && <div className="hint">مرفق: {file.name} <button type="button" className="btn btn-sm btn-outline" onClick={() => { setFile(null); if (fileInput.current) fileInput.current.value = ""; }}>إزالة</button></div>}
        <div className="chat-form-row">
          <input ref={fileInput} className="sr-only" type="file" aria-label="إرفاق ملف" onChange={event => setFile(event.target.files?.[0] ?? null)} />
          <button type="button" className="icon-btn" aria-label="إرفاق ملف" onClick={() => fileInput.current?.click()}><Icon name="attachment" size={20} /></button>
          <label className="sr-only" htmlFor="chat-text">اكتب رسالة</label>
          <textarea id="chat-text" value={text} onChange={event => setText(event.target.value)} placeholder="اكتب رسالة" rows={1} onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }} />
          <button type="submit" className="btn btn-primary" disabled={action.busy || (!text.trim() && !file)} aria-label="إرسال">
            <Icon name="send" size={18} />
          </button>
        </div>
        <div className="chat-options">
          <label>
            <Icon name="clock" size={14} />
            رسالة مؤقتة
            <select value={ttl} onChange={event => setTtl(event.target.value)} aria-label="مدة الرسالة المؤقتة">
              <option value="">بلا مؤقت</option>
              <option value="3600">ساعة</option>
              <option value="86400">يوم</option>
              <option value="604800">أسبوع</option>
            </select>
          </label>
          <label><input type="checkbox" checked={once} onChange={event => setOnce(event.target.checked)} /> تُعرض مرة واحدة</label>
        </div>
        <ErrorNotice message={action.error || mediaError} />
      </form>
      {reporting && <ReportDialog type="message" target={reporting.id} label="الرسالة" onClose={() => setReporting(null)} />}
    </>
  );
}
