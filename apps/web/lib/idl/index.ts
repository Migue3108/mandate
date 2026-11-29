import type { Idl } from "@coral-xyz/anchor";
import mandateIdlJson from "./mandate.json";

export const MANDATE_IDL: Idl = mandateIdlJson as unknown as Idl;
