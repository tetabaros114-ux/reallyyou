import type { Product } from "./store";

/** Prețuri în bani (RON × 100), cu TVA inclus. */
export const PRODUCTS: Record<Product, { amount: number; name: string; description: string; credits: number }> = {
  report: { amount: 3999, name: "Raportul complet", description: "Tot raportul Telefonului și 3 întrebări sugerate", credits: 0 },
  followup: { amount: 2999, name: "Raport următor", description: "Un raport nou pe întrebarea ta", credits: 0 },
  bundle: { amount: 8999, name: "Pachet investigație", description: "Raportul complet + 3 rapoarte următoare", credits: 3 },
  group: { amount: 4499, name: "Raport de grup", description: "Rolurile, perechile și cronologia grupului", credits: 0 },
};

export const formatLei = (bani: number) => `${(bani / 100).toFixed(2).replace(".", ",")} lei`;
