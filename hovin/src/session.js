import * as SQLite from "expo-sqlite";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { queue, schema } from "./field.mjs";

export function client(getToken) {
  const origin = process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN;
  if (
    !origin ||
    !/^https:\/\//.test(origin) ||
    /(^|\.)hotelsvendors\.com$/i.test(new URL(origin).hostname)
  )
    throw Error("Configure an isolated HTTPS test server.");
  return async (path, method = "GET", body, key) => {
    const token = await getToken();
    if (!token) throw Object.assign(Error("session"), { status: 401 });
    const res = await fetch(new URL("/api/v2" + path, origin), {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        ...(key ? { "X-Idempotency-Key": key } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok)
      throw Object.assign(Error(typeof json?.error === "string" ? json.error : "request"), {
        status: res.status,
      });
    if (!json) throw Error("response");
    return json;
  };
}
export async function openField(identity, api) {
  const name = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    JSON.stringify(identity),
  );
  let key = await SecureStore.getItemAsync(name);
  if (!key) {
    key = Array.from(await Crypto.getRandomBytesAsync(32), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    await SecureStore.setItemAsync(name, key);
  }
  const db = await SQLite.openDatabaseAsync(name + ".db");
  await db.execAsync("PRAGMA key = \"x'" + key + "'\";");
  if (!(await db.getFirstAsync("PRAGMA cipher_version")))
    throw Error("Encrypted native build required.");
  await db.execAsync(schema);
  return {
    queue: queue(db, api),
    async save(k, v) {
      await db.runAsync("INSERT OR REPLACE INTO snapshots VALUES (?,?)", k, JSON.stringify(v));
    },
    async read(k) {
      const row = await db.getFirstAsync("SELECT value FROM snapshots WHERE name=?", k);
      return row ? JSON.parse(row.value) : null;
    },
  };
}
