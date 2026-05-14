# Kilometertagebuch

Next.js-App zum Tracken des monatlichen Kilometerverbrauchs gegen ein Monats-Limit. Geräteübergreifend synchron über Vercel KV.

## Stack

- Next.js 14 (App Router) + TypeScript
- Vercel KV (Redis) als Datenbank
- Cookie-basierter Passwort-Schutz
- Lucide Icons, Inter Font

## Deployment auf Vercel

### 1. Vorbereitung

```bash
# Im Projekt-Verzeichnis
npm install
```

Optional lokal testen:

```bash
# .env.local anlegen
echo "APP_PASSWORD=test123" > .env.local
npm run dev
```

Achtung: Lokal funktioniert die KV-Datenbank nicht ohne Vercel-Credentials. Du kannst lokal trotzdem das Login-Flow testen.

### 2. Auf GitHub pushen (optional, empfohlen)

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/DEIN-USER/kilometertagebuch.git
git push -u origin main
```

### 3. Vercel-Projekt anlegen

Variante A — über die Vercel-Website:

1. https://vercel.com/new öffnen
2. GitHub-Repo importieren (oder Drag-and-Drop ohne Git)
3. Framework wird automatisch als Next.js erkannt
4. **NICHT direkt deployen** — erst KV einrichten (Schritt 4)

Variante B — über die CLI:

```bash
npm i -g vercel
vercel
# Folgt dem Prompt, links das Projekt
```

### 4. Vercel KV anbinden

1. Im Vercel-Dashboard das Projekt öffnen
2. Tab **Storage** → **Create Database** → **KV**
3. Namen vergeben (z.B. `kilometertagebuch-kv`), Region wählen (Frankfurt ist nahe)
4. **Connect to Project** → das Kilometertagebuch-Projekt auswählen
5. Vercel setzt automatisch alle KV_*-Umgebungsvariablen

### 5. Passwort setzen

1. Dashboard → **Settings** → **Environment Variables**
2. Neue Variable:
   - Name: `APP_PASSWORD`
   - Value: dein gewähltes Passwort
   - Environments: Production, Preview, Development alle ankreuzen
3. Speichern

### 6. Deployen

- Wenn über GitHub: Vercel deployt automatisch beim nächsten Push, oder im Dashboard **Deployments → Redeploy**
- Wenn über CLI: `vercel --prod`

### 7. Aufrufen

URL aus dem Vercel-Dashboard (z.B. `https://kilometertagebuch.vercel.app`). Passwort eingeben, fertig.

## Custom Domain (optional)

Im Vercel-Dashboard unter **Settings → Domains** eigene Domain hinzufügen. DNS-Eintrag bei deinem Domain-Provider setzen.

## Erste Daten importieren

Wenn du bereits Daten im Claude-Artifact hattest:

1. Dort auf **JSON** klicken → Datei herunterladen
2. In der gedeployten App auf **Import** klicken → JSON-Datei auswählen

## Anpassungen

- **Monats-Limit ändern**: `MONTHLY_LIMIT` in `app/page.tsx` (Zeile mit `const MONTHLY_LIMIT = 1000;`)
- **Akzentfarbe**: `ACCENT` in `app/page.tsx` und `#990000` in `app/login/page.tsx`
- **Tracking weiterer Daten**: `Entry` Interface in `lib/db.ts` erweitern

## Sicherheit

- Cookie ist `httpOnly` und `secure` in Production
- Cookie-Lebensdauer: 1 Jahr (anpassbar in `app/api/auth/route.ts`)
- Das Passwort liegt im Klartext als Env-Var und als Cookie — ausreichend für eine Single-User-App, nicht für Multi-Tenancy
- Bei Bedarf später durch echte Auth (NextAuth.js + Google) ersetzbar

## Kosten

Vercel Free Tier deckt diesen Use Case komplett ab:
- Vercel KV: 30k commands/Monat (massiv überdimensioniert für diesen Use Case)
- Vercel Hosting: 100 GB Bandwidth/Monat
