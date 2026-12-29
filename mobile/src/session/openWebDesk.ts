import { Linking } from "react-native";
import type { createHovinClient } from "../api/hovin";

type HovinClient = ReturnType<typeof createHovinClient>;

/**
 * Open a web desk path as the signed-in HOVIN account.
 *
 * The browser has no session of its own, so a bare `Linking.openURL` used to
 * land on the web sign-in page and, for an unresolved session, the
 * /auth/complete dead end. The server mints a short-lived Clerk ticket for
 * this actor instead, so the browser opens the desk already signed in.
 */
export async function openSignedWebDesk(client: HovinClient, path: string) {
  const target = path.startsWith("/") ? path : `/${path}`;
  const { url } = await client.webDeskLink(target);
  await Linking.openURL(url);
}
