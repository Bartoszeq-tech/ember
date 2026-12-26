import { Link } from "@react-email/components";
import { EmailLayout } from "../components/email-layout.js";
import { Callout, MutedText, Paragraph, PrimaryButton } from "../components/primitives.js";
import { colors } from "../theme.js";

export type CardReminderEmailProps = {
  name: string;
  title: string;
  board: string;
  list: string;
  // Like "Mar 3, 5:00 PM"; null when the card has no due date
  due: string | null;
  // Sent because the card is assigned to them, rather than set by hand
  automatic: boolean;
  url: string;
  settingsUrl: string;
};

export const cardReminderSubject = ({ title, due }: CardReminderEmailProps) => (due ? `Reminder: ${title} (due ${due})` : `Reminder: ${title}`);

export default function CardReminderEmail({ name, title, board, list, due, automatic, url, settingsUrl }: CardReminderEmailProps) {
  return (
    <EmailLayout preview={due ? `Due ${due} · ${board}` : `On ${board}`} eyebrow="Reminder" title={title}>
      <Paragraph>Hi {name},</Paragraph>
      <Paragraph>{automatic ? "A card assigned to you has its due date coming up." : "Here's the reminder you set on this card."}</Paragraph>
      <Callout>
        {due && (
          <>
            <strong>Due {due}</strong>
            <br />
          </>
        )}
        {list ? `${board} · ${list}` : board}
      </Callout>
      <PrimaryButton href={url}>Open card</PrimaryButton>
      <MutedText>
        {automatic ? "You get this because you're assigned to the card. " : "Only you get this reminder. "}
        <Link href={settingsUrl} style={{ color: colors.primary }}>
          Reminder settings
        </Link>
      </MutedText>
    </EmailLayout>
  );
}

CardReminderEmail.PreviewProps = {
  name: "Alex",
  title: "Prepare the launch page",
  board: "Product launch",
  list: "In progress",
  due: "Mar 3, 5:00 PM",
  automatic: true,
  url: "http://localhost:3000/boards/abc?card=123",
  settingsUrl: "http://localhost:3000/account",
} satisfies CardReminderEmailProps;
