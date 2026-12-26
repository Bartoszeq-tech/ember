import { render, toPlainText } from "@react-email/components";
import { getAuditScope } from "../audit/index.js";
import { env } from "../config/env.js";
import { getTemplate, type TemplateName, type TemplateProps } from "./registry.js";
import { transport } from "./transport.js";

type SendEmailOptions<N extends TemplateName> = {
  to: string;
  template: N;
  props: TemplateProps<N>;
  idempotencyKey?: string;
};

export async function sendEmail<N extends TemplateName>({ to, template, props, idempotencyKey }: SendEmailOptions<N>) {
  const { subject, component } = getTemplate(template);
  const html = await render(component(props));

  await transport.send({
    from: env.EMAIL_FROM,
    to,
    subject: subject(props),
    html,
    text: toPlainText(html, { selectors: [{ selector: "h1", options: { uppercase: false } }] }),
    idempotencyKey,
  });
  getAuditScope()?.log?.info({ template }, "Email sent");
}
