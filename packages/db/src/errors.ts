export function isDuplicateKeyError(error: unknown) {
  return (error as { code?: number } | null)?.code === 11000;
}
