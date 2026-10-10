type PasswordResetEmail = {
  to: string;
  url: string;
};

export async function sendPasswordResetEmail({ to, url }: PasswordResetEmail) {
  console.log("========================================");
  console.log("[auth] Password reset requested");
  console.log(`  email: ${to}`);
  console.log(`  link:  ${url}`);
  console.log("========================================");
}
