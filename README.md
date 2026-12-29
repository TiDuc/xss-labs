<h1 align="center">XSS Lab</h1>

<p align="center">40 cross-site scripting challenges, checked by a real browser acting as the victim.</p>

## What it does

- Write a payload, try it in the preview, then press **Send to victim**. A real Chromium opens your link
  and reports what happened.
- Four levels with ten challenges each.
- Accounts, flag submission and a scoreboard.
- Every player gets their own flags, so copying someone else's scores nothing.
- Optional AI assistant that gives hints step by step and never sees the flags.

| Level | Points |
|---|---|
| Easy | 50 |
| Medium | 100 |
| Hard | 200 |
| Expert | 400 |

Topics include reflected, stored and DOM XSS, filter bypasses, mutation XSS, DOM clobbering, prototype
pollution, `postMessage`, and CSP and Trusted Types bypasses.

Each challenge asks for one of three things: run `alert()`, steal the victim's cookie, or read a page only
the victim can see.

## Run it on localhost

You need [Docker](https://www.docker.com/products/docker-desktop/) with Docker Compose.

**1. Copy `.env.example` to `.env`** and set:

- `PUBLIC_URL=http://localhost:3200`
- `BETTER_AUTH_SECRET`, `LAB_PROXY_KEY`, `FLAG_SECRET` and `POSTGRES_PASSWORD`, a different random value each

This prints a random value, if you have Node.js:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**2. Start it:**

```
docker compose up -d --build
```

The first build takes a few minutes because it downloads Chromium.

**3. Open <http://localhost:3200>**, sign up and pick a challenge. Use `localhost`, not `127.0.0.1`,
because sign-in only accepts the address in `PUBLIC_URL`.

If port 3200 is taken, change both `HUB_PORT` and `PUBLIC_URL` in `.env`.

## Everyday commands

| Command | |
|---|---|
| `docker compose ps` | See what is running |
| `docker compose logs hub --tail 50` | Read the web app log |
| `docker compose down` | Stop, keep accounts and scores |
| `docker compose down -v` | Stop and erase everything |

To turn on the AI assistant, put an API key in `CHAT_API_KEY` and run `docker compose up -d hub`.
`CHAT_API_BASE` and `CHAT_MODEL` select another OpenAI-compatible provider or model.

## How it works

| Service | |
|---|---|
| `hub` | Next.js app: accounts, challenge list, flags, scoreboard. Forwards `/lab/*` to the lab |
| `lab` | The 40 vulnerable pages and the victim browser (Node.js and Playwright) |
| `postgres` | Accounts and scores |

- Only the hub opens a port, and only on `127.0.0.1`.
- The victim browser can reach only the challenge page (`<id>.xss.test`) and your attacker host
  (`evil.test`). Every other request is blocked.
- The preview runs in a sandboxed frame, so payloads cannot read your session cookie.

## Good to know

- The lab is vulnerable on purpose. Keep it on localhost and inside Docker.
- The answers are in `tools/lab-data.mjs`. Reading it spoils the challenges.
- Never commit `.env`, and keep `FLAG_SECRET` the same: changing it changes every flag.

## Development

```
npm install
npm --prefix lab install
npm run typecheck
npm run lint
npm run test:lab        # solves all 40 challenges, needs Chrome installed
```

Challenges, hints and answers all come from `tools/lab-data.mjs`. After editing it, run
`npm run gen:lab` and `npm run test:lab`, then `docker compose up -d --build`.
