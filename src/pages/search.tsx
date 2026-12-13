import { useEffect, useState, type FormEvent } from "react";
import { Avatar } from "../components/avatar";
import { Icon } from "../components/icon";
import { PostCard } from "../components/post-card";
import { ErrorState } from "../components/state";
import { Link, navigate } from "../router";
import { listUsers, search } from "../lib/api";
import type { Post, User } from "../lib/api/types";
import { normalizeUser } from "../lib/format";
import { useAsync } from "../lib/hooks";

type Results = { users: User[]; posts: Post[] };

function extractResults(payload: unknown): Results {
  const root = payload && typeof payload === "object" && "data" in payload ? (payload as { data: unknown }).data : payload;
  if (Array.isArray(root)) {
    const users = root.map(normalizeUser).filter((user): user is User => Boolean(user));
    const posts = root.filter((item): item is Post => Boolean(item && typeof item === "object" && "body" in item && "author" in item));
    return { users, posts };
  }
  const record = (root ?? {}) as { users?: unknown; posts?: unknown };
  const users = Array.isArray(record.users) ? record.users.map(normalizeUser).filter((user): user is User => Boolean(user)) : [];
  const posts = Array.isArray(record.posts) ? (record.posts as Post[]) : [];
  return { users, posts };
}

export function SearchPage({ initialQuery }: { initialQuery: string }) {
  const [input, setInput] = useState(initialQuery);
  const [users, setUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [peopleError, setPeopleError] = useState("");
  const [peopleLoading, setPeopleLoading] = useState(false);

  const results = useAsync<Results>(
    () => (initialQuery.trim() ? search(initialQuery.trim()).then(extractResults) : Promise.resolve({ users: [], posts: [] })),
    [initialQuery],
  );

  useEffect(() => {
    setInput(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (initialQuery.trim()) return;
    let active = true;
    setPeopleLoading(true);
    setPeopleError("");
    listUsers(1, 20)
      .then(result => {
        if (!active) return;
        setUsers(result.items);
        setPage(1);
        setLastPage(result.lastPage);
      })
      .catch(error => { if (active) setPeopleError(error instanceof Error ? error.message : "تعذّر تحميل المستخدمين."); })
      .finally(() => { if (active) setPeopleLoading(false); });
    return () => { active = false; };
  }, [initialQuery]);

  async function loadMorePeople() {
    if (page >= lastPage) return;
    setPeopleLoading(true);
    try {
      const result = await listUsers(page + 1, 20);
      setUsers(current => [...current, ...result.items]);
      setPage(page + 1);
      setLastPage(result.lastPage);
    } catch (error) {
      setPeopleError(error instanceof Error ? error.message : "تعذّر تحميل المزيد.");
    } finally {
      setPeopleLoading(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = input.trim();
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : "/search");
  }

  return (
    <>
      <div className="page-head">
        <h1>استكشاف</h1>
      </div>
      <form onSubmit={submit} role="search" style={{ display: "flex", gap: 8, padding: 12 }}>
        <input className="input" value={input} onChange={event => setInput(event.target.value)} placeholder="ابحث باسم أو اسم مستخدم أو نص منشور" aria-label="بحث" />
        <button type="submit" className="btn btn-primary">بحث</button>
      </form>

      {!initialQuery.trim() && (
        <>
          <div className="page-head" style={{ position: "static", backdropFilter: "none", background: "transparent" }}>
            <h1 style={{ fontSize: "1.05rem" }}>مستخدمون</h1>
          </div>
          {peopleError && <ErrorState message={peopleError} />}
          {peopleLoading && users.length === 0 && <div className="skeleton" />}
          {users.map(user => <UserRow key={String(user.id)} user={user} />)}
          {users.length === 0 && !peopleLoading && !peopleError && <div className="state"><h2>لا يوجد مستخدمون</h2><p>لم يُرجع الخادم أي مستخدم حتى الآن.</p></div>}
          {page < lastPage && (
            <div style={{ display: "flex", justifyContent: "center", padding: 14 }}>
              <button type="button" className="btn btn-outline" onClick={() => void loadMorePeople()} disabled={peopleLoading}>المزيد</button>
            </div>
          )}
        </>
      )}

      {initialQuery.trim() && results.loading && <div className="skeleton" />}
      {initialQuery.trim() && results.error && <ErrorState message={results.error} onRetry={results.reload} />}
      {initialQuery.trim() && results.data && (
        <>
          {results.data.users.length > 0 && (
            <>
              <div className="page-head" style={{ position: "static", backdropFilter: "none", background: "transparent" }}>
                <h1 style={{ fontSize: "1.05rem" }}>مستخدمون</h1>
              </div>
              {results.data.users.map(user => <UserRow key={String(user.id)} user={user} />)}
            </>
          )}
          {results.data.posts.length > 0 && (
            <>
              <div className="page-head" style={{ position: "static", backdropFilter: "none", background: "transparent" }}>
                <h1 style={{ fontSize: "1.05rem" }}>منشورات</h1>
              </div>
              {results.data.posts.map(post => <PostCard key={String(post.id)} post={post} onRemoved={results.reload} />)}
            </>
          )}
          {results.data.users.length === 0 && results.data.posts.length === 0 && (
            <div className="state">
              <Icon name="search" size={40} />
              <h2>لا توجد نتائج</h2>
              <p>جرّب كلمة أخرى أو تحقّق من الإملاء.</p>
            </div>
          )}
        </>
      )}
    </>
  );
}

function UserRow({ user }: { user: User }) {
  return (
    <Link to={`/u/${user.username}`} className="chat-row">
      <Avatar src={user.profile_image} name={user.name} username={user.username} />
      <span>
        <span className="chat-row-top"><strong>{user.name}</strong><span className="muted">@{user.username}</span></span>
        {user.bio && <span className="chat-row-bubble">{user.bio}</span>}
      </span>
      <Icon name="chevron" size={16} />
    </Link>
  );
}
