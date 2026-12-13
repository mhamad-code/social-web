import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AccountMenu } from "./components/account-menu";
import { Avatar } from "./components/avatar";
import { Brand } from "./brand";
import { Icon } from "./components/icon";
import { ErrorState, Spinner } from "./components/state";
import { showToast } from "./components/toast";
import { Link, matchPath, navigate, splitLocation, useLocationPath } from "./router";
import { getAdminReports, getMe, getUpdates, listUsers } from "./lib/api";
import type { Updates, User } from "./lib/api/types";
import { ApiError } from "./lib/api/client";
import { AUTH_EXPIRED_EVENT, clearToken, getToken, setToken } from "./lib/session";
import { SessionContext, useSession, type SessionValue } from "./lib/session-context";
import { useAsync, usePolling } from "./lib/hooks";
import { AuthPage } from "./pages/auth";
import { HomePage } from "./pages/home";
import { PostPage } from "./pages/post";
import { EditPostPage } from "./pages/edit-post";
import { SavedPage } from "./pages/saved";
import { ProfilePage } from "./pages/profile";
import { SearchPage } from "./pages/search";
import { NotificationsPage } from "./pages/notifications";
import { ChatsPage, ChatThreadPage } from "./pages/chats";
import { SettingsPage } from "./pages/settings";
import { AdminReportsPage } from "./pages/admin-reports";

export function App() {
  const location = useLocationPath();
  const { path } = splitLocation(location);
  const [hasToken, setHasToken] = useState(() => Boolean(getToken()));
  const meState = useAsync<User | null>(
    () => (getToken() ? getMe() : Promise.resolve(null)),
    [hasToken],
  );

  useEffect(() => {
    const expire = () => {
      setHasToken(false);
      showToast("انتهت الجلسة. سجّل الدخول من جديد.");
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, expire);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expire);
  }, []);

  const onSignedIn = useCallback((token: string) => {
    setToken(token);
    setHasToken(true);
    if (path === "/sign-in" || path === "/sign-up") navigate("/", { replace: true });
  }, [path]);

  const signOut = useCallback(() => {
    clearToken();
    setHasToken(false);
    navigate("/");
    showToast("تم تسجيل الخروج.");
  }, []);

  if (!hasToken) return <AuthPage onSignedIn={onSignedIn} />;

  if (meState.loading && !meState.data) return <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center" }}><Spinner label="جارٍ تحميل الحساب" /></div>;
  if (meState.error) return <ErrorState message={meState.error} onRetry={meState.reload} />;
  if (!meState.data) return <AuthPage onSignedIn={onSignedIn} />;

  const session: SessionValue = { me: meState.data, refreshMe: meState.reload, signOut };

  return (
    <SessionContext.Provider value={session}>
      <Shell path={path} location={location}>
        <Routes path={path} location={location} />
      </Shell>
    </SessionContext.Provider>
  );
}

function Shell({ path, location, children }: { path: string; location: string; children: ReactNode }) {
  const { me } = useSession();
  const [updates, setUpdates] = useState<Updates>({});
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  // The server answers 200 only for the administrator, so the link is shown
  // after that answer. The page checks again on its own.
  const [isAdmin, setIsAdmin] = useState(false);
  const { query: params } = splitLocation(location);

  const refreshUpdates = useCallback(() => {
    getUpdates().then(setUpdates).catch(() => undefined);
  }, []);

  useEffect(() => {
    refreshUpdates();
  }, [path, refreshUpdates]);
  usePolling(refreshUpdates, 30_000);

  useEffect(() => {
    listUsers(1, 4).then(page => setSuggestions(page.items)).catch(() => setSuggestions([]));
  }, []);

  useEffect(() => {
    let active = true;
    getAdminReports()
      .then(() => { if (active) setIsAdmin(true); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [location]);

  const notificationCount = Number(updates.notifications ?? 0) || 0;
  const messageCount = (Number(updates.messages ?? 0) || 0) + (Number(updates.requests ?? 0) || 0);

  const links = useMemo(() => {
    const items = [
      { to: "/", label: "الرئيسية", icon: "home", badge: 0 },
      { to: "/search", label: "استكشاف", icon: "search", badge: 0 },
      { to: "/notifications", label: "الإشعارات", icon: "bell", badge: notificationCount },
      { to: "/chats", label: "الرسائل", icon: "message", badge: messageCount },
      { to: "/saved", label: "المحفوظات", icon: "bookmark", badge: 0 },
      { to: `/u/${me.username}`, label: "ملفي", icon: "user", badge: 0 },
      { to: "/settings", label: "الإعدادات", icon: "settings", badge: 0 },
    ];
    if (isAdmin) items.splice(6, 0, { to: "/admin/reports", label: "إدارة البلاغات", icon: "flag", badge: 0 });
    return items;
  }, [me.username, notificationCount, messageCount, isAdmin]);

  const active = (to: string) => (to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`));
  const isComposerPath = path === "/";

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    navigate(`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
  }

  function focusComposer() {
    if (isComposerPath) {
      document.getElementById("composer-input")?.focus();
    } else {
      navigate("/");
      window.setTimeout(() => document.getElementById("composer-input")?.focus(), 120);
    }
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav className="nav" aria-label="القائمة الرئيسية">
          {links.map(link => (
            <Link key={link.to} to={link.to} className={active(link.to) ? "active" : ""}>
              <span style={{ position: "relative", display: "inline-flex" }}>
                <Icon name={link.icon} size={26} />
                {link.badge > 0 && <span className="badge nav-badge">{link.badge > 99 ? "99+" : link.badge}</span>}
              </span>
              <span>{link.label}</span>
            </Link>
          ))}
        </nav>
        <button type="button" className="compose-link" onClick={focusComposer}>نشر منشور</button>
        <AccountMenu admin={isAdmin} />
      </aside>

      <main className="main">
        <header className="topbar">
          <Brand />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <AccountMenu compact admin={isAdmin} />
          </div>
        </header>
        {children}
      </main>

      <aside className="rail">
        <form className="rail-search" onSubmit={submitSearch} role="search">
          <Icon name="search" size={18} />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="ابحث عن مستخدم أو منشور" aria-label="بحث" />
        </form>
        <section className="rail-card">
          <h2>اقتراحات للمتابعة</h2>
          {suggestions.length === 0 && <p className="hint">لا توجد اقتراحات حالياً.</p>}
          {suggestions.map(user => (
            <Link key={String(user.id)} to={`/u/${user.username}`} className="rail-user">
              <Avatar src={user.profile_image} name={user.name} username={user.username} />
              <span>
                <strong>{user.name}</strong>
                <small>@{user.username}</small>
              </span>
            </Link>
          ))}
        </section>
        <footer className="hint" style={{ paddingInline: 16 }}>© {new Date().getFullYear()} social-web</footer>
      </aside>

      <nav className="bottom-nav" aria-label="قائمة الجوال">
        {links.slice(0, 5).map(link => (
          <Link key={link.to} to={link.to} className={active(link.to) ? "active" : ""} aria-label={link.label}>
            <Icon name={link.icon} size={24} />
            {link.badge > 0 && <span className="badge">{link.badge > 99 ? "99+" : link.badge}</span>}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Routes({ path, location }: { path: string; location: string }) {
  const { query } = splitLocation(location);

  useEffect(() => {
    if (path === "/sign-in" || path === "/sign-up") navigate("/", { replace: true });
  }, [path]);

  if (path === "/sign-in" || path === "/sign-up") return <HomePage />;
  if (path === "/") return <HomePage />;
  if (path === "/saved") return <SavedPage />;
  if (path === "/search") return <SearchPage key={query.get("q") ?? ""} initialQuery={query.get("q") ?? ""} />;
  if (path === "/notifications") return <NotificationsPage />;
  if (path === "/chats") return <ChatsPage />;
  if (path === "/settings") return <SettingsPage />;
  if (path === "/admin/reports") return <AdminReportsPage />;

  const chat = matchPath("/chats/:username", path);
  if (chat) return <ChatThreadPage key={chat.username} username={chat.username} />;

  const edit = matchPath("/post/:id/edit", path);
  if (edit) return <EditPostPage key={edit.id} id={edit.id} />;

  const post = matchPath("/post/:id", path);
  if (post) return <PostPage key={post.id} id={post.id} />;

  const profile = matchPath("/u/:username", path);
  if (profile) return <ProfilePage key={profile.username} username={profile.username} />;

  return (
    <div className="state">
      <Icon name="alert" size={44} />
      <h2>الصفحة غير موجودة</h2>
      <p>الرابط غير صحيح أو أن الصفحة أُزيلت.</p>
      <Link to="/" className="btn btn-outline">العودة للرئيسية</Link>
    </div>
  );
}
