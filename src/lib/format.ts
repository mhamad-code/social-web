// The API sends "YYYY-MM-DD HH:MM" for dates and unix milliseconds for expiry.
function toDate(value: string | number) {
  if (typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function timeAgo(value?: string | number | null): string {
  if (!value) return "";
  const date = toDate(value);
  if (!date) return "";
  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "الآن";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} د`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} س`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} ي`;
  return date.toLocaleDateString("ar", { day: "numeric", month: "short" });
}

export function fullDate(value?: string | number | null): string {
  if (!value) return "";
  const date = toDate(value);
  if (!date) return "";
  return date.toLocaleString("ar", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Temporary chat messages expire at a unix millisecond timestamp.
export function expiryText(value?: string | number | null): string {
  if (!value) return "";
  const date = toDate(value);
  if (!date) return "";
  return `تنتهي ${date.toLocaleString("ar", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`;
}

export function count(value?: number | null): string {
  const number = Number(value ?? 0) || 0;
  if (number < 1000) return String(number);
  if (number < 1000000) return `${(number / 1000).toFixed(number < 10000 ? 1 : 0)} ألف`;
  return `${(number / 1000000).toFixed(1)} مليون`;
}

export function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "تعذّر إكمال العملية. حاول مرة أخرى.";
}

export function reactionList(value: unknown): { emoji: string; count: number; mine: boolean }[] {
  if (!value) return [];
  const groups = new Map<string, { emoji: string; count: number; mine: boolean }>();
  const add = (emoji: unknown, mine: boolean) => {
    if (typeof emoji !== "string" || !emoji) return;
    const entry = groups.get(emoji) ?? { emoji, count: 0, mine: false };
    entry.count += 1;
    entry.mine = entry.mine || mine;
    groups.set(emoji, entry);
  };
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string") add(item, false);
      else if (item && typeof item === "object") {
        const record = item as { emoji?: unknown; count?: unknown; mine?: unknown; user?: unknown; me?: unknown };
        if (typeof record.emoji === "string" && typeof record.count === "number") {
          const existing = groups.get(record.emoji) ?? { emoji: record.emoji, count: 0, mine: false };
          existing.count += record.count;
          existing.mine = existing.mine || record.mine === true;
          groups.set(record.emoji, existing);
        } else {
          add(record.emoji, record.mine === true || record.me === true);
        }
      }
    }
  } else if (typeof value === "object") {
    for (const [emoji, entry] of Object.entries(value as Record<string, unknown>)) {
      if (typeof entry === "number") groups.set(emoji, { emoji, count: entry, mine: false });
      else if (Array.isArray(entry)) groups.set(emoji, { emoji, count: entry.length, mine: false });
    }
  }
  return [...groups.values()];
}

export function normalizeUser(value: unknown): import("./api/types").User | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.username !== "string") return null;
  return {
    id: (record.id as import("./api/types").Id) ?? record.username,
    username: record.username,
    name: typeof record.name === "string" ? record.name : record.username,
    profile_image: typeof record.profile_image === "string" ? record.profile_image : null,
    bio: typeof record.bio === "string" ? record.bio : null,
    followers_count: Number(record.followers_count ?? 0) || 0,
    following_count: Number(record.following_count ?? 0) || 0,
    following: record.is_following === true || record.following === true,
    blocked: record.blocked === true,
  };
}
