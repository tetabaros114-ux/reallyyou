# ReallyYou? — instrucțiuni pentru Claude Code

@AGENTS.md

## Ce e proiectul

ReallyYou? e un site în română: omul urcă un export de chat WhatsApp și primește un raport sincer despre relație, scris de personaje („Telefonul”, „Bifa Albastră”, „Last Seen”, „Memento”, „99+” pentru grupuri), cu citate exacte din chat ca dovadă. Previzualizarea e gratuită, raportul complet și rapoartele următoare se plătesc per raport (Stripe, în lei).

Planul complet (calendar, buget, decizii): `docs/PLAN.md` (copie a documentului https://claude.ai/artifact/2Dd7z8cpZ5mhdtENqVp2w5)

## Comenzi

- `npm run dev` — local, port 3000. Fără `OPENROUTER_API_KEY` rulează în mod demo (rapoarte simulate, marcate „[DEMO]”).
- `npm test` — testele parserului (`tests/*.test.ts`, cu tsx).
- `npm run lint`, `npx tsc --noEmit`, `npm run build` — trebuie să treacă înainte de orice commit.
- Variabilele de mediu sunt în `.env.example`. `CHAT_ENCRYPTION_KEY` (base64, 32 bytes) e obligatorie în producție.
- Chat de test: `tests/fixtures/demo_chat_sintetic.txt` (Andrei și Maria, inventat).

## Unde e ce

- `src/lib/whatsapp/` — `parse.ts` (iOS + Android, RO + EN), `stats.ts` (cifrele), `select.ts` (fragmentele trimise la AI).
- `src/lib/ai/` — `characters.ts` (personaje + regulile comune), `report.ts` (cititor → scriitor), `verify.ts` (scoate citatele care nu există în chat), `llm.ts` (OpenRouter), `mock.ts` (demo).
- `src/lib/server/` — `store.ts` (local `.data/` sau Supabase), `crypto.ts` (AES-256-GCM, tokenuri hash-uite), `service.ts`, `pricing.ts`, `email.ts`.
- `src/app/api/` — `chats`, `reports/[id]/generate`, `checkout`, `stripe/webhook`, `feedback`, `cron/cleanup`.
- `src/app/` — `page.tsx` (prima pagină), `incarca/` (încărcare), `r/[id]/` (raportul), pagini legale.
- `supabase/migrations/0001_init.sql` — schema.

## Reguli care nu se negociază

- Niciun chat real în repo, în teste, în exemple sau în marketing. Doar chaturi inventate.
- Citatele trec mereu prin `verify.ts`. Nu se scoate verificarea ca să „iasă mai bine” textul.
- Datele: chatul criptat la stocare, șters la 48 h fără plată / 7 zile după ultimul raport, `provider.data_collection: "deny"` la OpenRouter, fără antrenare pe chaturi, fără tieruri gratuite de API care păstrează date.
- Platformă 18+. Fără marketing în licee. Fără diagnostice medicale sau psihologice în rapoarte.
- Identitate proprie: nu copiem textele, numele sau designul What Brandon Thinks. Fără recenzii sau testimoniale inventate.
- Design (sfaturile lui Călin și Flo): animații intenționate, un singur lucru se mișcă odată, fără bounce/shake, UI de telefon realist în culorile brandului (nu culori iOS), aspect curat, „de companie americană”. Recenziile reale, când vor exista, stau chiar înainte de prețuri.

## Etapa curentă

### 1. Mutare pe Netlify (Teta are deja abonament)

- Citește documentația actuală Netlify pentru Next.js înainte să scrii cod; nu te baza pe ce știi din memorie.
- `netlify.toml` cu build-ul Next.js. Șterge `vercel.json`.
- Generarea raportului durează peste limita funcțiilor sincrone: mut-o într-o funcție de fundal Netlify (până la 15 minute). Ruta `POST /api/reports/[id]/generate` doar o pornește și răspunde imediat; pagina raportului face deja polling.
- Curățenia zilnică (`/api/cron/cleanup`) devine funcție programată Netlify (o dată pe zi), protejată cu `CRON_SECRET`.
- Încărcarea rămâne comprimată gzip în browser (limita de body).
- La final: un deploy de test în mod demo, cu `DEMO_PAYMENTS=1`, și linkul.

### 2. AI-ul real

- Verifică pe OpenRouter că modelele din `.env.example` există și ce costă.
- Rulează un raport complet pe chatul sintetic și scrie în `docs/costuri-ai.md` tokenii și costul per raport.
- Nu schimba regulile din `characters.ts` fără să-mi spui.

### După

Supabase în UE (Frankfurt), domeniu + Resend, Stripe pe firmă, pagini legale cu datele firmei. Ordinea e în plan.

## Cum lucrăm

- Teta lucrează în paralel la design. Nu modifica fișierele de UI (`src/app/page.tsx`, `src/app/incarca/`, `src/app/r/`, `src/components/`, `globals.css`) în etapa 1–2, decât dacă e strict nevoie, și spune-i.
- Commit-uri mici, în română, cu teste/lint/build trecute. Push doar când îți cere.

## Agentul de design

Pentru orice lucru de UI/UX folosește agentul `flo-virtual` (`.claude/agents/flo-virtual.md`): gândește ca Flo și Călin și verifică vizual la 390×844 și 1440×900.
