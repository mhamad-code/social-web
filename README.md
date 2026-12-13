<div align="center">

<img src="public/assets/social-web-mark.svg" alt="social-web logo" width="88">

# social-web

**A dark, responsive social frontend for the Meta API.**

![React](https://img.shields.io/badge/React-19-000?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-7-000?style=flat-square&logo=vite)
![Meta API](https://img.shields.io/badge/backend-Meta%20API-1d9bf0?style=flat-square)

</div>

---

This repository started as an open-source social app. The frontend now talks
only to a fixed external backend:

```
https://meta-api.mhamra148.workers.dev/api/v1
```

There is no local server, no Supabase project, no database and no mock data.
Every request goes to that base URL with an `Authorization: Bearer TOKEN`
header when the endpoint is protected.

## Features

| Area | What works |
| --- | --- |
| Accounts | Register, login, recovery code reset, profile edit (name, bio, image), password change, recovery code regeneration, account deletion |
| Posts | Feed (`/feed`), all posts (`/posts`), create, edit, delete, images, likes, comments (add, edit, delete), save and saved list |
| People | User list, search, profile, user posts, follow and unfollow, follower/following counts, block, report |
| Chats | Chat list, open chat, text and file messages, replies, emoji reactions, edit and delete, temporary messages (`ttl`), once-only messages, accept or reject requests, mark read |
| Notifications | List, unread count, mark all read, `/updates` polling for nav badges |
| Reports | Report a post, comment, user or message |

Features the API does not expose were removed from the interface, not hidden:
stories, reels, video upload, communities, polls, drafts, jobs, events,
articles, lists, analytics, saved searches, GIFs.

## Stack

- React 19 + Vite 7
- Plain CSS with the original dark X-style visual language
- Pixelarticons for icons and a generated pixel avatar fallback

## Run

```bash
bun install
bun run dev      # http://localhost:3000
bun run build    # typecheck + production build
```

## API layer

All network code lives in `src/lib/api`:

```
client.ts   base URL, bearer token, JSON/FormData bodies, errors, pagination
types.ts    User, Post, Comment, Message, Chat, Notification shapes
index.ts    auth, me, posts, users, chats, notifications, reports
```

Components never build URLs or send requests themselves. `src/lib/api/client.ts`
adds the token, keeps JSON and `FormData` bodies apart, reads the documented
`{ message }` error body, and turns `{ data, meta: { last_page } }` into a page
object. A `401` clears the stored token and returns the app to the login screen.

## Deploy

The site is live at **https://mhamad-code.github.io/social-web/**

```bash
bun run build:pages                         # builds with the /social-web/ base
cd dist && git init -b gh-pages && git add -A
git commit -m "deploy: GitHub Pages build"
git push -f https://github.com/mhamad-code/social-web.git gh-pages
```

The build also writes `404.html`, so a deep link such as `/social-web/profile/name`
loads the app instead of a GitHub Pages error.

## Origin requirement

The API sends `Access-Control-Allow-Origin: https://mhamad-code.github.io`
and nothing else, so a browser can call it only from that origin. Deploy the
built `dist/` there. `bun run dev` sends requests through a Vite proxy (`/fwd`)
so local development works without changing the server.

## Notes

- Login is username + password. The token is stored in `localStorage`.
- Post and profile writes use `FormData`; comments, likes, saves, follows and
  reports use the method and body type listed in the API documentation.
- Chat media is fetched with the bearer token and shown through an object URL,
  because the media route is protected.
- Requests that need an authenticated account were not tested end to end here
  because no credentials were available in this environment.
