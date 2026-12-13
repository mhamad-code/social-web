import { useState, type FormEvent } from "react";
import { AuthHero } from "../components/auth-hero";
import { Avatar } from "../components/avatar";
import { Icon } from "../components/icon";
import { Brand } from "../brand";
import { ErrorNotice } from "../components/state";
import { showToast } from "../components/toast";
import { login, register, resetPassword } from "../lib/api";
import { useAction } from "../lib/hooks";
import { setToken } from "../lib/session";

type Mode = "signin" | "signup" | "reset";

export function AuthPage({ onSignedIn }: { onSignedIn: (token: string) => void }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [recovery, setRecovery] = useState<{ token: string; code: string } | null>(null);

  if (recovery) {
    return (
      <div className="auth">
        <div className="auth-visual"><AuthHero /></div>
        <div className="auth-panel">
          <Brand />
          <h1>احفظ رمز الاستعادة</h1>
          <p className="hint">هذا الرمز يظهر مرة واحدة فقط. استخدمه مع اسم المستخدم لاستعادة الحساب إذا نسيت كلمة السر.</p>
          <div className="recovery-code">
            <span>{recovery.code}</span>
            <button type="button" className="icon-btn" aria-label="نسخ رمز الاستعادة" onClick={async () => {
              try {
                await navigator.clipboard.writeText(recovery.code);
                showToast("تم نسخ رمز الاستعادة.");
              } catch {
                showToast("تعذّر النسخ. اكتب الرمز يدوياً.");
              }
            }}><Icon name="copy" size={18} /></button>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={() => onSignedIn(recovery.token)}>بدء الاستخدام</button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth">
      <div className="auth-visual"><AuthHero /></div>
      <div className="auth-panel">
        <Brand />
        <h1>{mode === "signup" ? "أنشئ حسابك الآن." : mode === "reset" ? "استعد حسابك." : "مرحباً بعودتك."}</h1>
        <div className="auth-tabs" role="tablist" aria-label="نوع الدخول">
          <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "active" : ""} onClick={() => setMode("signin")}>دخول</button>
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>حساب جديد</button>
          <button type="button" role="tab" aria-selected={mode === "reset"} className={mode === "reset" ? "active" : ""} onClick={() => setMode("reset")}>استعادة</button>
        </div>
        {mode === "signin" && <SignInForm onSignedIn={onSignedIn} />}
        {mode === "signup" && <SignUpForm onDone={setRecovery} />}
        {mode === "reset" && <ResetForm onDone={setRecovery} />}
      </div>
    </div>
  );
}

function SignInForm({ onSignedIn }: { onSignedIn: (token: string) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const action = useAction();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const result = await action.run(async () => {
      const data = await login(username.trim(), password);
      if (!data?.token) throw new Error("لم يُرجع الخادم رمز دخول صالح.");
      setToken(data.token);
      setPassword("");
      onSignedIn(data.token);
    });
    if (result) showToast("تم تسجيل الدخول بنجاح.");
  }

  return (
    <form className="form auth-card" onSubmit={submit}>
      <div className="field">
        <label htmlFor="login-username">اسم المستخدم</label>
        <input id="login-username" className="input" value={username} onChange={event => setUsername(event.target.value)} autoComplete="username" required dir="ltr" />
      </div>
      <div className="field">
        <label htmlFor="login-password">كلمة السر</label>
        <input id="login-password" className="input" type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" required dir="ltr" />
      </div>
      <ErrorNotice message={action.error} />
      <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || !username.trim() || !password}>{action.busy ? "جارٍ الدخول…" : "تسجيل الدخول"}</button>
      <p className="hint">هل نسيت كلمة السر؟ استخدم تبويب الاستعادة مع رمز الاستعادة الخاص بك.</p>
    </form>
  );
}

function SignUpForm({ onDone }: { onDone: (value: { token: string; code: string }) => void }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const action = useAction();

  function chooseImage(file: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(file ? URL.createObjectURL(file) : "");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < 6) {
      setPasswordError("استخدم 6 أحرف على الأقل لكلمة السر.");
      return;
    }
    setPasswordError("");
    await action.run(async () => {
      const data = await register({ username: username.trim(), password, name: name.trim(), image });
      if (!data?.token) throw new Error("لم يُرجع الخادم رمز دخول صالح.");
      onDone({ token: data.token, code: data.recovery_code || "" });
    });
  }

  return (
    <form className="form auth-card" onSubmit={submit}>
      <div className="form-row" style={{ alignItems: "center" }}>
        <Avatar src={preview || null} name={name} username={username} size={56} />
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="signup-image">صورة الحساب (اختياري)</label>
          <input id="signup-image" className="input" type="file" accept="image/*" onChange={event => chooseImage(event.target.files?.[0] ?? null)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="signup-name">الاسم</label>
        <input id="signup-name" className="input" value={name} onChange={event => setName(event.target.value)} required maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="signup-username">اسم المستخدم</label>
        <input id="signup-username" className="input" value={username} onChange={event => setUsername(event.target.value.replace(/\s/g, ""))} required minLength={3} maxLength={30} dir="ltr" autoComplete="username" />
        <span className="hint">حروف وأرقام بدون مسافات.</span>
      </div>
      <div className="field">
        <label htmlFor="signup-password">كلمة السر</label>
        <input id="signup-password" className="input" type="password" value={password} onChange={event => setPassword(event.target.value)} required minLength={6} autoComplete="new-password" dir="ltr" />
        {passwordError && <span className="error-text">{passwordError}</span>}
      </div>
      <ErrorNotice message={action.error} />
      <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || !name.trim() || !username.trim() || !password}>{action.busy ? "جارٍ الإنشاء…" : "إنشاء الحساب"}</button>
    </form>
  );
}

function ResetForm({ onDone }: { onDone: (value: { token: string; code: string }) => void }) {
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const action = useAction();

  async function submit(event: FormEvent) {
    event.preventDefault();
    await action.run(async () => {
      const data = await resetPassword({ username: username.trim(), code: code.trim(), password });
      if (!data?.token) throw new Error("لم يُرجع الخادم رمز دخول صالح.");
      onDone({ token: data.token, code: data.recovery_code || "" });
    });
  }

  return (
    <form className="form auth-card" onSubmit={submit}>
      <div className="field">
        <label htmlFor="reset-username">اسم المستخدم</label>
        <input id="reset-username" className="input" value={username} onChange={event => setUsername(event.target.value)} required dir="ltr" autoComplete="username" />
      </div>
      <div className="field">
        <label htmlFor="reset-code">رمز الاستعادة</label>
        <input id="reset-code" className="input" value={code} onChange={event => setCode(event.target.value)} required dir="ltr" autoComplete="one-time-code" />
      </div>
      <div className="field">
        <label htmlFor="reset-password">كلمة السر الجديدة</label>
        <input id="reset-password" className="input" type="password" value={password} onChange={event => setPassword(event.target.value)} required minLength={6} autoComplete="new-password" dir="ltr" />
      </div>
      <ErrorNotice message={action.error} />
      <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || !username.trim() || !code.trim() || password.length < 6}>{action.busy ? "جارٍ الاستعادة…" : "استعادة الحساب"}</button>
    </form>
  );
}
