import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { Reveal } from "@/components/Reveal";
import { SiteFooter } from "@/components/SiteFooter";
import { CHARACTERS, type CharacterId } from "@/lib/ai/characters";
import { PRODUCTS, formatLei } from "@/lib/server/pricing";

const CAST: CharacterId[] = ["telefonul", "bifa", "lastseen", "memento", "99plus"];

function Logo() {
  return <span className="font-extrabold text-lg tracking-tight">ReallyYou<span className="text-coral">?</span></span>;
}

function LockNotif({ who, time, delay, children }: { who: CharacterId; time: string; delay: number; children: React.ReactNode }) {
  return (
    <div className="notif-in notif p-3 flex gap-2.5 text-left" style={{ animationDelay: `${delay}ms` }}>
      <Avatar id={who} size={34} />
      <div className="min-w-0">
        <div className="flex justify-between gap-3 text-[11px] text-mute"><span className="font-semibold text-ink/90">{CHARACTERS[who].name}</span><span>{time}</span></div>
        <div className="text-[13px] leading-snug">{children}</div>
      </div>
    </div>
  );
}

function Phone() {
  return (
    <div className="fade-up mx-auto w-[300px] rounded-[46px] border border-white/10 bg-[#08070b] p-[10px] shadow-[0_40px_120px_-30px_rgba(255,106,77,0.35)]" style={{ animationDelay: "300ms" }}>
      <div className="relative rounded-[37px] overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,#3a2a4f_0%,#1a1424_45%,#0e0b14_100%)] px-3 pt-3 pb-7 min-h-[560px]">
        <div className="flex justify-between items-center px-3 text-[11px] font-semibold">
          <span>03:12</span>
          <span className="w-24 h-6 rounded-full bg-black" />
          <span className="flex gap-1 items-center text-ink/80">
            <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden><rect x="0" y="7" width="3" height="3" rx="1" fill="currentColor" /><rect x="4.5" y="5" width="3" height="5" rx="1" fill="currentColor" /><rect x="9" y="2.5" width="3" height="7.5" rx="1" fill="currentColor" /><rect x="13" y="0" width="3" height="10" rx="1" fill="currentColor" opacity=".35" /></svg>
            <svg width="22" height="11" viewBox="0 0 22 11" aria-hidden><rect x=".5" y=".5" width="19" height="10" rx="3" stroke="currentColor" fill="none" opacity=".5" /><rect x="2" y="2" width="6" height="7" rx="1.5" fill="#ff6b7a" /><rect x="20.5" y="3.5" width="1.5" height="4" rx=".7" fill="currentColor" opacity=".5" /></svg>
          </span>
        </div>
        <div className="text-center mt-8">
          <div className="text-[13px] text-ink/70 font-medium">vineri, 14 februarie</div>
          <div className="text-[76px] font-semibold tracking-tight leading-none mt-1 tabular">03:12</div>
        </div>
        <div className="space-y-2 mt-9">
          <LockNotif who="telefonul" time="acum" delay={900}>Ai început conversația de 41 de ori. El, de 12. Și tot tu întrebi „de ce nu răspunzi?”.</LockNotif>
          <LockNotif who="bifa" time="2 min" delay={1700}>L-ai lăsat pe seen de 9 ori luna asta. Nu mă uita așa.</LockNotif>
          <LockNotif who="lastseen" time="5 min" delay={2500}>Din octombrie, conversațiile voastre se termină cu tot mai puține cuvinte.</LockNotif>
          <LockNotif who="memento" time="07:00" delay={3300}>Azi nu mai răspunzi cu „ok”. Snooze nu există.</LockNotif>
        </div>
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-28 h-1 rounded-full bg-white/60" />
      </div>
    </div>
  );
}

function Bar({ label, a, b }: { label: string; a: number; b: number }) {
  return (
    <div className="my-3">
      <div className="flex justify-between text-[13px] mb-1"><span>{label}</span><span className="text-mute tabular">{a} vs {b}</span></div>
      <div className="flex h-2.5 rounded-full overflow-hidden bg-line">
        <div className="bar-grow bg-coral" style={{ width: `${(a / (a + b)) * 100}%` }} />
        <div className="bar-grow bg-lilac" style={{ width: `${(b / (a + b)) * 100}%`, transitionDelay: "150ms" }} />
      </div>
    </div>
  );
}

function ReportPreview() {
  return (
    <div className="rounded-[32px] border border-line bg-panel/80 p-4 md:p-5 space-y-3 shadow-2xl shadow-black/40">
      <div className="notif p-4 flex gap-3">
        <Avatar id="telefonul" size={38} />
        <div>
          <div className="flex justify-between text-xs text-mute mb-1"><span className="font-semibold text-ink/90">Telefonul</span><span>raport 1</span></div>
          <p className="font-bold leading-snug">Pe hârtie sunteți egali. La prima ceartă, tu fugi și ea aleargă după tine.</p>
        </div>
      </div>
      <div className="notif p-4">
        <div className="flex gap-4 text-xs text-mute"><span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-coral mr-1.5 align-middle" />Tu</span><span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-lilac mr-1.5 align-middle" />Ea</span></div>
        <Bar label="Cine începe conversația" a={52} b={48} />
        <Bar label="„Te rog”" a={14} b={96} />
        <Bar label="Răspunsuri seci („ok”, „.”)" a={88} b={21} />
      </div>
      <div className="rounded-3xl border border-line bg-panel p-4">
        <div className="font-bold mb-2">Tiparul care se repetă</div>
        <div className="flex justify-start my-1.5"><div className="max-w-[85%] rounded-2xl rounded-bl-md bg-panel-2 border border-line px-3.5 py-2 text-[14px]">mi-ai zis că vii și n-ai mai venit<div className="text-[11px] text-mute mt-1">Ea · 7 iulie, 15:21</div></div></div>
        <div className="flex justify-end my-1.5"><div className="max-w-[85%] rounded-2xl rounded-br-md bg-coral/20 border border-coral/40 px-3.5 py-2 text-[14px]">ok<div className="text-[11px] text-mute mt-1">Tu · 7 iulie, 16:13</div></div></div>
        <p className="locked text-[14px] mt-2">După 40 de minute ai scris „ok”, apoi ai blocat conversația. Cu 40 de minute înainte știai exact ce greșiseși.</p>
      </div>
      <p className="text-[11px] text-mute text-center">Exemplu inventat. Raportul tău folosește doar chatul tău.</p>
    </div>
  );
}

export default function Home() {
  const separate = PRODUCTS.report.amount + 3 * PRODUCTS.followup.amount;
  return (
    <main className="flex-1">
      <header className="max-w-6xl mx-auto px-5 py-5 flex items-center justify-between">
        <Logo />
        <nav className="flex items-center gap-6 text-sm text-mute">
          <a href="#cum" className="hidden sm:inline hover:text-ink">Cum merge</a>
          <a href="#preturi" className="hidden sm:inline hover:text-ink">Prețuri</a>
          <Link href="/incarca" className="btn-ghost !py-2 !px-4 text-sm text-ink">Încarcă un chat</Link>
        </nav>
      </header>

      <section className="max-w-6xl mx-auto px-5 pt-8 md:pt-16 pb-20 grid md:grid-cols-[1.1fr_1fr] gap-12 items-center">
        <div>
          <p className="fade-up text-coral font-semibold text-sm mb-4">Pentru 18+ · în română · cu dovezi din mesaje</p>
          <h1 className="text-[44px] md:text-[64px] font-extrabold tracking-[-0.035em] leading-[1.02]">
            <span className="mask"><span>Telefonul tău</span></span>
            <span className="mask"><span style={{ animationDelay: "120ms" }}>a văzut tot.</span></span>
            <span className="mask"><span style={{ animationDelay: "240ms" }} className="text-coral">Acum vorbește.</span></span>
          </h1>
          <p className="fade-up text-mute text-lg md:text-xl mt-6 max-w-md leading-relaxed" style={{ animationDelay: "500ms" }}>
            Urci un chat. Telefonul îți spune sincer cine trage, cine fuge și cine are dreptate. Cu citate din mesaje ca dovadă.
          </p>
          <div className="fade-up flex flex-wrap gap-3 mt-8" style={{ animationDelay: "650ms" }}>
            <Link href="/incarca" className="btn text-base !px-6">Vreau verdictul gratuit</Link>
            <a href="#raport" className="btn-ghost">Vezi un exemplu</a>
          </div>
          <div className="fade-up flex flex-wrap gap-x-5 gap-y-2 mt-8 text-xs text-mute" style={{ animationDelay: "800ms" }}>
            <span>✓ Începutul e gratuit</span><span>✓ Chatul se șterge automat</span><span>✓ Date în UE</span>
          </div>
        </div>
        <Phone />
      </section>

      <section id="raport" className="max-w-6xl mx-auto px-5 py-16 grid md:grid-cols-2 gap-12 items-center">
        <Reveal>
          <p className="text-coral font-semibold text-sm mb-3">Ce primești</p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">Nu un horoscop. Un raport cu dovezi.</h2>
          <p className="text-mute text-lg mt-4 leading-relaxed">Cifrele sunt calculate exact din chat: cine începe, cine răspunde, cine scrie „te rog” și cine „ok”. Apoi Telefonul îți spune ce înseamnă, cu citatul și ora la care s-a întâmplat.</p>
          <ul className="mt-6 space-y-3 text-[15px]">
            <li className="flex gap-3"><span className="text-coral">●</span>Fiecare citat e verificat automat în chat. Dacă nu există, nu apare.</li>
            <li className="flex gap-3"><span className="text-coral">●</span>Verdictul, tiparul certurilor, cronologia, ce faci bine și ce faci prost.</li>
            <li className="flex gap-3"><span className="text-coral">●</span>La final, trei întrebări pentru raportul următor.</li>
          </ul>
        </Reveal>
        <Reveal delay={150}><ReportPreview /></Reveal>
      </section>

      <section id="cum" className="max-w-6xl mx-auto px-5 py-16">
        <Reveal><h2 className="text-3xl font-extrabold tracking-tight mb-8">Trei pași, sub trei minute</h2></Reveal>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            ["1", "Exportă chatul", "În WhatsApp: conversația → numele → Exportă chatul → Fără media."],
            ["2", "Urcă-l aici", "Alegi cine ești tu în chat. Cifrele apar imediat."],
            ["3", "Citește verdictul", "Începutul e gratuit. Deblochezi restul și pui întrebări noi."],
          ].map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 120}>
              <div className="h-full rounded-3xl border border-line bg-panel p-6">
                <div className="text-coral font-extrabold text-sm mb-6">0{n}</div>
                <div className="font-bold text-lg mb-1">{t}</div>
                <p className="text-mute text-[15px]">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-16">
        <Reveal>
          <h2 className="text-3xl font-extrabold tracking-tight">Cine îți citește chatul</h2>
          <p className="text-mute text-lg mt-3 mb-8 max-w-xl">Telefonul scrie primul raport. Ceilalți apar pe măsură ce sapi și îl contrazic intenționat.</p>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CAST.map((id, i) => (
            <Reveal key={id} delay={i * 90}>
              <div className="h-full rounded-3xl border border-line bg-panel p-5">
                <Avatar id={id} size={48} />
                <div className="font-bold mt-4">{CHARACTERS[id].name}</div>
                <div className="text-sm text-mute mt-1">{CHARACTERS[id].tagline}</div>
                <div className="text-xs text-coral mt-3 font-semibold">{id === "99plus" ? "Pentru grupuri" : CHARACTERS[id].unlocksAt === 1 ? "Raportul 1" : `Din raportul ${CHARACTERS[id].unlocksAt}`}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-10">
        <Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px rounded-3xl overflow-hidden border border-line bg-line">
            {[
              ["Citate verificate", "Codul verifică fiecare citat în chat înainte să-l vezi."],
              ["Șters automat", "În 48 de ore dacă nu cumperi, altfel la 7 zile după raport."],
              ["Date în UE", "Criptat la stocare. Îl poți șterge oricând, cu un buton."],
              ["Fără antrenare AI", "Chatul tău nu e folosit ca să antrenăm modele."],
            ].map(([t, d]) => (
              <div key={t} className="bg-panel p-5"><div className="font-bold">{t}</div><p className="text-sm text-mute mt-1">{d}</p></div>
            ))}
          </div>
        </Reveal>
      </section>

      <section id="preturi" className="max-w-6xl mx-auto px-5 py-16">
        <Reveal><h2 className="text-3xl font-extrabold tracking-tight mb-8">Prețuri</h2></Reveal>
        <div className="grid md:grid-cols-3 gap-4 items-stretch">
          <Reveal>
            <div className="h-full rounded-3xl border border-line bg-panel p-6">
              <div className="font-bold">{PRODUCTS.report.name}</div>
              <div className="text-4xl font-extrabold tracking-tight my-3 tabular">{formatLei(PRODUCTS.report.amount)}</div>
              <p className="text-mute text-[15px]">{PRODUCTS.report.description}.</p>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="relative h-full rounded-3xl border-2 border-coral bg-coral/10 p-6">
              <span className="absolute -top-3 left-6 bg-coral text-[#1a0d09] text-xs font-bold px-3 py-1 rounded-full">Cel mai ales</span>
              <div className="font-bold">{PRODUCTS.bundle.name}</div>
              <div className="flex items-baseline gap-3 my-3">
                <span className="text-4xl font-extrabold tracking-tight tabular">{formatLei(PRODUCTS.bundle.amount)}</span>
                <span className="text-mute line-through tabular">{formatLei(separate)}</span>
              </div>
              <p className="text-ink/85 text-[15px]">Raportul complet + 3 rapoarte următoare, cu oricare personaj. Plătești cu {formatLei(separate - PRODUCTS.bundle.amount)} mai puțin decât separat.</p>
            </div>
          </Reveal>
          <Reveal delay={240}>
            <div className="h-full rounded-3xl border border-line bg-panel p-6">
              <div className="font-bold">{PRODUCTS.group.name}</div>
              <div className="text-4xl font-extrabold tracking-tight my-3 tabular">{formatLei(PRODUCTS.group.amount)}</div>
              <p className="text-mute text-[15px]">{PRODUCTS.group.description}. Scris de 99+.</p>
            </div>
          </Reveal>
        </div>
        <p className="text-xs text-mute mt-5">Previzualizarea e gratuită. Raport următor: {formatLei(PRODUCTS.followup.amount)}. Prețurile includ TVA.</p>
      </section>

      <section className="max-w-3xl mx-auto px-5 py-16">
        <Reveal><h2 className="text-3xl font-extrabold tracking-tight mb-6">Întrebări</h2></Reveal>
        <div className="divide-y divide-line border-y border-line">
          {[
            ["Află cealaltă persoană?", "Nu. Nu trimitem nimic nimănui. Raportul e doar al tău, la un link personal."],
            ["E terapie?", "Nu. E o oglindă sinceră, pentru divertisment și reflecție. Dacă în chat apare ceva grav, raportul îți arată unde găsești ajutor real."],
            ["Ce chaturi merg?", "Chaturi WhatsApp în doi sau de grup, exportate fără media. Doar conversații la care ai participat."],
            ["Și dacă raportul greșește?", "La fiecare secțiune apeși „Nu e așa”. Așa învață produsul, fără să-ți păstrăm chatul."],
          ].map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="cursor-pointer list-none flex justify-between items-center font-semibold">{q}<span className="text-coral transition group-open:rotate-45">+</span></summary>
              <p className="text-mute mt-2 text-[15px]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-16">
        <Reveal>
          <div className="rounded-[36px] border border-line bg-[radial-gradient(80%_120%_at_100%_0%,rgba(255,106,77,0.22),transparent_60%),var(--panel)] p-8 md:p-12 text-center">
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">Ce crede telefonul tău?</h2>
            <p className="text-mute text-lg mt-3">Verdictul e gratuit. Durează sub trei minute.</p>
            <Link href="/incarca" className="btn text-base !px-7 mt-7">Încarcă un chat</Link>
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </main>
  );
}
