"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { OAuthProvider } from "@ember/contracts";
import { authClient } from "@/lib/auth/client";

type AuthResult = { data: unknown; error: { message?: string } | null };

async function unwrap<R extends AuthResult>(request: Promise<R>): Promise<Extract<R, { error: null }>["data"]> {
  const { data, error } = await request;
  if (error) {
    throw new Error(error.message || "Something went wrong");
  }
  return data;
}

const securityKeys = {
  sessions: ["account", "sessions"] as const,
  accounts: ["account", "linked-accounts"] as const,
};

export type AccountSession = {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: Date;
  updatedAt: Date;
  isCurrent: boolean;
};

export function useSessions() {
  return useQuery({
    queryKey: securityKeys.sessions,
    queryFn: async (): Promise<AccountSession[]> => {
      const [sessions, current] = await Promise.all([
        unwrap(authClient.listSessions()),
        unwrap(authClient.getSession()),
      ]);

      return sessions
        .map((session) => ({
          id: session.id,
          token: session.token,
          userAgent: session.userAgent,
          ipAddress: session.ipAddress,
          createdAt: new Date(session.createdAt),
          updatedAt: new Date(session.updatedAt),
          isCurrent: session.id === current?.session.id,
        }))
        .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || b.updatedAt.getTime() - a.updatedAt.getTime());
    },
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => unwrap(authClient.revokeSession({ token })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: securityKeys.sessions }),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(authClient.revokeOtherSessions()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: securityKeys.sessions }),
  });
}

export type LinkedAccount = { providerId: string; accountId: string; createdAt: Date | string };

// Every way this user can sign in; the password is the "credential" provider
export function useLinkedAccounts() {
  return useQuery({
    queryKey: securityKeys.accounts,
    queryFn: async (): Promise<LinkedAccount[]> => unwrap(authClient.listAccounts()),
  });
}

export function useHasPassword() {
  const accounts = useLinkedAccounts();
  return { ...accounts, data: accounts.data?.some((account) => account.providerId === "credential") };
}

export function useConnectAccount() {
  return useMutation({
    mutationFn: ({ provider, path }: { provider: OAuthProvider; path: string }) =>
      unwrap(authClient.linkSocial({ provider, callbackURL: path, errorCallbackURL: path })),
  });
}

export function useDisconnectAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (account: { providerId: string; accountId: string }) => unwrap(authClient.unlinkAccount(account)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: securityKeys.accounts }),
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { currentPassword: string; newPassword: string }) =>
      unwrap(authClient.changePassword({ ...values, revokeOtherSessions: true })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["account"] }),
  });
}

export function useSendSetPasswordLink() {
  return useMutation({
    mutationFn: ({ email, redirectTo }: { email: string; redirectTo: string }) =>
      unwrap(authClient.requestPasswordReset({ email, redirectTo })),
  });
}

const twoFactorKeys = {
  status: ["account", "two-factor"] as const,
};

export function useTwoFactorEnabled() {
  return useQuery({
    queryKey: twoFactorKeys.status,
    queryFn: async () => !!(await unwrap(authClient.getSession()))?.user.twoFactorEnabled,
  });
}

export function useEnableTwoFactor() {
  return useMutation({
    mutationFn: (password?: string) => unwrap(authClient.twoFactor.enable({ password })),
  });
}

export function useConfirmTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => unwrap(authClient.twoFactor.verifyTotp({ code })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["account"] }),
  });
}

export function useDisableTwoFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (password?: string) => unwrap(authClient.twoFactor.disable({ password })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["account"] }),
  });
}

export function useRegenerateBackupCodes() {
  return useMutation({
    mutationFn: (password?: string) => unwrap(authClient.twoFactor.generateBackupCodes({ password })),
  });
}
