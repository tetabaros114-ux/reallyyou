import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="max-w-5xl mx-auto px-5 py-10 text-xs text-mute border-t border-line mt-10">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <Link href="/termeni">Termeni și condiții</Link>
        <Link href="/confidentialitate">Confidențialitate</Link>
        <a href="https://anpc.ro/ce-este-sal/" target="_blank" rel="noreferrer">ANPC — SAL</a>
        <a href="https://consumer-redress.ec.europa.eu/" target="_blank" rel="noreferrer">SOL (soluționarea online a litigiilor)</a>
      </div>
      <p className="mt-4 max-w-2xl">
        ReallyYou? e un produs de divertisment și reflecție, nu terapie sau consiliere. Dacă ești în pericol, sună la 112.
        TelVerde Antisuicid: 0800 801 200. Linia pentru victimele violenței domestice: 0800 500 333.
      </p>
    </footer>
  );
}
