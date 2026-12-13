import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { ErrorNotice } from "./state";
import { showToast } from "./toast";
import { createPost } from "../lib/api";
import { useAction } from "../lib/hooks";
import { useMe } from "../lib/session-context";

export function Composer({ onPosted }: { onPosted: () => void }) {
  const me = useMe();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [showTitle, setShowTitle] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [limit, setLimit] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const action = useAction();

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function choose(file: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : "");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    const ok = await action.run(() => createPost({ title: title.trim(), body: body.trim(), image }));
    if (ok) {
      setTitle("");
      setBody("");
      setShowTitle(false);
      choose(null);
      if (fileInput.current) fileInput.current.value = "";
      setLimit("");
      showToast("نُشر المنشور.");
      onPosted();
    }
  }

  return (
    <form className="composer" onSubmit={submit}>
      <Avatar src={me.profile_image} name={me.name} username={me.username} />
      <div className="composer-body">
        {showTitle && (
          <input className="input" value={title} onChange={event => setTitle(event.target.value)} placeholder="عنوان المنشور (اختياري)" maxLength={140} aria-label="عنوان المنشور" />
        )}
        <textarea
          id="composer-input"
          aria-label="نص المنشور"
          ref={textarea}
          value={body}
          onChange={event => setBody(event.target.value)}
          placeholder="ما الجديد؟"
          rows={2}
          required
          disabled={action.busy}
        />
        {preview && (
          <div className="composer-preview">
            <img src={preview} alt="معاينة الصورة المرفقة" />
            <button type="button" className="icon-btn" aria-label="إزالة الصورة" onClick={() => { choose(null); if (fileInput.current) fileInput.current.value = ""; }}>
              <Icon name="close" size={18} />
            </button>
          </div>
        )}
        {limit && <p className="error-text" role="alert">{limit}</p>}
        <input
          ref={fileInput}
          className="sr-only"
          type="file"
          accept="image/*"
          aria-label="إضافة صورة"
          onChange={event => {
            const file = event.target.files?.[0] ?? null;
            if (file && file.size > 8 * 1024 * 1024) {
              setLimit("حجم الصورة يجب أن يكون أقل من 8 ميغابايت.");
              event.target.value = "";
              return;
            }
            setLimit("");
            choose(file);
          }}
        />
        <div className="composer-bottom">
          <div className="composer-tools">
            <button type="button" className="icon-btn" aria-label="إضافة صورة" onClick={() => fileInput.current?.click()} disabled={action.busy}>
              <Icon name="image" size={20} />
            </button>
            <button type="button" className="icon-btn" aria-label={showTitle ? "إخفاء العنوان" : "إضافة عنوان"} onClick={() => setShowTitle(value => !value)} disabled={action.busy}>
              <Icon name="edit" size={18} />
            </button>
          </div>
          <button type="submit" className="btn btn-primary" disabled={action.busy || !body.trim()}>
            {action.busy ? "جارٍ النشر…" : "نشر"}
          </button>
        </div>
        <ErrorNotice message={action.error} />
      </div>
    </form>
  );
}
