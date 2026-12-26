/** Project pages resolve both IDs and slugs, so both share one namespace. */
export function hasProjectUrlCollision(items: unknown): boolean {
  if (!Array.isArray(items)) return false;
  const owners = new Map<string, number>();
  for (const [index, item] of items.entries()) {
    if (!item || typeof item !== "object") continue;
    for (const key of [item.id, item.slug]) {
      if (typeof key !== "string" || !key) continue;
      const previous = owners.get(key);
      if (previous !== undefined && previous !== index) return true;
      owners.set(key, index);
    }
  }
  return false;
}
