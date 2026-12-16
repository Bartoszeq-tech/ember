import { siteConfig } from "@/config/site";

// Discord link preview rendered from Components V2, see
// https://docs.discord.com/developers/link-previews/component-embeds
// Payload must stay under 3000 bytes and contain a single Container (type 17)
export const discordEmbed = {
  component: {
    type: 17,
    accent_color: 0xf97316,
    components: [
      {
        type: 10,
        content: `## ${siteConfig.name}\nTask boards that keep your team's work moving`,
      },
      { type: 14, spacing: 1 },
      {
        type: 10,
        content: "Boards · Lists · Cards · Team members",
      },
      { type: 10, content: "-# Sign in required" },
    ],
  },
};

// Escape "<" so the payload can't close its <script> tag
export const discordEmbedJson = JSON.stringify(discordEmbed).replace(/</g, "\\u003c");
