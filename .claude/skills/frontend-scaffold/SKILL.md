---
name: frontend-scaffold
description: Rezept zum Anlegen eines NEUEN Frontends (Next.js 16 + React 19 + TS + Tailwind 4). Verwenden wenn ein neues Web-Frontend gestartet/gescaffolded werden soll, oder wenn entschieden werden muss welches Backend-Muster (n8n-Webhook vs. FastAPI-Proxy vs. AI-Streaming vs. statisch) passt.
---

# Neues Frontend anlegen

Damit neue Frontends nicht vom etablierten Stack abweichen. Laufende Konventionen + Deploy: Skill `frontend-build`.

## Zuerst: vom Beispiel ausgehen statt from-scratch

Schnellster Weg: das lauffähige **`frontend-starter/`** in diesem Repo als Startpunkt kopieren (bringt Muster A + optional Muster C bereits mit) — oder mit **`npx create-next-app@latest`** frisch beginnen und die Konventionen unten anwenden.

Nach dem Kopieren: `node_modules/`, `.next/`, `.git/` entfernen, `package.json` `name` anpassen, eigenes Repo + Vercel-Projekt anlegen.

## Entscheidungsbaum

1. **Wo lebt die Logik?** (**n8n ist Default #1!**)
   - n8n-Workflows → Muster A (nur Frontend-Repo, `NEXT_PUBLIC_N8N_BASE`).
   - Eigene Rechen-/DB-/Geo-Logik (Python) → Muster B (Monorepo `frontend/` + `backend/` FastAPI; Service-Seite → Skill `backend-fastapi`).
   - **Chat-UI mit Token-Streaming** (n8n streamt keine Tokens) → Muster C (Next-nativer AI-SDK-Route-Handler, Anthropic; Code im Skill `frontend-build`).
   - Rein statisch → Next.js ohne `/api`-Proxy.
2. **Karte nötig?** → `maplibre-gl` ergänzen, Map-Komponente **dynamisch** importieren (`next/dynamic`, `ssr: false`).
3. **Voice/Realtime?** → OpenAI Realtime über ephemeren Token (n8n liefert Token).

## Starter-Artefakte (exakte Versionen)

`package.json` (Muster A, minimal — aktuelle Baseline):
```json
{
  "name": "<projekt>-frontend",
  "version": "0.1.0",
  "private": true,
  "engines": { "node": "24.x" },
  "scripts": { "dev": "next dev", "build": "next build", "start": "next start" },
  "dependencies": { "next": "^16.5.3", "react": "^19.2.0", "react-dom": "^19.2.0" },
  "devDependencies": {
    "@types/node": "^22.0.0", "@types/react": "^19.2.0", "@types/react-dom": "^19.2.0",
    "@tailwindcss/postcss": "4.3.0", "tailwindcss": "4.3.0", "typescript": "^5.9.0"
  }
}
```
> Kein `lint`-Script mit `next lint`: Das Kommando gibt es in Next.js 16 nicht mehr. Wer Linting braucht, richtet ESLint separat ein (`"lint": "eslint ."` plus eslint-devDependencies) und aktualisiert danach die `package-lock.json` mit `npm install`.
> Tailwind 4 braucht **kein** `autoprefixer`/`postcss` mehr (das Plugin `@tailwindcss/postcss` bündelt Lightning CSS). Exakte Patch-Versionen vor dem Festschreiben mit `npm view <pkg> version` prüfen, außer bei Tailwind (siehe nächster Hinweis).
> ⚠️ **`engines` stehen lassen und Tailwind exakt auf 4.3.0 lassen** (`tailwindcss` und `@tailwindcss/postcss`, ohne `^`; der `frontend-starter` hält 4.3.0 über seine `package-lock.json`, deshalb dort kein `npm update` und die Lock-Datei nicht löschen). Ab 4.3.4 lädt Tailwind `magic-string` 1.x, ein reines ES-Modul. Ohne `engines` baut ein Server mit Coolify und Nixpacks mit Node 22.11 aus einem alten Paketstand und kann es nicht per `require()` laden: Das Veröffentlichen bricht mit „require() of ES Module …/magic-string“ ab, lokal mit neuerem Node fällt es nicht auf. Mit `"engines": { "node": "24.x" }` nimmt Nixpacks einen neueren Paketstand, dann baut auch das neuere Tailwind (geprüft mit 4.3.5 am 03.12.2026). Der Pin auf 4.3.0 bleibt als Netz für Server ohne diese Wirkung.
> ⚠️ **Nicht `NIXPACKS_NODE_VERSION=24` als Umgebungswert setzen.** Ohne `engines` scheitert der Bau damit schon beim Einrichten („undefined variable 'nodejs_24'“). Die Node-Version steuert allein `engines`.
- Map-App: zusätzlich `"maplibre-gl": "^4.7.1"` unter dependencies.
- AI-Streaming (Muster C): zusätzlich `"ai": "^6.0.0"`, `"@ai-sdk/anthropic": "^3.0.0"`, `"@ai-sdk/react": "^3.0.0"` unter dependencies (Code-Snippets im Skill `frontend-build`).
- Prosa/Markdown-lastig: `"@tailwindcss/typography": "^0.5.15"` unter devDependencies, in TW4 via `@plugin "@tailwindcss/typography";` in der globalen CSS aktivieren.

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2017", "lib": ["dom", "dom.iterable", "esnext"], "allowJs": true, "skipLibCheck": true,
    "strict": true, "noEmit": true, "esModuleInterop": true, "module": "esnext",
    "moduleResolution": "bundler", "resolveJsonModule": true, "isolatedModules": true,
    "jsx": "react-jsx", "incremental": true, "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", ".next/dev/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

`next.config.mjs`, Muster A (ohne Proxy):
```js
/** @type {import('next').NextConfig} */
export default {
  // Kein Turbopack-Cache für `next build` (Grund im Hinweis darunter).
  experimental: { turbopackFileSystemCacheForBuild: false },
  // Bildoptimierer aus wie im frontend-starter (Grund im Skill frontend-build, Abschnitt „Bilder“)
  images: { unoptimized: process.env.IMAGE_OPTIMIZER_ENABLED !== "true" },
};
```
`next.config.mjs`, Muster B (Proxy):
```js
const backend = process.env.BACKEND_URL || "http://127.0.0.1:8080";
/** @type {import('next').NextConfig} */
export default {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend}/:path*` }];
  },
  experimental: { turbopackFileSystemCacheForBuild: false },
  // Bildoptimierer aus wie im frontend-starter (Grund im Skill frontend-build, Abschnitt „Bilder“)
  images: { unoptimized: process.env.IMAGE_OPTIMIZER_ENABLED !== "true" },
};
```
> ⚠️ **Build-Cache aus** (`experimental.turbopackFileSystemCacheForBuild: false`, im `frontend-starter` schon gesetzt): Next.js 16 speichert bei `next build` Zwischenstände in `.next/cache/turbopack`, und der Build-Server behält `.next/cache` von Bau zu Bau. Am 03.12.2026 kam so ein einmal gecachter Fehler auch nach der Reparatur bei jedem Bau wieder. Lokal landen ohne den Schalter außerdem Umgebungswerte im Cache. `next dev` behält seinen Cache.

> ⚠️ **Bildoptimierer aus** (`images.unoptimized`, im `frontend-starter` schon gesetzt): `/_next/image` holt Bilder über den eigenen Server nach und folgt dabei auch dem `/api`-Rewrite aus Muster B, an Regeln eines vorgeschalteten Webservers vorbei. Einschalten nur mit `IMAGE_OPTIMIZER_ENABLED=true` beim Bauen und beim Start, nie zusammen mit Muster B (Skill `frontend-build`, Abschnitt „Bilder“).

**Tailwind 4 (CSS-first — kein `tailwind.config.ts` mehr):**

`postcss.config.mjs`:
```js
export default { plugins: { "@tailwindcss/postcss": {} } };
```

`app/globals.css` (Kopf) — Content wird automatisch erkannt, Theme/Brand via `@theme`:
```css
@import "tailwindcss";

@theme {
  --color-brand: #0ea5e9;   /* eigene Brand-Farben als CSS-Variablen */
}
```
- Liegen Quellen außerhalb der Standardpfade: `@source "../pfad";` in der CSS ergänzen.
- `@import "tailwindcss";` ersetzt die alten `@tailwind base/components/utilities;`-Direktiven (TW3).

## Ordnergerüst
```
app/            # page.tsx, layout.tsx, globals.css (@import "tailwindcss") (+ ggf. /api Routes)
components/      # wiederverwendbare UI
lib/            # n8n.ts | api.ts, types.ts (+ ai/model.ts bei Muster C)
postcss.config.mjs  next.config(.mjs|.ts)  tsconfig.json  .env.local.example
```

## Vor erstem Deploy
- `.env.local.example` mit allen benötigten Variablen (siehe Env-Checkliste in `frontend-build`).
- `npm install && npm run build` muss grün sein.
- Vercel-Projekt verbinden (Monorepo: `rootDirectory = frontend`), Env-Vars setzen, dann `git push`.
