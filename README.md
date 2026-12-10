# ReallyYou?

Analizor de conversații WhatsApp pentru România. Urci exportul unui chat, iar **Telefonul** (și ceilalți: Bifa Albastră, Last Seen, Memento, 99+) îți spune sincer ce a văzut, cu citate din mesaje ca dovadă. Începutul raportului e gratuit, restul se plătește.

Planul complet de produs și business e în documentul „ReallyYou? — plan de produs și business”.

## Ce face MVP-ul

1. **Încărcare** (`/incarca`): fișierul `.zip`/`.txt` e citit în browser (JSZip), parsat, iar utilizatorul alege cine e și ce relație au. Textul e comprimat gzip și trimis la server (sub limita de 4,5 MB a Vercel).
2. **Previzualizare gratuită**: statisticile sunt calculate în cod, iar verdictul și prima secțiune sunt scrise de AI pe fragmente scurte.
3. **Plată** prin Stripe Checkout (lei, card / Apple Pay / Google Pay), cu renunțarea la dreptul de retragere pentru conținut digital.
4. **Raportul complet** în doi pași: un model ieftin cu context lung citește tot chatul și scoate un „dosar”, apoi modelul principal scrie raportul în vocea personajului. **Fiecare citat e verificat în cod** față de chat. Citatele inventate sunt scoase.
5. **Rapoarte următoare**: întrebări sugerate sau scrise de utilizator, cu alt personaj. Pachetul investigație dă 3 credite.
6. **Ștergere**: textul chatului e criptat (AES-256-GCM) și șters automat în 48 h dacă nu se cumpără nimic, altfel la 7 zile după ultimul raport (cron zilnic). Butonul „Șterge” șterge tot imediat.
7. **Email** cu linkul personal al raportului, după plată (Resend).
8. **Feedback** pe fiecare secțiune („E adevărat” / „Nu e așa” / „M-a ajutat”) și repere anonime opționale (doar numere).

## Stack

Next.js 16 (App Router) · Tailwind 4 · Supabase (Postgres + Storage, regiune UE) · Stripe · Resend · OpenRouter (Gemini Flash pentru citire, Claude Sonnet pentru scriere) · Vercel (regiunea `fra1`).

## Pornire locală

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fără nicio cheie, aplicația rulează complet în **mod demo**:
- datele stau în `.data/` (ignorat de git);
- rapoartele sunt construite doar din cifre și citate reale, marcate `[DEMO]`;
- plata e simulată (în `npm run dev`; pentru `npm start` setează `DEMO_PAYMENTS=1`).

Teste: `npm test` (parser, statistici, verificarea citatelor, pe chaturi sintetice).

## Configurare pentru producție

1. **Supabase**: proiect nou în regiune UE (Frankfurt). Rulează `supabase/migrations/0001_init.sql` în SQL Editor. Copiază `SUPABASE_URL` și `SUPABASE_SERVICE_ROLE_KEY`.
2. **Criptare**: `openssl rand -base64 32` → `CHAT_ENCRYPTION_KEY`. Nu o pierde: fără ea, chaturile salvate nu mai pot fi citite.
3. **OpenRouter**: `OPENROUTER_API_KEY`. Verifică pe openrouter.ai/models numele exacte ale modelelor și pune-le în `MODEL_READER` / `MODEL_WRITER`. Cererile trimit `provider.data_collection = "deny"`, ca să fie folosiți doar furnizori care nu rețin datele.
4. **Stripe**: `STRIPE_SECRET_KEY`. Webhook către `https://DOMENIU/api/stripe/webhook` pe evenimentul `checkout.session.completed` → `STRIPE_WEBHOOK_SECRET`. Activează Apple Pay / Google Pay din dashboard.
5. **Resend**: domeniu verificat, `RESEND_API_KEY`, `EMAIL_FROM`.
6. **Vercel**: importă repo-ul, setează variabilele și `CRON_SECRET`. Cron-ul din `vercel.json` rulează ștergerea zilnic.

## Ce urmează (v1)

- Card de verdict pentru story (imagine generată, fără citate și fără numele celuilalt).
- „Tiparul tău”: 2–3 chaturi citite împreună.
- Instagram și Messenger.
- Detectarea minorilor din chat (raportul nu se generează).
- Facturare automată (SmartBill / Oblio + e-Factura).
- Sentry și PostHog (UE, cu consimțământ).
- Textele legale finale, verificate de avocat (acum sunt ciorne în `/termeni` și `/confidentialitate`).

## Structură

```
src/lib/whatsapp/   parser, statistici, selecția fragmentelor (rulează și în browser)
src/lib/ai/         personaje, prompturi, generarea rapoartelor, verificarea citatelor, mod demo
src/lib/server/     stocare (Supabase / local), criptare, acces, plăți, email
src/app/api/        rutele API
src/app/            paginile: /, /incarca, /r/[id], /termeni, /confidentialitate
supabase/           schema SQL
tests/              teste pe chaturi sintetice
```
