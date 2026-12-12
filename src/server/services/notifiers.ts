import "server-only";
import { env } from "@/lib/env";
import { fetchJson } from "../http";

/**
 * Notification delivery channels. "web" is the Notification row itself (shown in the bell
 * and pushed over SSE). Additional channels implement Notifier and are selected per rule.
 */
export interface OutboundNotification {
  title: string;
  body: string;
  url?: string;
}
export interface UserChannels {
  telegramChatId?: string;
  email?: string;
}
export interface Notifier {
  id: "web" | "telegram" | "email";
  available(u: UserChannels): boolean;
  send(n: OutboundNotification, u: UserChannels): Promise<void>;
}

const telegram: Notifier = {
  id: "telegram",
  available: (u) => !!env().TELEGRAM_BOT_TOKEN && !!u.telegramChatId,
  async send(n, u) {
    await fetchJson(`https://api.telegram.org/bot${env().TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: u.telegramChatId, text: `${n.title}\n${n.body}${n.url ? `\n${n.url}` : ""}`, disable_web_page_preview: true }),
      retries: 1,
    });
  },
};

/** Email is designed in but intentionally not enabled yet (needs an SMTP/transactional provider). */
const email: Notifier = {
  id: "email",
  available: (u) => !!env().SMTP_URL && !!u.email,
  async send() {
    throw new Error("Email delivery not implemented yet: add a transport (e.g. nodemailer) in notifiers.ts");
  },
};

export const NOTIFIERS: Record<string, Notifier> = { telegram, email };

export async function deliver(channels: string[], n: OutboundNotification, u: UserChannels): Promise<Record<string, string>> {
  const out: Record<string, string> = { web: "ok" };
  for (const c of channels) {
    if (c === "web") continue;
    const notifier = NOTIFIERS[c];
    if (!notifier) out[c] = "unknown channel";
    else if (!notifier.available(u)) out[c] = "not_configured";
    else {
      try {
        await notifier.send(n, u);
        out[c] = "ok";
      } catch (e) {
        out[c] = `error: ${(e as Error).message.slice(0, 200)}`;
      }
    }
  }
  return out;
}
