import { EmailLayout } from "../components/email-layout.js";
import { Callout, MutedText, Paragraph, PrimaryButton } from "../components/primitives.js";

export type InvitationEmailProps = {
  inviterName: string;
  url: string;
  expiresInDays: number;
};

export const invitationSubject = ({ inviterName }: InvitationEmailProps) => `${inviterName} invited you to AnyMatch`;

export default function InvitationEmail({ inviterName, url, expiresInDays }: InvitationEmailProps) {
  return (
    <EmailLayout
      preview={`${inviterName} invited you to help run tournaments on AnyMatch.`}
      eyebrow="Invitation"
      title="You're invited"
    >
      <Paragraph>Hi,</Paragraph>
      <Paragraph>
        {inviterName} invited you to the AnyMatch admin panel. Click the button below to choose your username and
        password and finish setting up your account.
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
