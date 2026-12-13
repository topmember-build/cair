import { DomainError } from "./store";

/**
 * A request body must be a plain JSON object.
 *
 * `null`, an array and a bare string all parse as valid JSON, so the parser
 * accepts them happily. Reading a field off `null` then throws, and a throw
 * that is not a DomainError becomes a 500: a malformed request should never
 * look like our server falling over. Testing this here rather than in the
 * route keeps it testable without importing `next/server`.
 */
export function asJsonObject<T>(value: unknown): T {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new DomainError("invalid_amount", "Expected a JSON object");
  }
  return value as T;
}
