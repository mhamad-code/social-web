import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { ReportDialog } from "./report";
import { showToast } from "./toast";
import { Link, navigate } from "../router";
import { deletePost, setPostLike, setPostSaved } from "../lib/api";
import type { Post } from "../lib/api/types";
import { count, timeAgo } from "../lib/format";
import { useMe } from "../lib/session-context";

function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, index) => (
    part.startsWith("http://") || part.startsWith("https://")
      ? <a key={index} href={part} target="_blank" rel="noopener noreferrer">{part}</a>
      : part
  ));
}

export function PostCard({ post, saved, onRemoved, onChange }: {
  post: Post;
  saved?: boolean;
  onRemoved?: () => void;
  onChange?: (post: Post) => void;
}) {
  const me = useMe();
  const [liked, setLiked] = useState(post.liked === true);
  const [likes, setLikes] = useState(Number(post.likes_count ?? 0) || 0);
  const [isSaved, setIsSaved] = useState(saved === true);
  const [busy, setBusy] = useState<"" | "like" | "save" | "delete">("");
  const [reporting, setReporting] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    setLiked(post.liked === true);
    setLikes(Number(post.likes_count ?? 0) || 0);
  }, [post.id, post.liked, post.likes_count]);

  const mine = post.author?.id === me.id || post.author?.username === me.username;
  const comments = Number(post.comments_count ?? post.comments?.length ?? 0) || 0;

  async function toggleLike() {
    if (busy) return;
    const next = !liked;
    setBusy("like");
    setLiked(next);
    setLikes(value => Math.max(0, value + (next ? 1 : -1)));
    try {
      await setPostLike(post.id, next);
      onChange?.({ ...post, liked: next });
    } catch {
      setLiked(!next);
      setLikes(value => Math.max(0, value + (next ? -1 : 1)));
      showToast("تعذّر حفظ الإعجاب. حاول مرة أخرى.");
    } finally {
      setBusy("");
    }
  }

  async function toggleSave() {
    if (busy) return;
    const next = !isSaved;
    setBusy("save");
    setIsSaved(next);
    try {
      await setPostSaved(post.id, next);
      showToast(next ? "حُفظ المنشور." : "أُزيل المنشور من المحفوظات.");
      onChange?.({ ...post, saved: next });
    } catch {
      setIsSaved(!next);
      showToast("تعذّر تحديث المحفوظات.");
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (!window.confirm("هل تريد حذف هذا المنشور؟ لا يمكن التراجع.")) return;
    setBusy("delete");
    try {
      await deletePost(post.id);
      showToast("حُذف المنشور.");
      onRemoved?.();
    } catch {
      showToast("تعذّر حذف المنشور.");
    } finally {
      setBusy("");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/post/${post.id}`);
      showToast("تم نسخ رابط المنشور.");
    } catch {
      showToast("تعذّر نسخ الرابط.");
    }
  }

  return (
    <article className="post">
      <Link to={`/u/${post.author?.username ?? ""}`} aria-label={`ملف ${post.author?.name ?? ""}`}>
        <Avatar src={post.author?.profile_image} name={post.author?.name} username={post.author?.username} />
      </Link>
      <div className="post-main">
        <div className="post-head">
          <div className="post-who">
            <Link to={`/u/${post.author?.username ?? ""}`}><strong>{post.author?.name || post.author?.username || "مستخدم"}</strong></Link>
            <span className="muted">@{post.author?.username}</span>
            <span className="muted">·</span>
            <Link to={`/post/${post.id}`}><time dateTime={post.created_at} title={new Date(post.created_at).toLocaleString("ar")}>{timeAgo(post.created_at)}</time></Link>
          </div>
          <details className="dropdown post-menu" ref={menu}>
            <summary aria-label="خيارات المنشور" aria-haspopup="menu"><Icon name="menu" size={18} /></summary>
            <div className="dropdown-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => { menu.current?.removeAttribute("open"); void copyLink(); }}><Icon name="copy" size={17} />نسخ الرابط</button>
              {mine && <button type="button" role="menuitem" onClick={() => navigate(`/post/${post.id}/edit`)}><Icon name="edit" size={17} />تعديل المنشور</button>}
              {!mine && <button type="button" role="menuitem" onClick={() => { menu.current?.removeAttribute("open"); setReporting(true); }}><Icon name="flag" size={17} />الإبلاغ</button>}
              {mine && <button type="button" role="menuitem" className="danger" disabled={busy === "delete"} onClick={() => { menu.current?.removeAttribute("open"); void remove(); }}><Icon name="trash" size={17} />حذف المنشور</button>}
            </div>
          </details>
        </div>
        {post.title && <h3 className="post-title">{post.title}</h3>}
        {post.body && <p className="post-text">{linkify(post.body)}</p>}
        {post.image && (
          <button type="button" className="post-image" onClick={() => setImageOpen(true)} aria-label="عرض الصورة بالحجم الكامل">
            <img src={post.image} alt={`صورة منشور ${post.author?.name ?? ""}`} loading="lazy" />
          </button>
        )}
        <div className="post-actions">
          <Link to={`/post/${post.id}`} className="post-action" aria-label={`${comments} تعليق`}>
            <Icon name="reply" size={18} /><span>{comments || ""}</span>
          </Link>
          <button type="button" className={`post-action${liked ? " liked" : ""}`} aria-pressed={liked} aria-label={liked ? "إلغاء الإعجاب" : "إعجاب"} disabled={busy === "like"} onClick={toggleLike}>
            <Icon name={liked ? "heart-filled" : "heart"} size={18} /><span>{likes || ""}</span>
          </button>
          <button type="button" className={`post-action${isSaved ? " saved" : ""}`} aria-pressed={isSaved} aria-label={isSaved ? "إلغاء الحفظ" : "حفظ"} disabled={busy === "save"} onClick={toggleSave}>
            <Icon name="bookmark" size={18} />
          </button>
          <button type="button" className="post-action" aria-label="نسخ رابط المنشور" onClick={copyLink}>
            <Icon name="share" size={18} />
          </button>
        </div>
      </div>
      {reporting && <ReportDialog type="post" target={post.id} label="المنشور" onClose={() => setReporting(false)} />}
      {imageOpen && post.image && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="صورة المنشور" onClick={event => { if (event.target === event.currentTarget) setImageOpen(false); }}>
          <div className="modal" style={{ width: "min(100%, 900px)", padding: 8 }}>
            <img src={post.image} alt="" style={{ maxHeight: "82vh", width: "100%", objectFit: "contain" }} />
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setImageOpen(false)}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
