/**
 * Where the sign-in is kept: the phone's secure store, or localStorage in a browser.
 *
 * The secure store takes about 2 KB per value and a sign-in can be longer, so it is cut into
 * pieces. The main entry says how many pieces there are and what they add up to; if writing was
 * interrupted that doesn't match, and the person signs in again.
 */
import { hash } from "@clearing/core";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const SESSION_KEY = "clearing.session";
const PIECE = 1800;
const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

const pieceKey = (key: string, i: number) => `${key}.${i}`;
const readHead = async (key: string) => {
  const [count = 0, sum = 0] = ((await SecureStore.getItemAsync(key)) ?? "").split(":").map(Number);
  return { count: count || 0, sum };
};
/** One byte per character, so the length is the size. The value is always JSON. */
const ascii = (json: string) =>
  json.replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

const phone = {
  async getItem(key: string): Promise<string | null> {
    const { count, sum } = await readHead(key);
    if (!count) return null;
    const pieces = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(pieceKey(key, i))),
    );
    const value = pieces.join("");
    return hash(value) === sum ? value : null;
  },
  async setItem(key: string, json: string): Promise<void> {
    const before = await readHead(key);
    const value = ascii(json);
    const count = Math.ceil(value.length / PIECE);
    for (let i = 0; i < count; i++) {
      const piece = value.slice(i * PIECE, (i + 1) * PIECE);
      await SecureStore.setItemAsync(pieceKey(key, i), piece, OPTIONS);
    }
    await SecureStore.setItemAsync(key, `${count}:${hash(value)}`, OPTIONS);
    for (let i = count; i < before.count; i++) await SecureStore.deleteItemAsync(pieceKey(key, i));
  },
  async removeItem(key: string): Promise<void> {
    const { count } = await readHead(key);
    await SecureStore.deleteItemAsync(key);
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(pieceKey(key, i));
  },
};

/** A browser that blocks storage, or has no room left, keeps the sign-in until the page closes. */
const memory = new Map<string, string>();
const browser = {
  async getItem(key: string): Promise<string | null> {
    try {
      return memory.get(key) ?? globalThis.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    memory.delete(key);
    try {
      globalThis.localStorage.setItem(key, value);
    } catch {
      // What is stored is older, and stops working once it has been renewed.
      await browser.removeItem(key);
      memory.set(key, value);
    }
  },
  async removeItem(key: string): Promise<void> {
    memory.delete(key);
    try {
      globalThis.localStorage.removeItem(key);
    } catch {
      // Nothing was kept.
    }
  },
};

export const sessionStorage = Platform.OS === "web" ? browser : phone;
export const clearSession = () => sessionStorage.removeItem(SESSION_KEY);
