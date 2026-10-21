import { EmailLayout } from "../components/email-layout.js";
import { Callout, MutedText, Paragraph, PrimaryButton } from "../components/primitives.js";

export type PasswordResetEmailProps = {
  name: string;
  url: string;
};

export const passwordResetSubject = () => "Reset your AnyMatch password";

export default function PasswordResetEmail({ name, url }: PasswordResetEmailProps) {
  return (
    <EmailLayout
      preview="Use this link to choose a new password. It expires in 1 hour."
      eyebrow="Account security"
      title="Reset your password"
    >
      <Paragraph>Hi {name},</Paragraph>
      <Paragraph>
        We received a request to reset the password for your account. Click the button below to choose a new one.
      </Paragraph>
      <PrimaryButton href={url}>Reset password</PrimaryButton>
      <Callout>This link expires in 1 hour and can only be used once. Resetting signs you out of all devices.</Callout>
      <MutedText>If you didn't request this, you can safely ignore this email. Your password won't change.</MutedText>
    </EmailLayout>
  );
}

PasswordResetEmail.PreviewProps = {
  name: "Alex",
  url: "http://localhost:3000/api/auth/reset-password/abc123?callbackURL=%2Fauth%2Freset-password",
} satisfies PasswordResetEmailProps;
