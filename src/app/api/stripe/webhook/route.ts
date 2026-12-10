import Stripe from "stripe";
import { markPaid } from "@/lib/server/service";
import type { Product } from "@/lib/server/store";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!process.env.STRIPE_SECRET_KEY || !secret) return new Response("not configured", { status: 503 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), sig, secret);
  } catch {
    return new Response("bad signature", { status: 400 });
  }
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === "paid" && session.metadata?.reportId) {
      await markPaid(session.metadata.reportId, {
        product: (session.metadata.product ?? "report") as Product,
        email: session.customer_details?.email ?? null,
        sessionId: session.id,
      });
    }
  }
  return new Response("ok");
}
