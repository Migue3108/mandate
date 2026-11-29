import { Keypair } from "@solana/web3.js";

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP = new Map<string, number>();
for (let i = 0; i < BASE58_ALPHABET.length; i++) {
  BASE58_MAP.set(BASE58_ALPHABET[i], i);
}

/**
 * Decodes a Base58 string into a Uint8Array without external dependencies.
 */
export function decodeBase58(input: string): Uint8Array {
  const str = input.trim();
  if (str.length === 0) {
    throw new Error("Cadena base58 vacía");
  }

  let zeros = 0;
  while (zeros < str.length && str[zeros] === "1") {
    zeros++;
  }

  const size = Math.floor(((str.length - zeros) * 733) / 1000) + 1;
  const b256 = new Uint8Array(size);
  let length = 0;

  for (let i = zeros; i < str.length; i++) {
    const carryInit = BASE58_MAP.get(str[i]);
    if (carryInit === undefined) {
      throw new Error("Carácter base58 inválido");
    }

    let carry = carryInit;
    let j = 0;
    for (
      let it = size - 1;
      (carry !== 0 || j < length) && it >= 0;
      it--, j++
    ) {
      carry += 58 * b256[it];
      b256[it] = carry % 256;
      carry = Math.floor(carry / 256);
    }
    length = j;
  }

  let it = size - length;
  while (it < size && b256[it] === 0) {
    it++;
  }

  const out = new Uint8Array(zeros + (size - it));
  out.fill(0, 0, zeros);
  let idx = zeros;
  while (it < size) {
    out[idx++] = b256[it++];
  }
  return out;
}

/**
 * Parses a Solana 64-byte secret key from either a JSON byte-array string (`"[12,34,...]"`)
 * or a Base58-encoded secret key string. Never leaks the secret value in error messages.
 */
export function parseRelayerSecretKey(raw: string): Keypair {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("RELAYER_SECRET_KEY vacío");
  }

  let secretBytes: Uint8Array;
  if (trimmed.startsWith("[")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("RELAYER_SECRET_KEY JSON inválido");
    }
    if (
      !Array.isArray(parsed) ||
      parsed.length !== 64 ||
      !parsed.every(
        (n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 255,
      )
    ) {
      throw new Error("RELAYER_SECRET_KEY debe ser un arreglo JSON de 64 bytes (0..255)");
    }
    secretBytes = Uint8Array.from(parsed);
  } else {
    try {
      secretBytes = decodeBase58(trimmed);
    } catch {
      throw new Error("RELAYER_SECRET_KEY no es JSON ni base58 válido");
    }
    if (secretBytes.length !== 64) {
      throw new Error("RELAYER_SECRET_KEY base58 debe decodificar a 64 bytes");
    }
  }

  try {
    return Keypair.fromSecretKey(secretBytes);
  } catch {
    throw new Error("RELAYER_SECRET_KEY no corresponde a un keypair Ed25519 válido");
  }
}
