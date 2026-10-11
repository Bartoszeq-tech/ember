import { FingerprintIcon, PlusIcon, SmartphoneIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

// Placeholder until the better-auth twoFactor plugin is enabled
function TwoFactorCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-factor authentication</CardTitle>
        <CardDescription>Require a code from an authenticator app when you sign in.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 rounded-lg border p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted [&_svg]:size-4.5">
            <SmartphoneIcon />
          </span>
          <div className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-sm font-medium">Authenticator app</span>
            <span className="text-xs text-muted-foreground">Google Authenticator, 1Password, Authy and similar</span>
          </div>
          <Badge variant="outline" className="hidden text-muted-foreground sm:inline-flex">
            Off
          </Badge>
          <Button size="sm" disabled>
            Enable
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Placeholder until the better-auth passkey plugin is enabled
function PasskeysCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Passkeys</CardTitle>
        <CardDescription>Sign in with your fingerprint, face or device PIN instead of a password.</CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" disabled>
            <PlusIcon />
            Add passkey
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FingerprintIcon />
            </EmptyMedia>
            <EmptyTitle>No passkeys yet</EmptyTitle>
            <EmptyDescription>Passkey registration is coming soon.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  );
}

export function AuthenticationOverview() {
  return (
    <div className="grid gap-6">
      <TwoFactorCard />
      <PasskeysCard />
    </div>
  );
}
