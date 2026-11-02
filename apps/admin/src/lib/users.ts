type Handled = { username?: string | null; displayUsername?: string | null };

export function userHandle(user: Handled) {
  return user.displayUsername || user.username || null;
}
