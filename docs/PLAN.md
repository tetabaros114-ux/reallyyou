# ReallyYou? — plan de execuție și finanțare

Actualizat: 13 decembrie 2026. Versiunea editabilă: https://claude.ai/artifact/2Dd7z8cpZ5mhdtENqVp2w5

## Unde suntem

MVP-ul merge cap-coadă în modul demo. Pentru lansare mai lipsesc trei lucruri: AI-ul real, găzduirea și partea legală/firma.

| Parte | Stare | Ce mai trebuie |
| --- | --- | --- |
| Citirea exporturilor WhatsApp (iPhone, Android, RO, EN) | Gata, testat | Teste pe mai multe exporturi reale de-ale noastre |
| Statistici pe tot chatul | Gata | — |
| Rapoarte AI cu personaje și citate verificate | Gata în cod, rulat doar în demo | Cheie OpenRouter, test pe chaturi reale, reglarea textelor |
| Plăți Stripe, pachete, linkuri pe email | Gata în modul de test | Cont Stripe activ pe firmă, Resend cu domeniul nostru |
| Criptare, ștergere automată la 48 h / 7 zile | Gata | Rularea zilnică pe Netlify |
| Design: prima pagină, încărcare, raport | Gata, refăcut după sfaturile lui Călin și Flo | Feedback de la testeri |
| Găzduire | Configurat pentru Vercel | Mutare pe Netlify (abonament existent) |
| Termeni și confidențialitate | Draft | Verificare la avocat, date firmă |

## Ținta: lansare pe 11 ianuarie 2027

Data ține doar dacă firma se depune săptămâna asta: ONRC durează 3–5 zile lucrătoare, iar contul Stripe pe firmă și contul bancar vin după. Dacă firma intră după 20 decembrie, lansarea trece pe 18 ianuarie. Valentine's (14 februarie) e momentul care contează.

„Gata de lansare” înseamnă:

- [ ] Un om din afară urcă un chat real de pe telefonul lui, fără ajutor, și primește verdictul gratuit în sub 3 minute.
- [ ] Raportul complet, generat cu AI-ul real, are doar citate care există în chat (verificat pe minim 10 chaturi de test cu acord).
- [ ] O plată reală cu cardul trece, iar raportul se deblochează și ajunge pe email.
- [ ] Chatul se șterge singur la termen, verificat pe server.
- [ ] Termenii și politica de confidențialitate au datele firmei și au trecut pe la avocat.
- [ ] Site-ul e pe domeniul nostru, pe Netlify, cu HTTPS.
- [ ] Există cel puțin 10 clipuri gata de postat pentru prima săptămână.

## Calendarul

| Ce | Când |
| --- | --- |
| Netlify + AI real | 14 – 20 dec |
| Firmă, bancă, Stripe | 15 dec – 5 ian |
| Avocat: termeni | 16 dec – 4 ian |
| Teste pe chaturi reale | 21 dec – 3 ian |
| Feedback de la testeri | 28 dec – 6 ian |
| Clipuri de lansare | 28 dec – 9 ian |
| **Lansare** | **11 ian** (sau 18 ian dacă firma întârzie) |
| Valentine's | 14 feb |
| Dragobete | 24 feb |

Netlify, AI-ul și testele nu așteaptă firma.

## Lista de lucru pentru platformă

Pașii 1–4 nu au nevoie de firmă.

1. **Mutare pe Netlify.** Generarea raportului într-o funcție de fundal (până la 15 minute), ștergerea zilnică ca funcție programată, apoi un link de test în modul demo.
2. **AI-ul real.** Cheie OpenRouter cu limită de cheltuieli, verificarea modelelor, primul raport real pe chatul sintetic (`tests/fixtures/demo_chat_sintetic.txt`).
3. **Test pe chaturi reale, cu acord.** 10 chaturi de la prieteni care acceptă în scris; notăm costul AI pe raport și tot ce iese greșit. Chaturile nu intră niciodată în repo.
4. **Reglarea textelor.** Tonul personajelor, verdictul, ordinea secțiunilor, după testele 2–3.
5. **Supabase în UE.** Proiect în Frankfurt, migrarea tabelelor, cheia de criptare doar pe server.
6. **Domeniul și emailul.** Domeniul .ro, Resend verificat pe domeniu, linkurile de raport pe email.
7. **Stripe pe firmă.** Cont activ, plată reală de test cu card propriu, rambursare de test.
8. **Pagini legale.** Datele firmei în termeni și în politica de confidențialitate, modificările cerute de avocat.
9. **Feedback de la testeri.** Prezentarea de feedback trimisă la 3–5 oameni, cu linkul de test, apoi corecturile.
10. **Lansare.** Verificare finală pe lista „Gata de lansare”, apoi site-ul deschis pentru toată lumea.

## Bugetul pe faze

Din ~12.850 lei, doar ~4.050 trebuie plătiți înainte de lansare. Sheet: https://claude.ai/artifact/3Asw5ySKCsu2u3Ymm7F1Hp

| Faza | Când | Ce include | Lei | Cumulat |
| --- | --- | --- | --- | --- |
| 0. Pornire | dec. – ian. | Firmă (ONRC 152, capital social 500, semnătură 250), domeniu 78, avocat 2.500 (estimare), teste AI 79, prima lună Supabase 123 și contabilitate 369 | ~4.050 | ~4.050 |
| 1. Lansare organică | ian. | 10 clipuri de la creatori | 2.400 | ~6.450 |
| 2. Reclame | feb. | TikTok 2 luni la minimul tehnic 5.906, a doua lună servere + contabilitate 492 | ~6.400 | ~12.850 |

Capitalul social rămâne în contul firmei.

## Cum completăm bugetul

Partenerii acoperă pornirea și lansarea; reclamele, cât se poate, din primele vânzări (~29,5 lei marjă pe raport → ~217 rapoarte plătesc faza 2).

| Scenariu | Cine pune banii | Ce acoperă | Lei |
| --- | --- | --- | --- |
| Intră amândoi | Mister și Călin | Fazele 0, 1, 2 | ~12.850 |
| Intră unul | Mister sau Călin | Fazele 0 și 1; reclamele din vânzări | ~6.450 |
| Nu intră încă nimeni | Teta | Doar faza 0, lansare organică | ~4.050 |

Se poate reduce: 5 clipuri în loc de 10 (−1.200 lei), reclame doar pe clipurile organice care au mers, ofertă mai mică de la avocat. Nu tăiem avocatul. Start-Up Nation nu ajută la lansare (înscrierile la cursuri s-au închis pe 27 noiembrie 2026).

## Decizii de luat săptămâna asta

- [ ] Firma: acum doar pe Teta (prinde 11 ianuarie, dar partenerii intră apoi prin cesiune de părți sociale) sau după răspunsul partenerilor (îi trecem direct în actul constitutiv).
- [ ] Data lansării: 11 sau 18 ianuarie.
- [ ] Răspunsurile lui Mister și Călin → alegem scenariul de buget.
- [ ] Avocatul: 2–3 oferte pentru termeni și confidențialitate.
- [ ] Testerii: 3–5 oameni pentru feedback și 10 chaturi de test cu acord scris.
- [ ] Pornim mutarea pe Netlify.

## Riscuri

| Risc | Semn | Ce facem |
| --- | --- | --- |
| Raportul AI real iese slab sau inventează | Citate respinse, texte generice | Reglăm instrucțiunile sau schimbăm modelul de scriere; amânăm lansarea, nu calitatea |
| Costul AI peste 1,6 lei pe raport | Facturile OpenRouter la teste | Limită de lungime pe chat, model mai ieftin pentru citire, preț revizuit |
| Firma sau Stripe întârzie de sărbători | Fără răspuns până pe 5 ianuarie | Lansare pe 18 ianuarie |
| Partenerii nu intră sau intră mai târziu | Fără răspuns până pe 20 decembrie | Scenariul „Nu intră încă nimeni” |
| Clipurile nu aduc vânzări | Vizualizări, dar puține verdicte gratuite | Schimbăm mesajul înainte de reclame |
| Cineva urcă chatul altcuiva sau un minor folosește site-ul | Reclamații | Confirmare 18+ și acord la încărcare, ștergere la cerere, fără marketing în licee |
