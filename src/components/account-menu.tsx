import { useRef } from "react";
import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { Link } from "../router";
import { useSession } from "../lib/session-context";

export function AccountMenu({ compact = false, admin = false }: { compact?: boolean; admin?: boolean }) {
  const { me, signOut } = useSession();
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute("open");

  if (compact) {
    return (
      <details className="dropdown" ref={menu}>
        <summary aria-label="قائمة الحساب"><Avatar src={me.profile_image} name={me.name} username={me.username} size={30} /></summary>
        <div className="dropdown-menu" role="menu">
          <Link to={`/u/${me.username}`} role="menuitem" onClick={close}><Icon name="user" size={17} />ملفي الشخصي</Link>
          {admin && <Link to="/admin/reports" role="menuitem" onClick={close}><Icon name="flag" size={17} />إدارة البلاغات</Link>}
          <Link to="/settings" role="menuitem" onClick={close}><Icon name="settings" size={17} />الإعدادات</Link>
          <button type="button" role="menuitem" className="danger" onClick={() => { close(); signOut(); }}><Icon name="logout" size={17} />تسجيل الخروج</button>
        </div>
      </details>
    );
  }

  return (
    <div className="account">
      <Link to={`/u/${me.username}`} className="account-profile">
        <Avatar src={me.profile_image} name={me.name} username={me.username} />
        <span>
          <strong>{me.name || me.username}</strong>
          <small>@{me.username}</small>
        </span>
      </Link>
      <details className="dropdown" ref={menu}>
        <summary aria-label="خيارات الحساب"><Icon name="menu" size={18} /></summary>
        <div className="dropdown-menu left" role="menu">
          <Link to={`/u/${me.username}`} role="menuitem" onClick={close}><Icon name="user" size={17} />ملفي الشخصي</Link>
          {admin && <Link to="/admin/reports" role="menuitem" onClick={close}><Icon name="flag" size={17} />إدارة البلاغات</Link>}
          <Link to="/settings" role="menuitem" onClick={close}><Icon name="settings" size={17} />الإعدادات</Link>
          <button type="button" role="menuitem" onClick={() => { close(); signOut(); }}><Icon name="logout" size={17} />تسجيل الخروج</button>
        </div>
      </details>
    </div>
  );
}
