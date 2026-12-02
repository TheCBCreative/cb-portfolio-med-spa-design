/* Helpers for reading content collections. */

/* Asserts that a single-entry collection lookup actually found something. */
export function requireEntry<T>(entry: T | undefined, collection: string, id: string): T {
  if (entry) return entry;

  throw new Error(
    `Content collection "${collection}" has no entry "${id}".\n` +
      `  · If the file is missing, add it and check the loader's glob pattern in src/content.config.ts.\n` +
      `  · If the file exists, the content store is stale — run \`npm run dev:fresh\`.`,
  );
}
