import { EmailLayout } from "../components/email-layout.js";
import { Callout, MutedText, Paragraph, PrimaryButton } from "../components/primitives.js";

export type CommentMentionEmailProps = {
  name: string;
  author: string;
  title: string;
  board: string;
  excerpt: string;
  url: string;
};

export const commentMentionSubject = ({ author, title }: CommentMentionEmailProps) => `${author} mentioned you on ${title}`;

export default function CommentMentionEmail({ name, author, title, board, excerpt, url }: CommentMentionEmailProps) {
  return (
    <EmailLayout preview={excerpt} eyebrow="Mention" title={title}>
      <Paragraph>Hi {name},</Paragraph>
      <Paragraph>
        {author} mentioned you in a comment on {board}:
      </Paragraph>
      <Callout>{excerpt}</Callout>
      <PrimaryButton href={url}>Open card</PrimaryButton>
      <MutedText>You get this because someone wrote your username in a comment.</MutedText>
    </EmailLayout>
  );
}

CommentMentionEmail.PreviewProps = {
  name: "Alex",
  author: "Marta",
  title: "Prepare the launch page",
  board: "Product launch",
  excerpt: "@alex could you check the pricing section before we publish?",
  url: "http://localhost:3000/boards/abc?card=123",
} satisfies CommentMentionEmailProps;
