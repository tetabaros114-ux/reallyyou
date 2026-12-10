import { cookies } from "next/headers";
import type { ChatRow } from "./store";
import { tokenMatches } from "./crypto";

export const cookieName = (chatId: string) => `ry_${chatId}`;

/** Tokenul vine din cookie (browserul care a încărcat chatul) sau din header-ul `x-ry-key` (linkul din email). */
export async function canAccess(req: Request, chat: ChatRow): Promise<boolean> {
  const jar = await cookies();
  const candidates = [jar.get(cookieName(chat.id))?.value, req.headers.get("x-ry-key")];
  return candidates.some((t) => chat.token_hashes.some((h) => tokenMatches(t, h)));
}

export async function rememberAccess(chatId: string, token: string) {
  const jar = await cookies();
  jar.set(cookieName(chatId), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });
export const fail = (message: string, status = 400) => Response.json({ error: message }, { status });
