import { useEffect, useState } from "react";
import { Avatar } from "../components/avatar";
import { Icon } from "../components/icon";
import { PagedPosts } from "../components/post-list";
import { ReportDialog } from "../components/report";
import { ErrorState, Spinner } from "../components/state";
import { showToast } from "../components/toast";
import { Link, navigate } from "../router";
import { getUser, getUserPosts, setBlock, setFollow } from "../lib/api";
import type { User } from "../lib/api/types";
import { count, errorText } from "../lib/format";
import { useAsync } from "../lib/hooks";
import { useMe } from "../lib/session-context";
import { usePagedPosts } from "../lib/use-paged";

export function ProfilePage({ username }: { username: string }) {
  const me = useMe();
  const state = useAsync(() => getUser(username), [username]);
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [reporting, setReporting] = useState(false);
  const posts = usePagedPosts(page => getUserPosts(username, page, 10), username);

  useEffect(() => {
    if (state.data) setUser(state.data);
  }, [state.data]);

  if (state.loading && !user) return <Spinner label="جارٍ تحميل الملف الشخصي" />;
  if (!user) return <ErrorState message={state.error || "لم يُعثر على هذا المستخدم."} onRetry={state.reload} />;

  const own = user.id === me.id || user.username === me.username;

  async function toggleFollow() {
    if (!user || busy) return;
    const next = !user.following;
    setBusy(true);
    setUser({ ...user, following: next, followers_count: Math.max(0, Number(user.followers_count ?? 0) + (next ? 1 : -1)) });
    try {
      await setFollow(user.username, next);
      showToast(next ? "تتابعه الآن." : "ألغيت المتابعة.");
    } catch (error) {
      setUser(current => current ? { ...current, following: !next, followers_count: Math.max(0, Number(current.followers_count ?? 0) + (next ? -1 : 1)) } : current);
      showToast(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function block() {
    if (!user) return;
    if (!window.confirm(`هل تريد حظر @${user.username}؟`)) return;
    try {
      await setBlock(user.username, true);
      showToast("تم حظر المستخدم.");
      navigate("/");
    } catch (error) {
      showToast(errorText(error));
    }
  }

  return (
    <>
      <div className="page-head">
        <button type="button" className="icon-btn" aria-label="رجوع" onClick={() => (history.length > 1 ? history.back() : navigate("/"))}><Icon name="back" size={20} /></button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: "1.1rem" }}>{user.name || user.username}</h1>
          <span className="head-meta">{posts.items.length} منشور</span>
        </div>
      </div>

      <div className="profile-cover" />
      <div className="profile-summary">
        <Avatar src={user.profile_image} name={user.name} username={user.username} size={80} large />
        <div className="profile-actions">
          {own ? (
            <Link to="/settings" className="btn btn-outline">تعديل الملف</Link>
          ) : (
            <>
              <button type="button" className={`btn ${user.following ? "btn-outline" : "btn-primary"}`} disabled={busy} onClick={toggleFollow}>
                <Icon name={user.following ? "check" : "user-plus"} size={16} />
                {user.following ? "متابَع" : "متابعة"}
              </button>
              <Link to={`/chats/${user.username}`} className="btn btn-outline" aria-label="مراسلة"><Icon name="message" size={16} /></Link>
              <details className="dropdown">
                <summary aria-label="خيارات المستخدم"><Icon name="menu" size={18} /></summary>
                <div className="dropdown-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => setReporting(true)}><Icon name="flag" size={16} />الإبلاغ</button>
                  <button type="button" role="menuitem" className="danger" onClick={() => void block()}><Icon name="lock" size={16} />حظر</button>
                </div>
              </details>
            </>
          )}
        </div>
      </div>

      <div className="profile-info">
        <h2>{user.name || user.username}</h2>
        <span className="handle">@{user.username}</span>
        {user.bio && <p className="profile-bio">{user.bio}</p>}
        <div className="profile-stats">
          <span><b>{count(user.following_count)}</b> يتابِع</span>
          <span><b>{count(user.followers_count)}</b> متابِع</span>
        </div>
      </div>

      <div className="tabs"><span className="active" style={{ display: "grid", placeItems: "center", minHeight: 52, flex: 1 }}>المنشورات</span></div>

      <PagedPosts
        state={posts}
        empty={<div className="state"><h2>لا توجد منشورات</h2><p>{own ? "انشر أول منشور لك من الصفحة الرئيسية." : "لم ينشر هذا المستخدم شيئاً بعد."}</p></div>}
      />
      {reporting && <ReportDialog type="user" target={user.id} label="المستخدم" onClose={() => setReporting(false)} />}
    </>
  );
}
