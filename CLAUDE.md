# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev     # Development with nodemon auto-restart
npm start       # Production
```

No test runner or linter is configured.

## Environment

Requires a `.env` file with:
```
OPENAI_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=openai/gpt-oss-20b
OPENAI_API_KEY=sk-or-v1-...
PORT=3001                    # optional, defaults to 3001
DATABASE_PATH=./dreams.db    # optional
NODE_ENV=production          # enables Helmet security headers
```

The app currently routes through **OpenRouter.ai**, not direct OpenAI or Anthropic APIs. `utils/ai-gemini.js` provides an alternative Google Gemini path but is not wired into routes.

## Architecture

Dream journal app — users submit dreams, the backend fetches an AI interpretation and persists both to SQLite.

```
public/app.js  →  POST /api/dreams  →  routes/dreams.js
                                            ├── utils/validateText.js   (validation)
                                            ├── utils/ai-openai.js      (OpenRouter call)
                                            └── config/database.js      (SQLite singleton)
```

**Key files:**
- `server.js` — Express setup, static serving, route mounting
- `routes/dreams.js` — All four REST endpoints; AI call happens inline on POST
- `config/database.js` — Singleton SQLite connection (returns cached instance)
- `config/database-init.js` — Runs `CREATE TABLE IF NOT EXISTS` on startup

**Database schema:**
```sql
CREATE TABLE dreams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dream_text TEXT NOT NULL,
  interpretation TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

**REST API:**
```
GET    /api/dreams       → all dreams, newest first
GET    /api/dreams/:id   → single dream
POST   /api/dreams       → create + AI interpretation (body: { dream_text })
DELETE /api/dreams/:id   → delete
```

## Notes

- ES Modules throughout (`"type": "module"` in package.json) — use `import`/`export`, not `require`.
- `dreams.db` is committed to the repo; on ephemeral hosts (e.g. Render free tier) the DB resets on redeploy.
- `validateText.js` enforces a 5000-character max and rejects non-string input before any DB or AI call.
