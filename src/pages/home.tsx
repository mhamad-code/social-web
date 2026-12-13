import { useState } from "react";
import { Composer } from "../components/composer";
import { PagedPosts } from "../components/post-list";
import { getFeed, listPosts } from "../lib/api";
import { usePagedPosts } from "../lib/use-paged";

type Tab = "feed" | "all";

export function HomePage() {
  const [tab, setTab] = useState<Tab>("feed");
  const paged = usePagedPosts(page => (tab === "feed" ? getFeed(page, 10) : listPosts(page, 10)), tab);

  return (
    <>
      <div className="page-head">
        <h1>الرئيسية</h1>
      </div>
      <div className="tabs" role="tablist" aria-label="نوع المنشورات">
        <button type="button" role="tab" aria-selected={tab === "feed"} className={tab === "feed" ? "active" : ""} onClick={() => setTab("feed")}>لك</button>
        <button type="button" role="tab" aria-selected={tab === "all"} className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>كل المنشورات</button>
      </div>
      <Composer onPosted={paged.reload} />
      <PagedPosts
        state={paged}
        empty={<div className="state"><h2>لا توجد منشورات بعد</h2><p>اكتب أول منشور لتظهر هنا. تابع مستخدمين أيضاً لترى منشوراتهم في تبويب «لك».</p></div>}
      />
    </>
  );
}
