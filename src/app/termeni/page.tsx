import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Termeni și condiții — ReallyYou?" };

export default function Page() {
  return (
    <LegalPage title="Termeni și condiții">
      <p>Serviciul ReallyYou? este oferit de [DENUMIRE SRL], CUI [...], [adresă], [email].</p>
      <h2>Ce este și ce nu este</h2>
      <p>ReallyYou? generează cu ajutorul AI rapoarte de divertisment și reflecție pe baza unei conversații încărcate de tine. Nu este terapie, consiliere psihologică, juridică sau medicală. Rapoartele pot conține erori; citatele sunt verificate automat față de chat.</p>
      <h2>Cine poate folosi serviciul</h2>
      <ul>
        <li>Doar persoane de cel puțin 18 ani.</li>
        <li>Doar pentru conversații la care ai participat.</li>
        <li>Nu poți folosi rapoartele pentru a hărțui, a urmări sau a controla pe cineva.</li>
      </ul>
      <h2>Prețuri și plată</h2>
      <p>Prețurile sunt afișate în lei, cu TVA inclus. Plata se face prin Stripe. Previzualizarea e gratuită.</p>
      <h2>Dreptul de retragere</h2>
      <p>Raportul este conținut digital livrat imediat. La plată ceri expres livrarea imediată și confirmi că pierzi dreptul de retragere de 14 zile (OUG 34/2014). Dacă raportul nu poate fi generat din vina noastră, primești banii înapoi.</p>
      <h2>Litigii</h2>
      <p>Ne poți scrie la [email]. Poți apela și la ANPC — SAL sau la platforma europeană SOL.</p>
    </LegalPage>
  );
}
