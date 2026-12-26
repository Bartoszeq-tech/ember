import type { ReactElement } from "react";
import CardReminderEmail, { cardReminderSubject } from "./templates/card-reminder.js";
import CommentMentionEmail, { commentMentionSubject } from "./templates/comment-mention.js";
import InvitationEmail, { invitationSubject } from "./templates/invitation.js";
import PasswordResetEmail, { passwordResetSubject } from "./templates/password-reset.js";

type EmailTemplate<P> = {
  subject: (props: P) => string;
  component: (props: P) => ReactElement;
};

function defineTemplate<P>(template: EmailTemplate<P>) {
  return template;
}

export const templates = {
  "card-reminder": defineTemplate({ subject: cardReminderSubject, component: CardReminderEmail }),
  "comment-mention": defineTemplate({ subject: commentMentionSubject, component: CommentMentionEmail }),
  invitation: defineTemplate({ subject: invitationSubject, component: InvitationEmail }),
  "password-reset": defineTemplate({ subject: passwordResetSubject, component: PasswordResetEmail }),
};

export type TemplateName = keyof typeof templates;
export type TemplateProps<N extends TemplateName> = (typeof templates)[N] extends EmailTemplate<infer P> ? P : never;

export function getTemplate<N extends TemplateName>(name: N) {
  return templates[name] as EmailTemplate<TemplateProps<N>>;
}
