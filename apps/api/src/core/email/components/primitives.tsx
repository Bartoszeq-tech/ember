import { Button, Link, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";
import { colors, fonts, radius } from "../theme.js";

export function Paragraph({ children }: { children: ReactNode }) {
  return <Text style={styles.paragraph}>{children}</Text>;
}

export function MutedText({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function PrimaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={styles.buttonSection}>
      <Button href={href} style={styles.button}>
        {children}
      </Button>
    </Section>
  );
}

export function Callout({ children }: { children: ReactNode }) {
  return (
    <Section style={styles.callout}>
      <Text style={styles.calloutText}>{children}</Text>
    </Section>
  );
}

const styles = {
  paragraph: {
    margin: "0 0 16px",
    color: colors.foreground,
    fontSize: "15px",
    lineHeight: "1.6",
  },
  muted: {
    margin: "0 0 16px",
    color: colors.mutedForeground,
    fontSize: "13px",
    lineHeight: "1.6",
  },
  buttonSection: {
    margin: "8px 0 24px",
  },
  button: {
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
    borderRadius: radius,
    padding: "13px 24px",
    fontFamily: fonts.heading,
    fontSize: "14px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    textDecoration: "none",
  },
  fallback: {
    backgroundColor: colors.muted,
    borderRadius: radius,
    padding: "12px 16px",
    margin: "0 0 16px",
  },
  fallbackLabel: {
    margin: "0 0 4px",
    color: colors.mutedForeground,
    fontSize: "12px",
    lineHeight: "1.5",
  },
  fallbackLink: {
    color: colors.primary,
    fontSize: "12px",
    lineHeight: "1.5",
    wordBreak: "break-all" as const,
  },
  callout: {
    borderLeft: `3px solid ${colors.primary}`,
    backgroundColor: colors.muted,
    padding: "10px 16px",
    margin: "0 0 16px",
  },
  calloutText: {
    margin: 0,
    color: colors.foreground,
    fontSize: "13px",
    lineHeight: "1.6",
  },
};
