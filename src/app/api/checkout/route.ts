import Stripe from "stripe";
import { store, type Product } from "@/lib/server/store";
import { canAccess, fail, json } from "@/lib/server/access";
import { PRODUCTS } from "@/lib/server/pricing";
import { markPaid } from "@/lib/server/service";

const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function POST(req: Request) {
  const body = await req.json();
  const reportId = String(body.reportId ?? "");
  const s = store();
  const report = await s.getReport(reportId);
  if (!report) return fail("Raportul nu există.", 404);
  const chat = await s.getChat(report.chat_id);
  if (!chat || !(await canAccess(req, chat))) return fail("Nu ai acces.", 404);
  if (report.paid_at) return json({ url: `/r/${reportId}` });

  // produsul permis depinde de raport: primul raport (sau pachet), raport de grup, raport următor
  const requested = String(body.product ?? report.product) as Product;
  const allowed: Product[] = report.seq === 1 ? (chat.is_group ? ["group"] : ["report", "bundle"]) : ["followup"];
  const product = allowed.includes(requested) ? requested : allowed[0];
  const p = PRODUCTS[product];

  if (!process.env.STRIPE_SECRET_KEY) {
    // mod demo: plata e simulată. În producție doar cu DEMO_PAYMENTS=1 (testare locală), niciodată pe site-ul real.
    if (process.env.NODE_ENV === "production" && process.env.DEMO_PAYMENTS !== "1") return fail("Plățile nu sunt configurate.", 503);
    await markPaid(reportId, { product, email: null });
    return json({ url: `/r/${reportId}` });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "ro",
    currency: "ron",
    line_items: [{ quantity: 1, price_data: { currency: "ron", unit_amount: p.amount, product_data: { name: `ReallyYou? — ${p.name}`, description: p.description } } }],
    customer_creation: "if_required",
    // renunțarea la dreptul de retragere pentru conținut digital livrat imediat
    consent_collection: { terms_of_service: "required" },
    custom_text: {
      terms_of_service_acceptance: {
        message: "Accept [Termenii](" + site() + "/termeni) și cer livrarea imediată a raportului, renunțând la dreptul de retragere de 14 zile pentru conținut digital.",
      },
    },
    metadata: { reportId, product },
    success_url: `${site()}/r/${reportId}?platit=1`,
    cancel_url: `${site()}/r/${reportId}`,
  });
  await s.updateReport(reportId, { stripe_session_id: session.id });
  return json({ url: session.url });
}
