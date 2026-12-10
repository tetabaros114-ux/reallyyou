import Link from "next/link";
import { SiteFooter } from "./SiteFooter";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex-1">
      <div className="max-w-2xl mx-auto px-5 py-6">
        <Link href="/" className="font-extrabold text-lg tracking-tight">ReallyYou<span className="text-coral">?</span></Link>
        <h1 className="text-3xl font-extrabold tracking-tight mt-8 mb-2">{title}</h1>
        <p className="text-xs text-warn mb-8">Ciornă. Textul final se verifică cu un avocat înainte de lansare.</p>
        <div className="space-y-4 text-[15px] leading-relaxed text-ink/90 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-8 [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      </div>
      <SiteFooter />
    </main>
  );
}
