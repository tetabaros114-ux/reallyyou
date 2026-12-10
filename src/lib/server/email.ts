import { Resend } from "resend";

const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function sendReportLink(to: string, reportId: string, token: string) {
  const link = `${site()}/r/${reportId}?k=${encodeURIComponent(token)}`;
  const subject = "Raportul tău ReallyYou? e gata";
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#111">
    <p>Telefonul tău a terminat de citit.</p>
    <p><a href="${link}" style="display:inline-block;background:#ff6a4d;color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:600">Deschide raportul</a></p>
    <p style="color:#666;font-size:13px">Linkul e personal. Oricine îl are poate citi raportul, așa că nu-l trimite mai departe.<br>
    Chatul se șterge automat la 7 zile după ultimul raport. Raportul rămâne până îl ștergi tu.</p></div>`;
  if (!process.env.RESEND_API_KEY) {
    console.log(`[email demo] către ${to}: ${link}`);
    return;
  }
  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({ from: process.env.EMAIL_FROM ?? "ReallyYou? <raport@reallyyou.ro>", to, subject, html });
}
