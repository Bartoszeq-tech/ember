import { PasswordCard } from "./password-card";
import { SessionsCard } from "./sessions-card";

export function SecurityOverview({ email }: { email: string }) {
  return (
    <div className="grid gap-6">
      <PasswordCard email={email} />
      <SessionsCard />
    </div>
  );
}
