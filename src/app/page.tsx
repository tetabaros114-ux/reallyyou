import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { CHARACTERS, type CharacterId } from "@/lib/ai/characters";
import { PRODUCTS, formatLei } from "@/lib/server/pricing";
import { SiteFooter } from "@/components/SiteFooter";

const CAST: CharacterId[] = ["telefonul", "bifa", "lastseen", "memento", "99plus"];

function LockNotif({ who, time, children }: { who: CharacterId; time: string; children: React.ReactNode }) {
  return (
    <div className="notif p-3 flex gap-2.5 text-left">
      <Avatar id={who} size={34} />
      <div className="min-w-0">
        <div className="flex justify-between gap-3 text-[11px] text-mute"><span className="font-semibold text-ink/90">{CHARACTERS[who].name}</span><span>{time}</span></div>
        <div className="text-[13px] leading-snug">{children}</div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex-1">
      <header className="max-w-5xl mx-auto px-5 py-5 flex items-center justify-between">
        <div className="font-extrabold text-lg tracking-tight">ReallyYou<span className="text-coral">?</span></div>
        <Link href="/incarca" className="btn-ghost !py-2 !px-4 text-sm">Încarcă un chat</Link>
      </header>

      <section className="max-w-5xl mx-auto px-5 pt-6 pb-16 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <p className="text-coral font-semibold text-sm mb-3">Pentru 18+ · în română · cu dovezi din mesaje</p>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.05]">
            Telefonul tău a văzut tot.<br />Acum vorbește.
          </h1>
          <p className="text-mute text-lg mt-5 max-w-md">
            Urci un chat. Telefonul îți spune sincer cine trage, cine fuge și cine are dreptate, cu citate din mesaje ca dovadă.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link href="/incarca" className="btn text-base">Vreau verdictul</Link>
            <a href="#cum" className="btn-ghost">Cum merge</a>
          </div>
          <p className="text-xs text-mute mt-4">Începutul raportului e gratuit. Chatul se șterge automat.</p>
        </div>

        <div className="mx-auto w-[300px] rounded-[44px] border border-line bg-[#09080d] p-3 shadow-2xl shadow-coral/10">
          <div className="rounded-[34px] bg-gradient-to-b from-[#221d33] to-[#120f19] px-3 pt-10 pb-6 min-h-[520px]">
            <div className="text-center">
              <div className="text-xs text-mute">vineri, 14 februarie</div>
              <div className="text-6xl font-light tracking-tight mt-1">03:12</div>
            </div>
            <div className="space-y-2 mt-8">
              <LockNotif who="telefonul" time="acum">Ai început conversația de 41 de ori. El, de 12. Și tot tu întrebi „de ce nu răspunzi?”.</LockNotif>
              <LockNotif who="bifa" time="acum 2 min">L-ai lăsat pe seen de 9 ori luna asta. Nu mă uita așa.</LockNotif>
              <LockNotif who="lastseen" time="acum 5 min">Din octombrie, conversațiile voastre se termină cu tot mai puține cuvinte.</LockNotif>
              <LockNotif who="memento" time="07:00">Azi nu mai răspunzi cu „ok”. Snooze nu există.</LockNotif>
            </div>
            <p className="text-[10px] text-mute text-center mt-6">Exemplu inventat. Raportul tău folosește doar chatul tău.</p>
          </div>
        </div>
      </section>

      <section id="cum" className="max-w-5xl mx-auto px-5 py-14">
        <h2 className="text-2xl font-bold mb-6">Cum merge</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            ["1", "Exportă chatul", "În WhatsApp: deschide conversația → numele → Exportă chatul → Fără media. Primești un .zip."],
            ["2", "Urcă-l aici", "Alegi cine ești tu în chat și ce relație aveți. Cifrele se calculează imediat."],
            ["3", "Citește verdictul", "Începutul e gratuit. Deblochezi tot raportul și pui întrebări pentru rapoarte noi."],
          ].map(([n, t, d]) => (
            <div key={n} className="rounded-3xl border border-line bg-panel p-5">
              <div className="w-8 h-8 rounded-full bg-coral text-[#1a0d09] font-bold grid place-items-center mb-3">{n}</div>
              <div className="font-semibold mb-1">{t}</div>
              <p className="text-mute text-sm">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-5 py-14">
        <h2 className="text-2xl font-bold mb-2">Cine îți citește chatul</h2>
        <p className="text-mute mb-6">Telefonul scrie primul raport. Ceilalți apar pe măsură ce sapi mai adânc și îl contrazic intenționat.</p>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {CAST.map((id) => (
            <div key={id} className="rounded-3xl border border-line bg-panel p-5 flex gap-3">
              <Avatar id={id} size={44} />
              <div>
                <div className="font-semibold">{CHARACTERS[id].name}</div>
                <div className="text-sm text-mute">{CHARACTERS[id].tagline}</div>
                <div className="text-xs text-coral mt-1">{id === "99plus" ? "pentru grupuri" : CHARACTERS[id].unlocksAt === 1 ? "raportul 1" : `din raportul ${CHARACTERS[id].unlocksAt}`}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="preturi" className="max-w-5xl mx-auto px-5 py-14">
        <h2 className="text-2xl font-bold mb-6">Prețuri</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
          {(["report", "bundle", "followup", "group"] as const).map((k) => (
            <div key={k} className={`rounded-3xl border p-5 ${k === "bundle" ? "border-coral bg-coral/10" : "border-line bg-panel"}`}>
              <div className="font-semibold">{PRODUCTS[k].name}</div>
              <div className="text-2xl font-extrabold my-2">{formatLei(PRODUCTS[k].amount)}</div>
              <p className="text-sm text-mute">{PRODUCTS[k].description}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-mute mt-4">Previzualizarea e gratuită: verdictul, cifrele și începutul raportului. Prețurile includ TVA.</p>
      </section>

      <section className="max-w-5xl mx-auto px-5 py-14">
        <div className="rounded-3xl border border-line bg-panel p-6 md:p-8 grid md:grid-cols-3 gap-6">
          <div className="md:col-span-1"><h2 className="text-2xl font-bold">Ce se întâmplă cu chatul</h2></div>
          <ul className="md:col-span-2 space-y-3 text-[15px]">
            <li><b>Se păstrează criptat, în UE.</b> Dacă nu cumperi nimic, îl ștergem în 48 de ore. Altfel, la 7 zile după ultimul raport.</li>
            <li><b>Nu antrenăm AI pe el.</b> Nici noi, nici furnizorii de modele.</li>
            <li><b>Îl poți șterge oricând</b>, împreună cu rapoartele, cu un singur buton.</li>
            <li><b>Doar chaturi la care ai participat.</b> Doar pentru 18+.</li>
          </ul>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
