import { schemas, type Row, type Table } from "./types";
import { newId } from "./logic";

/** Ligne vide conforme au schéma, pour les formulaires de création. */
export const blank = <T extends Table>(table: T, over: Partial<Row<T>> = {}): Row<T> => {
  const shape = (schemas[table] as unknown as { shape?: Record<string, { safeParse(v: unknown): { success: boolean; data?: unknown } }> }).shape ?? {};
  const out: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(shape)) { const r = s.safeParse(undefined); out[k] = r.success ? r.data : ""; }
  return { ...out, id: newId(), ...over } as Row<T>;
};
