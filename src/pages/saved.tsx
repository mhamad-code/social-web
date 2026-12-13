import { Icon } from "../components/icon";
import { PagedPosts } from "../components/post-list";
import { getSaved } from "../lib/api";
import { usePagedPosts } from "../lib/use-paged";

export function SavedPage() {
  const paged = usePagedPosts(page => getSaved(page, 10), "saved");

  return (
    <>
      <div className="page-head">
        <h1>المحفوظات</h1>
        <button type="button" className="icon-btn" aria-label="تحديث" onClick={paged.reload}><Icon name="reload" size={18} /></button>
      </div>
      <PagedPosts
        state={paged}
        saved
        empty={<div className="state"><h2>لا توجد منشورات محفوظة</h2><p>اضغط أيقونة الحفظ على أي منشور ليظهر هنا.</p></div>}
      />
    </>
  );
}
