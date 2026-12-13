import { useEffect, useState, type FormEvent } from "react";
import { Icon } from "../components/icon";
import { ErrorNotice, ErrorState, Spinner } from "../components/state";
import { showToast } from "../components/toast";
import { navigate } from "../router";
import { getPost, updatePost } from "../lib/api";
import { useAction, useAsync } from "../lib/hooks";

export function EditPostPage({ id }: { id: string }) {
  const state = useAsync(() => getPost(id), [id]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const action = useAction();

  useEffect(() => {
    if (!state.data) return;
    setTitle(state.data.title ?? "");
    setBody(state.data.body ?? "");
    setPreview(state.data.image ?? "");
  }, [state.data]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    const ok = await action.run(() => updatePost(id, { title: title.trim(), body: body.trim(), image, remove_image: removeImage }));
    if (ok) {
      showToast("حُفظ المنشور.");
      navigate(`/post/${id}`, { replace: true });
    }
  }

  if (state.loading) return <Spinner label="جارٍ تحميل المنشور" />;
  if (state.error || !state.data) return <ErrorState message={state.error || "لم يُعثر على المنشور."} onRetry={state.reload} />;

  return (
    <>
      <div className="page-head">
        <button type="button" className="icon-btn" aria-label="رجوع" onClick={() => navigate(`/post/${id}`)}><Icon name="back" size={20} /></button>
        <h1>تعديل المنشور</h1>
      </div>
      <form className="form" style={{ padding: 16 }} onSubmit={submit}>
        <div className="field">
          <label htmlFor="edit-title">العنوان (اختياري)</label>
          <input id="edit-title" className="input" value={title} onChange={event => setTitle(event.target.value)} maxLength={140} />
        </div>
        <div className="field">
          <label htmlFor="edit-body">نص المنشور</label>
          <textarea id="edit-body" className="textarea" value={body} onChange={event => setBody(event.target.value)} rows={6} required />
        </div>
        <div className="field">
          <label htmlFor="edit-image">صورة المنشور</label>
          <input id="edit-image" className="input" type="file" accept="image/*" onChange={event => {
            const file = event.target.files?.[0] ?? null;
            setImage(file);
            setRemoveImage(false);
            setPreview(file ? URL.createObjectURL(file) : state.data?.image ?? "");
          }} />
        </div>
        {preview && (
          <div className="composer-preview">
            <img src={preview} alt="معاينة الصورة" />
            <button type="button" className="icon-btn" aria-label="إزالة الصورة" onClick={() => { setImage(null); setPreview(""); setRemoveImage(true); }}>
              <Icon name="close" size={18} />
            </button>
          </div>
        )}
        <ErrorNotice message={action.error} />
        <div className="form-row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-outline" onClick={() => navigate(`/post/${id}`)}>إلغاء</button>
          <button type="submit" className="btn btn-primary" disabled={action.busy || !body.trim()}>{action.busy ? "جارٍ الحفظ…" : "حفظ التعديلات"}</button>
        </div>
      </form>
    </>
  );
}
