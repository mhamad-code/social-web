import type { ReactNode } from "react";
import { PostCard } from "./post-card";
import { EmptyState, ErrorState } from "./state";
import { Icon } from "./icon";
import type { usePagedPosts } from "../lib/use-paged";

export function PagedPosts({ state, empty, saved = false, onRemoved }: {
  state: ReturnType<typeof usePagedPosts>;
  empty: ReactNode;
  saved?: boolean;
  onRemoved?: () => void;
}) {
  if (state.loading) {
    return <div aria-busy="true"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>;
  }
  if (state.error && state.items.length === 0) return <ErrorState message={state.error} onRetry={state.reload} />;
  if (state.items.length === 0) return <>{empty}</>;

  return (
    <>
      <div>
        {state.items.map(post => (
          <PostCard
            key={String(post.id)}
            post={post}
            saved={saved || post.saved === true}
            onRemoved={() => { state.reload(); onRemoved?.(); }}
            onChange={next => state.setItems(items => items.map(item => (String(item.id) === String(next.id) ? { ...item, ...next } : item)))}
          />
        ))}
      </div>
      {state.error && <p className="alert alert-error" style={{ margin: 16 }}>{state.error}</p>}
      {state.hasMore && (
        <div style={{ display: "flex", justifyContent: "center", padding: 16 }}>
          <button type="button" className="btn btn-outline" disabled={state.loadingMore} onClick={() => void state.loadMore()}>
            {state.loadingMore ? <><span className="spinner" aria-hidden="true" /> جارٍ التحميل</> : <>المزيد <Icon name="chevron" size={16} /></>}
          </button>
        </div>
      )}
    </>
  );
}

export function EmptyPosts({ title, description }: { title: string; description?: string }) {
  return <EmptyState icon="image" title={title} description={description} />;
}
