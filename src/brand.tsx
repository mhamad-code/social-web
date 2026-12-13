import { Link } from "./router";

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="social-web الصفحة الرئيسية">
      <img src={`${import.meta.env.BASE_URL}assets/social-web-mark.svg`} width="36" height="36" alt="" />
      <span className="brand-name">social-web</span>
    </Link>
  );
}
