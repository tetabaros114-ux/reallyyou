import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Confidențialitate — ReallyYou?" };

export default function Page() {
  return (
    <LegalPage title="Politica de confidențialitate">
      <p>Operatorul datelor este [DENUMIRE SRL], CUI [...], cu sediul în [...]. Contact: [email]. Autoritatea de supraveghere: ANSPDCP.</p>
      <h2>Ce date prelucrăm</h2>
      <ul>
        <li>Conversația pe care o încarci, care poate conține date sensibile (de exemplu despre viața intimă sau sănătate) și mesajele altor persoane.</li>
        <li>Statisticile calculate din ea și rapoartele generate.</li>
        <li>Adresa de email, la plată, și datele de facturare.</li>
        <li>Feedbackul pe care îl dai raportului.</li>
      </ul>
      <h2>Temeiul</h2>
      <p>Acordul tău explicit, dat separat înainte de încărcare (art. 6(1)(a) și art. 9(2)(a) GDPR), și executarea contractului pentru plată și livrare.</p>
      <h2>Persoanele din chat care nu sunt utilizatori</h2>
      <p>Prelucrăm mesajele lor doar pentru raportul cerut de tine, nu le contactăm, nu le profilăm separat și le ștergem odată cu chatul. Pot cere ștergerea la [email].</p>
      <h2>Cât păstrăm</h2>
      <ul>
        <li>Chatul: șters în 48 de ore dacă nu cumperi nimic; altfel la 7 zile după ultimul raport.</li>
        <li>Rapoartele: până le ștergi tu, din pagina raportului.</li>
        <li>Logurile tehnice: maxim 90 de zile. Facturile: 10 ani, conform legii.</li>
        <li>Numere anonime (fără text și fără nume), doar dacă ai bifat opțiunea.</li>
      </ul>
      <h2>Cine ne ajută</h2>
      <p>Supabase (găzduire și stocare, regiune UE), Vercel (aplicația), Stripe (plăți), Resend (email), Sentry (erori), OpenRouter și furnizorii de modele AI la care trimite (generarea raportului, fără reținere și fără antrenare). Unele dintre aceste firme pot prelucra date în afara SEE, cu clauze contractuale standard.</p>
      <h2>Ce nu facem</h2>
      <p>Nu antrenăm modele AI pe chaturi sau rapoarte. Nu vindem date. Nu folosim chaturi reale în marketing.</p>
      <h2>Drepturile tale</h2>
      <p>Acces, rectificare, ștergere, restricționare, portabilitate, retragerea acordului oricând și plângere la ANSPDCP.</p>
    </LegalPage>
  );
}
