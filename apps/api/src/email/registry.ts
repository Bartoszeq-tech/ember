import type { ReactElement } from "react";
import PasswordResetEmail, { passwordResetSubject } from "./templates/password-reset.js";

type EmailTemplate<P> = {
  subject: (props: P) => string;
  component: (props: P) => ReactElement;
};

function defineTemplate<P>(template: EmailTemplate<P>) {
  return template;
}

export const templates = {
  "password-reset": defineTemplate({ subject: passwordResetSubject, component: PasswordResetEmail }),
};

export type TemplateName = keyof typeof templates;
export type TemplateProps<N extends TemplateName> = (typeof templates)[N] extends EmailTemplate<infer P> ? P : never;

export function getTemplate<N extends TemplateName>(name: N) {
  return templates[name] as EmailTemplate<TemplateProps<N>>;
}
