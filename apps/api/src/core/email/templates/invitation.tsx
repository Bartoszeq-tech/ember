import { EmailLayout } from "../components/email-layout.js";
import { Callout, MutedText, Paragraph, PrimaryButton } from "../components/primitives.js";

export type InvitationEmailProps = {
  inviterName: string;
  url: string;
  expiresInDays: number;
};

export const invitationSubject = ({ inviterName }: InvitationEmailProps) => `${inviterName} invited you to Ember`;

export default function InvitationEmail({ inviterName, url, expiresInDays }: InvitationEmailProps) {
  return (
    <EmailLayout
      preview={`${inviterName} invited you to collaborate on Ember.`}
      eyebrow="Invitation"
      title="You're invited"
    >
      <Paragraph>Hi,</Paragraph>
      <Paragraph>
        {inviterName} invited you to join them on Ember. Click the button below to set your password and
        finish setting up your account.
      </Paragraph>
      <PrimaryButton href={url}>Accept invitation</PrimaryButton>
      <Callout>
        This link expires in {expiresInDays} days and can only be used once.
      </Callout>
      <MutedText>If you weren&apos;t expecting this, you can safely ignore this email.</MutedText>
    </EmailLayout>
  );
}

InvitationEmail.PreviewProps = {
  inviterName: "Alex",
  url: "http://localhost:3000/auth/invite?token=abc123",
  expiresInDays: 7,
} satisfies InvitationEmailProps;
