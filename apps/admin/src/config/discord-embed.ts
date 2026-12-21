import { siteConfig } from "@/config/site";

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
    ],
  },
};

export const discordEmbedJson = JSON.stringify(discordEmbed).replace(/</g, "\\u003c");
