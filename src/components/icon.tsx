import home from "pixelarticons/svg/home.svg?raw";
import search from "pixelarticons/svg/search.svg?raw";
import bell from "pixelarticons/svg/bell.svg?raw";
import message from "pixelarticons/svg/message.svg?raw";
import messageReply from "pixelarticons/svg/message-reply.svg?raw";
import heart from "pixelarticons/svg/heart.svg?raw";
import bookmark from "pixelarticons/svg/bookmark.svg?raw";
import user from "pixelarticons/svg/user.svg?raw";
import users from "pixelarticons/svg/users.svg?raw";
import settings from "pixelarticons/svg/settings-cog.svg?raw";
import logout from "pixelarticons/svg/logout.svg?raw";
import share from "pixelarticons/svg/share.svg?raw";
import more from "pixelarticons/svg/more-horizontal.svg?raw";
import camera from "pixelarticons/svg/camera.svg?raw";
import image from "pixelarticons/svg/image.svg?raw";
import close from "pixelarticons/svg/close.svg?raw";
import back from "pixelarticons/svg/arrow-left.svg?raw";
import check from "pixelarticons/svg/check.svg?raw";
import copy from "pixelarticons/svg/copy.svg?raw";
import trash from "pixelarticons/svg/trash.svg?raw";
import clock from "pixelarticons/svg/clock.svg?raw";
import reload from "pixelarticons/svg/reload.svg?raw";
import lock from "pixelarticons/svg/lock.svg?raw";
import key from "pixelarticons/svg/key.svg?raw";
import flag from "pixelarticons/svg/flag.svg?raw";
import send from "pixelarticons/svg/send.svg?raw";
import smile from "pixelarticons/svg/smile.svg?raw";
import eye from "pixelarticons/svg/eye.svg?raw";
import plus from "pixelarticons/svg/plus.svg?raw";
import userPlus from "pixelarticons/svg/user-plus.svg?raw";
import chevron from "pixelarticons/svg/chevron-down.svg?raw";
import attachment from "pixelarticons/svg/attachment.svg?raw";
import download from "pixelarticons/svg/download.svg?raw";

const library: Record<string, string> = {
  home,
  search,
  bell,
  message,
  reply: messageReply,
  heart,
  bookmark,
  user,
  users,
  settings,
  logout,
  share,
  menu: more,
  camera,
  image,
  close,
  back,
  check,
  copy,
  trash,
  clock,
  reload,
  lock,
  key,
  flag,
  send,
  smile,
  eye,
  plus,
  "user-plus": userPlus,
  chevron,
  attachment,
  download,
};

// Two small marks that Pixelarticons does not ship as separate files.
const extras: Record<string, string> = {
  "heart-filled": '<path d="M5 2h4v2H5zM15 2h4v2h-4zM3 4h8v2H3zM13 4h8v2h-8zM1 6h22v6H1zM3 12h18v2H3zM5 14h14v2H5zM7 16h10v2H7zM9 18h6v2H9zM11 20h2v2h-2z"/>',
  edit: '<path d="M3 15h2v4h4v2H3zM17 3h2v2h2v2h-2v2h-2V5h-2V3zM15 5h2v2h2v2h-2v2h-2V9h-2V7h2zM13 7h2v2h-2zM5 13h2v2H5zM7 11h2v2H7zM9 9h2v2H9z"/>',
  alert: '<path d="M11 2h2v2h2v2h2v2h2v2h2v8h-2v2H3v-2H1V10h2V8h2V6h2V4h2zm0 6h2v6h-2zm0 8h2v2h-2z"/>',
};

function inner(source: string) {
  return source.replace(/^\s*<svg\b[^>]*>/, "").replace(/<\/svg>\s*$/, "");
}

export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const contents = extras[name] ?? inner(library[name] ?? user);
  // Bundled Pixelarticons SVG only; no remote or user-provided markup.
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="pixel-icon"
      fill="currentColor"
      aria-hidden="true"
      shapeRendering="crispEdges"
      dangerouslySetInnerHTML={{ __html: contents }}
    />
  );
}
