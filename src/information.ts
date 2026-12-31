// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// A seed is for the game's random stream only. Web Crypto owns all key generation and padding.
const utf8 = new TextEncoder();
const text = (bytes: BufferSource) => new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
const bytesOf = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const encode64 = (s: string): string => base64(utf8.encode(s));
export const decode64 = (s: string): string => text(bytesOf(s));

// Mulberry32, one stream per VM. Its current state is itself a seed for the next draw.
export class GameRandom {
  state: number | null = null;
  private readonly source: () => number;
  constructor(source: () => number) { this.source = source; }
  next = (): number => {
    if (this.state === null) return this.source();
    let x = this.state = (this.state + 0x6d2b79f5) >>> 0;
    x = Math.imul(x ^ x >>> 15, x | 1);
    x ^= x + Math.imul(x ^ x >>> 7, x | 61);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}

export const hashes = ["SHA-256", "SHA-384", "SHA-512"];
export const purposes = ["RSA-PSS", "RSA-OAEP"];
const pss = { name: "RSA-PSS", saltLength: 32 }, oaep = { name: "RSA-OAEP" };
const hash = "SHA-256";
export type Answer = { value: string | boolean; key?: CryptoKey };
export type Failure = "unavailable" | "private" | "length" | "invalid";
/** What Web Crypto does: a statement each, that waits for it. */
export const ciphers = ["crypto_hash", "crypto_key", "crypto_sign", "crypto_verify", "crypto_encrypt", "crypto_decrypt"];

// The public part is portable SPKI in Base64. A VM can also use it to find its own non-exportable private half.
export async function compute(keys: ReadonlyMap<string, CryptoKey>, type: string, fn: string, input: string, key: string, signature: string): Promise<Answer | Failure> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return "unavailable";
  const data = utf8.encode(input);
  try {
    switch (type) {
      case "crypto_hash": {
        if (!hashes.includes(fn)) return "invalid";
        const digest = new Uint8Array(await subtle.digest(fn, data));
        return { value: Array.from(digest, b => b.toString(16).padStart(2, "0")).join("") };
      }
      case "crypto_key": {
        if (!purposes.includes(fn)) return "invalid";
        const pair = await subtle.generateKey({ name: fn, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash },
          false, fn === pss.name ? ["sign", "verify"] : ["encrypt", "decrypt"]) as CryptoKeyPair;
        return { value: base64(new Uint8Array(await subtle.exportKey("spki", pair.publicKey))), key: pair.privateKey };
      }
      case "crypto_verify": {
        const pub = await subtle.importKey("spki", bytesOf(key), { name: pss.name, hash }, false, ["verify"]);
        return { value: await subtle.verify(pss, pub, bytesOf(signature), data) };
      }
      case "crypto_encrypt": {
        const pub = await subtle.importKey("spki", bytesOf(key), { name: oaep.name, hash }, false, ["encrypt"]);
        if (data.length > (pub.algorithm as RsaKeyAlgorithm).modulusLength / 8 - 66) return "length";
        return { value: base64(new Uint8Array(await subtle.encrypt(oaep, pub, data))) };
      }
      case "crypto_sign": case "crypto_decrypt": {
        const priv = keys.get(key);
        if (!priv || priv.algorithm.name !== (type === "crypto_sign" ? pss.name : oaep.name)) return "private";
        return { value: type === "crypto_sign" ? base64(new Uint8Array(await subtle.sign(pss, priv, data))) : text(await subtle.decrypt(oaep, priv, bytesOf(input))) };
      }
      default: return "invalid";
    }
  } catch { return "invalid"; }
}
