import { useEffect, useState, type FormEvent } from "react";
import { Avatar } from "../components/avatar";
import { Icon } from "../components/icon";
import { PostCard } from "../components/post-card";
import { ReportDialog } from "../components/report";
import { ErrorNotice, ErrorState, Spinner } from "../components/state";
import { showToast } from "../components/toast";
import { Link, navigate } from "../router";
import { addComment, deleteComment, editComment, getPost } from "../lib/api";
import type { Comment } from "../lib/api/types";
import { errorText, fullDate, timeAgo } from "../lib/format";
import { useAction, useAsync } from "../lib/hooks";
import { useMe } from "../lib/session-context";

export function PostPage({ id }: { id: string }) {
  const me = useMe();
  const state = useAsync(() => getPost(id), [id]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null);
  const [reporting, setReporting] = useState<Comment | null>(null);
  const add = useAction();

  useEffect(() => {
    if (state.data) setComments(Array.isArray(state.data.comments) ? state.data.comments : []);
  }, [state.data]);

  if (state.loading) return <Spinner label="جارٍ تحميل المنشور" />;
  if (state.error || !state.data) {
    return <ErrorState message={state.error || "لم يُعثر على المنشور."} onRetry={state.reload} />;
  }

  const post = state.data;

  async function submitComment(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    const ok = await add.run(async () => {
      await addComment(post.id, body.trim());
      setBody("");
      state.reload();
      showToast("أُضيف التعليق.");
    });
    if (!ok) return;
  }

  async function saveEdit(comment: Comment) {
    if (!editing || !editing.body.trim()) return;
    try {
      await editComment(post.id, comment.id, editing.body.trim());
      setComments(items => items.map(item => (String(item.id) === String(comment.id) ? { ...item, body: editing.body.trim() } : item)));
      setEditing(null);
      showToast("حُفظ التعديل.");
    } catch (error) {
      showToast(errorText(error));
    }
  }

  async function removeComment(comment: Comment) {
    if (!window.confirm("هل تريد حذف هذا التعليق؟")) return;
    try {
      await deleteComment(post.id, comment.id);
      setComments(items => items.filter(item => String(item.id) !== String(comment.id)));
      showToast("حُذف التعليق.");
    } catch (error) {
      showToast(errorText(error));
    }
  }

  return (
    <>
      <div className="page-head">
        <button type="button" className="icon-btn" aria-label="رجوع" onClick={() => (history.length > 1 ? history.back() : navigate("/"))}>
          <Icon name="back" size={20} />
        </button>
        <h1>المنشور</h1>
      </div>
      <PostCard post={post} onRemoved={() => navigate("/")} onChange={next => state.setData(next)} />

      <form className="composer" onSubmit={submitComment} style={{ borderBottom: 0 }}>
        <Avatar src={me.profile_image} name={me.name} username={me.username} />
        <div className="composer-body">
          <label className="sr-only" htmlFor="comment-input">اكتب تعليقاً</label>
          <textarea id="comment-input" value={body} onChange={event => setBody(event.target.value)} placeholder="اكتب تعليقاً" rows={2} required disabled={add.busy} />
          <div className="composer-bottom">
            <span className="hint">{comments.length} تعليق</span>
            <button type="submit" className="btn btn-primary" disabled={add.busy || !body.trim()}>{add.busy ? "جارٍ الإرسال…" : "تعليق"}</button>
          </div>
          <ErrorNotice message={add.error} />
        </div>
      </form>

      {comments.length === 0 && <div className="state"><h2>لا توجد تعليقات</h2><p>كن أول من يعلّق على هذا المنشور.</p></div>}

      {comments.map(comment => {
        const mine = comment.author?.id === me.id || comment.author?.username === me.username;
        const isEditing = editing && String(editing.id) === String(comment.id);
        return (
          <article className="post" key={String(comment.id)}>
            <Link to={`/u/${comment.author?.username ?? ""}`}>
              <Avatar src={comment.author?.profile_image} name={comment.author?.name} username={comment.author?.username} />
            </Link>
            <div className="post-main">
              <div className="post-head">
                <div className="post-who">
                  <Link to={`/u/${comment.author?.username ?? ""}`}><strong>{comment.author?.name || comment.author?.username}</strong></Link>
                  <span className="muted">@{comment.author?.username}</span>
                  {comment.created_at && <><span className="muted">·</span><time className="muted" dateTime={comment.created_at} title={fullDate(comment.created_at)}>{timeAgo(comment.created_at)}</time></>}
                </div>
                <details className="dropdown">
                  <summary aria-label="خيارات التعليق"><Icon name="menu" size={16} /></summary>
                  <div className="dropdown-menu" role="menu">
                    {mine && <button type="button" role="menuitem" onClick={() => setEditing({ id: String(comment.id), body: comment.body })}><Icon name="edit" size={16} />تعديل</button>}
                    {mine && <button type="button" role="menuitem" className="danger" onClick={() => void removeComment(comment)}><Icon name="trash" size={16} />حذف</button>}
                    {!mine && <button type="button" role="menuitem" onClick={() => setReporting(comment)}><Icon name="flag" size={16} />الإبلاغ</button>}
                  </div>
                </details>
              </div>
              {isEditing ? (
                <div className="form">
                  <textarea className="textarea" value={editing.body} onChange={event => setEditing({ ...editing, body: event.target.value })} rows={3} aria-label="تعديل التعليق" />
                  <div className="form-row" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>إلغاء</button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void saveEdit(comment)} disabled={!editing.body.trim()}>حفظ</button>
                  </div>
                </div>
              ) : (
                <p className="post-text">{comment.body}</p>
              )}
            </div>
          </article>
        );
      })}
      {reporting && <ReportDialog type="comment" target={reporting.id} label="التعليق" onClose={() => setReporting(null)} />}
    </>
  );
}
