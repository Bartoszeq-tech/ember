import { PasswordCard } from "./password-card";
import { SessionsCard } from "./sessions-card";
import { TwoFactorCard } from "./two-factor-card";

export function SecurityOverview({ email }: { email: string }) {
  return (
    <div className="grid gap-6">
      <PasswordCard email={email} />
      <TwoFactorCard />
      <SessionsCard />
    </div>
  );
}
