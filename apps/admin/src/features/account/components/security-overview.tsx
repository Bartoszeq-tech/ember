import { ConnectedAccountsCard } from "./connected-accounts-card";
import { PasswordCard } from "./password-card";
import { TwoFactorCard } from "./two-factor-card";

export function SecurityOverview({ email, oauthError }: { email: string; oauthError?: string }) {
  return (
    <div className="grid gap-6">
      <PasswordCard email={email} />
      <ConnectedAccountsCard oauthError={oauthError} />
      <TwoFactorCard />
    </div>
  );
}
