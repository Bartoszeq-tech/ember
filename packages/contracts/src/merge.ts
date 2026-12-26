/**
 * Three-way merge, for saving something other people may have changed in the meantime. `base` is what the
 * editor started from, `mine` what they want to save and `theirs` what is stored now: only what changed between
 * `base` and `mine` is applied on top of `theirs`.
 *
 * - Objects merge key by key.
 * - Lists merge item by item. Items are matched by their `id` (or `cardId`), or by value for plain ids. An item
 *   one side removed and the other side changed is kept, so nobody's work disappears.
 * - When both sides changed the same single value, `mine` wins: it is the latest deliberate choice.
 *
 * Null and undefined both mean "nothing there".
 */
export function mergeChanges(base: unknown, mine: unknown, theirs: unknown): unknown {
  if (sameValue(mine, base)) return theirs;
  if (sameValue(theirs, base) || sameValue(mine, theirs)) return mine;

  // One side being empty merges as an empty list or object, so clearing a list only clears what was seen
  const sample = mine ?? theirs;
  if (isKeyedList(sample) && [base, mine, theirs].every((value) => value == null || isKeyedList(value))) {
    return mergeLists((base ?? []) as unknown[], (mine ?? []) as unknown[], (theirs ?? []) as unknown[]);
  }
  if (isObject(sample) && [base, mine, theirs].every((value) => value == null || isObject(value))) {
    return mergeObjects((base ?? {}) as Fields, (mine ?? {}) as Fields, (theirs ?? {}) as Fields);
  }
  return mine;
}

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value);

// Deep equality for JSON data; a missing key equals an undefined one, and null equals undefined
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b || (a == null && b == null)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => sameValue(item, b[index]));
  }
  if (isObject(a) && isObject(b)) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => sameValue(a[key], b[key]));
  }
  return false;
}

function itemKey(item: unknown): string | null {
  if (typeof item === "string") return item;
  if (isObject(item)) {
    const key = item.id ?? item.cardId;
    if (typeof key === "string") return key;
  }
  return null;
}

// Lists whose items can be told apart. Anything else is replaced as a whole
function isKeyedList(value: unknown): value is unknown[] {
  if (!Array.isArray(value)) return false;
  const keys = value.map(itemKey);
  return !keys.includes(null) && new Set(keys).size === keys.length;
}

function mergeObjects(base: Fields, mine: Fields, theirs: Fields): Fields {
  const result: Fields = {};
  for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const merged = mergeChanges(base[key], mine[key], theirs[key]);
    if (merged != null) result[key] = merged;
  }
  return result;
}

function mergeLists(base: unknown[], mine: unknown[], theirs: unknown[]): unknown[] {
  const byKey = (items: unknown[]) => new Map(items.map((item) => [itemKey(item)!, item]));
  const [inBase, inMine, inTheirs] = [byKey(base), byKey(mine), byKey(theirs)];

  const kept = new Map<string, unknown>();
  for (const key of new Set([...inTheirs.keys(), ...inMine.keys()])) {
    const [was, my, their] = [inBase.get(key), inMine.get(key), inTheirs.get(key)];
    if (my !== undefined && their !== undefined) {
      kept.set(key, mergeChanges(was, my, their));
    } else {
      // On one side only: either added there, or removed on the other side
      const present = my ?? their;
      if (was === undefined || !sameValue(present, was)) kept.set(key, present);
    }
  }

  // Follow my order if I moved things, otherwise theirs; the other side's additions slot in after their neighbour
  const order = (keys: Iterable<string>, other: Map<string, unknown>) => [...keys].filter((key) => inBase.has(key) && other.has(key));
  const iReordered = !sameValue(order(inMine.keys(), inBase), order(inBase.keys(), inMine));
  const [primary, secondary] = iReordered ? [inMine, inTheirs] : [inTheirs, inMine];
  const keys = [...primary.keys()].filter((key) => kept.has(key));
  let previous: string | null = null;
  for (const key of secondary.keys()) {
    if (!kept.has(key)) continue;
    if (!primary.has(key)) {
      let at = previous === null ? 0 : keys.indexOf(previous) + 1;
      // Two people adding in the same place: the one saved first stays first
      while (previous !== null && at < keys.length && !inBase.has(keys[at]!)) at++;
      keys.splice(at, 0, key);
    }
    previous = key;
  }
  return keys.map((key) => kept.get(key));
}
