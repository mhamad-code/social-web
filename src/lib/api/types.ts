export type Id = string | number;

// Shapes copied from API.md. Optional fields stay optional because not every
// response includes the expanded version of a resource.
export type User = {
  id: Id;
  username: string;
  name: string;
  profile_image?: string | null;
  bio?: string | null;
  followers_count?: number;
  following_count?: number;
  following?: boolean;
  is_following?: boolean;
  blocked?: boolean;
  created_at?: string;
};

export type Comment = {
  id: Id;
  body: string;
  author: User;
  created_at?: string;
};

export type Post = {
  id: Id;
  author: User;
  title?: string | null;
  body: string;
  image?: string | null;
  comments?: Comment[];
  comments_count?: number;
  likes_count?: number;
  liked?: boolean;
  saved?: boolean;
  created_at: string;
};

export type Message = {
  id: Id;
  from: User | Id;
  text?: string | null;
  kind?: string | null;
  has_media?: boolean;
  once?: boolean;
  viewed?: boolean;
  expires?: string | number | null;
  replyTo?: Message | Id | null;
  reactions?: unknown;
  edited?: boolean;
  created_at?: string;
  media_url?: string | null;
};

export type Reaction = { emoji: string; count: number; mine: boolean };

export type Chat = {
  username: string;
  user?: User;
  last_message?: Message | null;
  unread?: number;
  request?: boolean;
  updated_at?: string;
};

export type NotificationItem = {
  id: Id;
  type?: string | null;
  kind?: string | null;
  read?: boolean;
  read_at?: string | null;
  actor?: User | null;
  user?: User | null;
  post?: Post | null;
  message?: string | null;
  created_at?: string;
};

export type Updates = {
  notifications?: number;
  messages?: number;
  requests?: number;
};

export type ChatPage = {
  messages: Message[];
  read: boolean;
  request: boolean;
};

export type AuthResult = { token: string; user: User };
export type RegisterResult = AuthResult & { recovery_code?: string };
