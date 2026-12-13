import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar } from "../components/avatar";
import { Icon } from "../components/icon";
import { ErrorNotice } from "../components/state";
import { showToast } from "../components/toast";
import { createRecoveryCode, deleteMe, updateMe } from "../lib/api";
import { useAction } from "../lib/hooks";
import { clearToken, setToken } from "../lib/session";
import { useSession } from "../lib/session-context";

export function SettingsPage() {
  const { me, refreshMe, signOut } = useSession();
  const [name, setName] = useState(me.name ?? "");
  const [bio, setBio] = useState(me.bio ?? "");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState(me.profile_image ?? "");
  const [removeImage, setRemoveImage] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const profile = useAction();
  const password = useAction();
  const recovery = useAction();
  const deletion = useAction();
  const imageInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(me.name ?? "");
    setBio(me.bio ?? "");
    setPreview(me.profile_image ?? "");
  }, [me]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    const ok = await profile.run(async () => {
      const result = await updateMe({
        name: name.trim() !== (me.name ?? "") ? name.trim() : undefined,
        bio: bio !== (me.bio ?? "") ? bio : undefined,
        image,
        remove_image: removeImage || undefined,
      });
      if (result?.token) setToken(result.token);
      setImage(null);
      setRemoveImage(false);
      if (imageInput.current) imageInput.current.value = "";
      refreshMe();
    });
    if (ok) showToast("حُفظت بيانات الحساب.");
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    if (newPassword.length < 6) return;
    const ok = await password.run(async () => {
      const result = await updateMe({ password: newPassword, current_password: currentPassword });
      if (result?.token) setToken(result.token);
      setCurrentPassword("");
      setNewPassword("");
      refreshMe();
    });
    if (ok) showToast("تغيّرت كلمة السر.");
  }

  async function generateCode(event: FormEvent) {
    event.preventDefault();
    const ok = await recovery.run(async () => {
      const result = await createRecoveryCode(recoveryPassword);
      setRecoveryCode(result.recovery_code || "");
      setRecoveryPassword("");
    });
    if (ok) showToast("أُنشئ رمز استعادة جديد.");
  }

  async function removeAccount(event: FormEvent) {
    event.preventDefault();
    if (!window.confirm("سيُحذف الحساب نهائياً. هل تريد المتابعة؟")) return;
    const ok = await deletion.run(async () => {
      const done = await deleteMe(deletePassword);
      if (!done) throw new Error("لم يكتمل حذف الحساب. حاول مرة أخرى.");
      clearToken();
    });
    if (ok) {
      showToast("حُذف الحساب.");
      signOut();
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>الإعدادات</h1>
        <span className="head-meta">@{me.username}</span>
      </div>

      <section style={{ padding: 16, borderBottom: "1px solid var(--x-border)" }}>
        <h2 style={{ fontSize: "1.05rem", marginBottom: 12 }}>الملف الشخصي</h2>
        <form className="form" onSubmit={saveProfile}>
          <div className="form-row" style={{ alignItems: "center" }}>
            <Avatar src={preview || null} name={name} username={me.username} size={64} />
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="profile-image">صورة الحساب</label>
              <input id="profile-image" ref={imageInput} className="input" type="file" accept="image/*" onChange={event => {
                const file = event.target.files?.[0] ?? null;
                setImage(file);
                setRemoveImage(false);
                if (file) setPreview(URL.createObjectURL(file));
              }} />
            </div>
          </div>
          {(me.profile_image || image) && (
            <label className="hint" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input type="checkbox" checked={removeImage} onChange={event => {
                setRemoveImage(event.target.checked);
                if (event.target.checked) { setPreview(""); setImage(null); if (imageInput.current) imageInput.current.value = ""; }
                else setPreview(me.profile_image ?? "");
              }} />
              حذف الصورة الحالية
            </label>
          )}
          <div className="field">
            <label htmlFor="profile-name">الاسم</label>
            <input id="profile-name" className="input" value={name} onChange={event => setName(event.target.value)} maxLength={60} required />
          </div>
          <div className="field">
            <label htmlFor="profile-bio">النبذة الشخصية</label>
            <textarea id="profile-bio" className="textarea" value={bio} onChange={event => setBio(event.target.value)} maxLength={280} rows={3} placeholder="عرّف بنفسك باختصار" />
          </div>
          <ErrorNotice message={profile.error} />
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={profile.busy || !name.trim()}>{profile.busy ? "جارٍ الحفظ…" : "حفظ التغييرات"}</button>
          </div>
        </form>
      </section>

      <section style={{ padding: 16, borderBottom: "1px solid var(--x-border)" }}>
        <h2 style={{ fontSize: "1.05rem", marginBottom: 12 }}>كلمة السر</h2>
        <form className="form" onSubmit={changePassword}>
          <div className="field">
            <label htmlFor="current-password">كلمة السر الحالية</label>
            <input id="current-password" className="input" type="password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} autoComplete="current-password" required dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="new-password">كلمة السر الجديدة</label>
            <input id="new-password" className="input" type="password" value={newPassword} onChange={event => setNewPassword(event.target.value)} autoComplete="new-password" minLength={6} required dir="ltr" />
          </div>
          <ErrorNotice message={password.error} />
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={password.busy || !currentPassword || newPassword.length < 6}>{password.busy ? "جارٍ التغيير…" : "تغيير كلمة السر"}</button>
          </div>
        </form>
      </section>

      <section style={{ padding: 16, borderBottom: "1px solid var(--x-border)" }}>
        <h2 style={{ fontSize: "1.05rem", marginBottom: 6 }}>رمز الاستعادة</h2>
        <p className="hint" style={{ marginBottom: 12 }}>أنشئ رمزاً جديداً لحسابك. الرمز السابق يتوقف عن العمل بعد الإنشاء.</p>
        <form className="form" onSubmit={generateCode}>
          <div className="field">
            <label htmlFor="recovery-password">كلمة السر للتأكيد</label>
            <input id="recovery-password" className="input" type="password" value={recoveryPassword} onChange={event => setRecoveryPassword(event.target.value)} required dir="ltr" autoComplete="current-password" />
          </div>
          <ErrorNotice message={recovery.error} />
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-outline" disabled={recovery.busy || !recoveryPassword}>{recovery.busy ? "جارٍ الإنشاء…" : "إنشاء رمز جديد"}</button>
          </div>
          {recoveryCode && (
            <div className="recovery-code">
              <span>{recoveryCode}</span>
              <button type="button" className="icon-btn" aria-label="نسخ الرمز" onClick={async () => {
                try { await navigator.clipboard.writeText(recoveryCode); showToast("تم نسخ الرمز."); }
                catch { showToast("تعذّر النسخ."); }
              }}><Icon name="copy" size={16} /></button>
            </div>
          )}
        </form>
      </section>

      <section style={{ padding: 16 }}>
        <h2 style={{ fontSize: "1.05rem", marginBottom: 6, color: "#f87171" }}>حذف الحساب</h2>
        <p className="hint" style={{ marginBottom: 12 }}>هذا الإجراء نهائي. تُحذف بيانات الحساب ومنشوراته ولا يمكن استعادتها.</p>
        <form className="form" onSubmit={removeAccount}>
          <div className="field">
            <label htmlFor="delete-password">كلمة السر للتأكيد</label>
            <input id="delete-password" className="input" type="password" value={deletePassword} onChange={event => setDeletePassword(event.target.value)} required dir="ltr" autoComplete="current-password" />
          </div>
          <ErrorNotice message={deletion.error} />
          <button type="submit" className="btn btn-danger" disabled={deletion.busy || !deletePassword}>{deletion.busy ? "جارٍ الحذف…" : "حذف حسابي"}</button>
        </form>
        <button type="button" className="btn btn-outline btn-block" style={{ marginTop: 16 }} onClick={signOut}><Icon name="logout" size={16} />تسجيل الخروج</button>
      </section>
    </>
  );
}
