import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";
import { brand, colors, fonts, radius } from "../theme.js";

type EmailLayoutProps = {
  preview: string;
  eyebrow?: string;
  title: string;
  children: ReactNode;
};

export function EmailLayout({ preview, eyebrow, title, children }: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.header} data-skip-in-text="true">
            <table role="presentation" cellPadding={0} cellSpacing={0} border={0}>
              <tbody>
                <tr>
                  <td style={styles.mark}>{brand.name.charAt(0).toLowerCase()}</td>
                  <td style={styles.wordmark}>{brand.name}</td>
                </tr>
              </tbody>
            </table>
          </Section>
          <Section style={styles.stripe} />

          <Section style={styles.card}>
            {eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
            <Heading as="h1" style={styles.title}>
              {title}
            </Heading>
            {children}
          </Section>

          <Section style={styles.footer}>
            <Text style={styles.footerText}>
              © {new Date().getFullYear()} {brand.name}. This is an automated message, replies aren't monitored.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: fonts.sans,
    margin: 0,
    padding: "32px 12px",
  },
  container: {
    maxWidth: "560px",
    margin: "0 auto",
  },
  header: {
    backgroundColor: colors.header,
    borderRadius: `${radius} ${radius} 0 0`,
    padding: "20px 32px",
  },
  mark: {
    width: "32px",
    height: "32px",
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
    borderRadius: radius,
    fontFamily: fonts.heading,
    fontSize: "20px",
    fontWeight: 700,
    lineHeight: "30px",
    textAlign: "center" as const,
  },
  wordmark: {
    paddingLeft: "12px",
    color: colors.headerForeground,
    fontFamily: fonts.heading,
    fontSize: "20px",
    fontWeight: 700,
    letterSpacing: "-0.01em",
  },
  stripe: {
    backgroundColor: colors.primary,
    height: "3px",
    lineHeight: "3px",
    fontSize: "0",
  },
  card: {
    backgroundColor: colors.card,
    border: `1px solid ${colors.border}`,
    borderTop: "none",
    borderRadius: `0 0 ${radius} ${radius}`,
    padding: "32px",
  },
  eyebrow: {
    margin: "0 0 8px",
    color: colors.primary,
    fontFamily: fonts.heading,
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "0.12em",
    textTransform: "uppercase" as const,
  },
  title: {
    margin: "0 0 20px",
    color: colors.foreground,
    fontFamily: fonts.heading,
    fontSize: "24px",
    fontWeight: 700,
    lineHeight: "1.25",
    letterSpacing: "-0.01em",
  },
  footer: {
    padding: "20px 32px 0",
  },
  footerText: {
    margin: "0 0 8px",
    color: colors.mutedForeground,
    fontSize: "12px",
    lineHeight: "1.6",
    textAlign: "center" as const,
  },
};
