import { ApiError, REQUEST_BASE, apiRequest, toForm, toPage, unwrapData } from "./client";
import type { AuthResult, Id, Message, Post, RegisterResult, Updates, User } from "./types";
import { getToken } from "../session";

// ---------- Authentication (no token required) ----------

export function login(username: string, password: string) {
  return apiRequest<AuthResult>("/login", { method: "POST", auth: false, json: { username, password } });
}

export function register(input: { username: string; password: string; name: string; image?: File | null }) {
  // Register takes a multipart form, not JSON.
  return apiRequest<RegisterResult>("/register", { method: "POST", auth: false, form: toForm(input) });
}

export function resetPassword(input: { username: string; code: string; password: string }) {
  return apiRequest<RegisterResult>("/reset", { method: "POST", auth: false, json: input });
}

// ---------- Current account ----------

export function getMe() {
  return apiRequest<unknown>("/me").then(unwrapData<User>);
}

export type ProfileInput = {
  name?: string;
  bio?: string;
  image?: File | null;
  remove_image?: boolean;
  password?: string;
  current_password?: string;
};

export function updateMe(input: ProfileInput) {
  return apiRequest<{ data?: User; token?: string }>("/me", { method: "POST", form: toForm(input) });
}

export function createRecoveryCode(password: string) {
  return apiRequest<{ recovery_code: string }>("/me/recovery", { method: "POST", json: { password } });
}

export async function deleteMe(password: string) {
  // The API answers { done: false } when more confirmations are required.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await apiRequest<{ done?: boolean }>("/me", { method: "DELETE", json: { password } });
    if (result.done !== false) return true;
  }
  return false;
}

export function getUpdates() {
  return apiRequest<Updates>("/updates");
}

export function getFeed(page = 1, limit = 10) {
  return apiRequest<unknown>("/feed", { query: { page, limit } }).then(payload => toPage<Post>(payload, page));
}

export function getSaved(page = 1, limit = 10) {
  return apiRequest<unknown>("/saved", { query: { page, limit } }).then(payload => toPage<Post>(payload, page));
}

// ---------- Notifications ----------

export function getNotifications(page = 1, limit = 20) {
  return apiRequest<{ data?: unknown; unread?: number }>("/notifications", { query: { page, limit } }).then(payload => ({
    ...toPage<Record<string, unknown>>(payload, page),
    unread: Number(payload.unread ?? 0) || 0,
  }));
}

export function readNotifications() {
  return apiRequest<{ ok?: boolean }>("/notifications/read", { method: "POST" });
}

// ---------- Posts ----------

export function listPosts(page = 1, limit = 10) {
  return apiRequest<unknown>("/posts", { query: { page, limit } }).then(payload => toPage<Post>(payload, page));
}

export function getPost(id: Id) {
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(id))}`).then(unwrapData<Post>);
}

export function createPost(input: { title?: string; body: string; image?: File | null }) {
  return apiRequest<unknown>("/posts", { method: "POST", form: toForm(input) });
}

export function updatePost(id: Id, input: { title?: string; body: string; image?: File | null; remove_image?: boolean }) {
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(id))}`, { method: "PUT", form: toForm(input) });
}

export function deletePost(id: Id) {
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(id))}`, { method: "DELETE" });
}

export function setPostLike(id: Id, liked: boolean) {
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(id))}/like`, { method: liked ? "POST" : "DELETE" });
}

export function setPostSaved(id: Id, saved: boolean) {
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(id))}/save`, { method: saved ? "POST" : "DELETE" });
}

export function addComment(id: Id, body: string) {
  // Comments are sent as JSON.
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(id))}/comments`, { method: "POST", json: { body } });
}

export function editComment(postId: Id, commentId: Id, body: string) {
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(postId))}/comments/${encodeURIComponent(String(commentId))}`, { method: "PUT", json: { body } });
}

export function deleteComment(postId: Id, commentId: Id) {
  return apiRequest<unknown>(`/posts/${encodeURIComponent(String(postId))}/comments/${encodeURIComponent(String(commentId))}`, { method: "DELETE" });
}

// ---------- Users ----------

export function listUsers(page = 1, limit = 20) {
  return apiRequest<unknown>("/users", { query: { page, limit } }).then(payload => toPage<User>(payload, page));
}

export function getUser(username: string) {
  // The profile response marks the follow state as is_following.
  return apiRequest<unknown>(`/users/${encodeURIComponent(username)}`).then(payload => {
    const user = unwrapData<User>(payload);
    return { ...user, following: user.is_following === true || user.following === true };
  });
}

export function getUserPosts(username: string, page = 1, limit = 10) {
  return apiRequest<unknown>(`/users/${encodeURIComponent(username)}/posts`, { query: { page, limit } }).then(payload => toPage<Post>(payload, page));
}

export function setFollow(username: string, following: boolean) {
  return apiRequest<unknown>(`/users/${encodeURIComponent(username)}/follow`, { method: following ? "POST" : "DELETE" });
}

export function setBlock(username: string, blocked: boolean) {
  return apiRequest<unknown>(`/users/${encodeURIComponent(username)}/block`, { method: blocked ? "POST" : "DELETE" });
}

export function search(query: string) {
  return apiRequest<unknown>("/search", { query: { q: query } });
}

// ---------- Chats ----------

function pickArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  const nested = (value as { data?: unknown } | null)?.data;
  return Array.isArray(nested) ? nested : [];
}

export function listChats() {
  return apiRequest<unknown>("/chats").then(payload => {
    const entries = Array.isArray(payload) ? payload : pickArray(payload);
    return entries as Record<string, unknown>[];
  });
}

export function getChat(username: string) {
  return apiRequest<{ data?: unknown; read?: boolean; request?: boolean }>(`/chats/${encodeURIComponent(username)}`).then(payload => {
    const data = payload.data;
    const messages = Array.isArray(data)
      ? data
      : Array.isArray((data as { messages?: unknown } | null)?.messages)
        ? (data as { messages: unknown[] }).messages
        : [];
    return {
      messages: messages as Message[],
      read: payload.read !== false,
      request: payload.request === true,
    };
  });
}

export function sendMessage(username: string, input: { text?: string; file?: File | null; ttl?: number | null; once?: boolean; replyTo?: string | number | null }) {
  return apiRequest<unknown>(`/chats/${encodeURIComponent(username)}`, {
    method: "POST",
    form: toForm({
      text: input.text,
      file: input.file ?? null,
      ttl: input.ttl ?? undefined,
      once: input.once ? 1 : undefined,
      replyTo: input.replyTo ?? undefined,
    }),
  });
}

export function acceptChat(username: string) {
  return apiRequest<unknown>(`/chats/${encodeURIComponent(username)}/accept`, { method: "POST" });
}

export function rejectChat(username: string) {
  return apiRequest<unknown>(`/chats/${encodeURIComponent(username)}`, { method: "DELETE" });
}

export function readChat(username: string) {
  return apiRequest<unknown>(`/chats/${encodeURIComponent(username)}/read`, { method: "POST" });
}

export function editMessage(username: string, messageId: Id, text: string) {
  // Message edits are JSON.
  return apiRequest<unknown>(`/chats/${encodeURIComponent(username)}/messages/${encodeURIComponent(String(messageId))}`, { method: "PUT", json: { text } });
}

export function deleteMessage(username: string, messageId: Id) {
  return apiRequest<unknown>(`/chats/${encodeURIComponent(username)}/messages/${encodeURIComponent(String(messageId))}`, { method: "DELETE" });
}

export function reactToMessage(username: string, messageId: Id, emoji: string) {
  return apiRequest<unknown>(`/chats/${encodeURIComponent(username)}/messages/${encodeURIComponent(String(messageId))}/react`, { method: "POST", json: { emoji } });
}

export async function loadMessageMedia(username: string, messageId: Id) {
  // The media route is protected, so the file is fetched with the bearer token
  // and shown through an object URL instead of a plain <img src>.
  const token = getToken();
  const response = await fetch(`${REQUEST_BASE}/chats/${encodeURIComponent(username)}/messages/${encodeURIComponent(String(messageId))}/media`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error("تعذّر تحميل الملف.");
  return URL.createObjectURL(await response.blob());
}

// ---------- Reports ----------

export type ReportType = "post" | "comment" | "user" | "message";

export function report(input: { type: ReportType; target: string | number; reason: string }) {
  return apiRequest<unknown>("/reports", { method: "POST", json: input });
}

// ---------- Admin (server checks the token against its ADMIN value) ----------

export type AdminReport = {
  id: Id;
  from: string;
  type: string;
  target: string;
  reason: string;
  created_at?: string;
};

// GET /admin/reports answers { data: [...] }. A 403 means the account is not
// the administrator, so an unexpected shape must not look like an empty list.
function readReports(payload: unknown): AdminReport[] {
  if (Array.isArray(payload)) return payload as AdminReport[];
  const data = (payload as { data?: unknown } | null)?.data;
  if (Array.isArray(data)) return data as AdminReport[];
  throw new ApiError(0, "تعذّر قراءة قائمة البلاغات من الخادم.");
}

export function getAdminReports() {
  return apiRequest<unknown>("/admin/reports").then(readReports);
}

export function deleteAdminReport(id: Id) {
  return apiRequest<unknown>(`/admin/reports/${encodeURIComponent(String(id))}`, { method: "DELETE" });
}

export function banUser(username: string) {
  return apiRequest<unknown>(`/admin/users/${encodeURIComponent(username)}/ban`, { method: "POST" });
}

export function unbanUser(username: string) {
  return apiRequest<unknown>(`/admin/users/${encodeURIComponent(username)}/ban`, { method: "DELETE" });
}
