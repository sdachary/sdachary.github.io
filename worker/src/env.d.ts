// Minimal Workers KV binding (the root tsconfig does not pull in
// @cloudflare/workers-types, which would conflict with DOM lib).
interface KVNamespace {
  get(key: string, type?: 'text'): Promise<string | null>;
  get(key: string, type: 'json'): Promise<unknown>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}
