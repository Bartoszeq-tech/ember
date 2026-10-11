import { Resend } from "resend";
import { env } from "../config/env.js";

export type EmailMessage = {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
};

export interface EmailTransport {
  send(message: EmailMessage): Promise<void>;
}

function createResendTransport(apiKey: string): EmailTransport {
  const resend = new Resend(apiKey);

  return {
    async send({ idempotencyKey, ...message }) {
      const { error } = await resend.emails.send(message, idempotencyKey ? { idempotencyKey } : undefined);
      if (error) {
        throw new Error(`Resend rejected email "${message.subject}": ${error.name}: ${error.message}`);
      }
    },
  };
}

const consoleTransport: EmailTransport = {
  async send({ to, subject, text }) {
    console.log("========================================");
    console.log(`[email] To: ${to}`);
    console.log(`[email] Subject: ${subject}`);
    console.log("----------------------------------------");
    console.log(text);
    console.log("========================================");
  },
};

export const transport: EmailTransport =
  env.EMAIL_TRANSPORT === "resend" ? createResendTransport(env.RESEND_API_KEY!) : consoleTransport;
