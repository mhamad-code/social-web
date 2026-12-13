import { useEffect, useRef, useState } from "react";
import type { Page } from "./api/client";
import type { Post } from "./api/types";
import { errorText } from "./format";

// Pagination follows ?page=1&limit=10 and meta.last_page. The list resets when
// the key changes (tab, user, query) and appends when "more" is requested.
export function usePagedPosts(load: (page: number) => Promise<Page<Post>>, key: string) {
  const loadRef = useRef(load);
  loadRef.current = load;
  const [items, setItems] = useState<Post[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setItems([]);
    setPage(1);
    setLastPage(1);
    setLoading(true);
    setError("");
    loadRef.current(1)
      .then(result => {
        if (!active) return;
        setItems(result.items);
        setLastPage(result.lastPage);
      })
      .catch(error => {
        if (active) setError(errorText(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [key, version]);

  async function loadMore() {
    if (loadingMore || page >= lastPage) return;
    setLoadingMore(true);
    setError("");
    try {
      const next = page + 1;
      const result = await loadRef.current(next);
      setItems(current => {
        const seen = new Set(current.map(post => String(post.id)));
        return [...current, ...result.items.filter(post => !seen.has(String(post.id)))];
      });
      setPage(next);
      setLastPage(result.lastPage);
    } catch (error) {
      setError(errorText(error));
    } finally {
      setLoadingMore(false);
    }
  }

  return {
    items,
    setItems,
    page,
    lastPage,
    loading,
    loadingMore,
    error,
    hasMore: page < lastPage,
    loadMore,
    reload: () => setVersion(value => value + 1),
  };
}
