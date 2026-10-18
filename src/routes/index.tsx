import { createFileRoute } from "@tanstack/react-router";
import { Hub } from "@/components/Hub";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "90s Era — Offline Multigame Hub" },
      { name: "description", content: "Ludo, Chess, Snake, Carrom, Solitaire, Hearts and Spades in one retro offline game hub." },
      { property: "og:title", content: "90s Era — Offline Multigame Hub" },
      { property: "og:description", content: "Seven classic games with retro themes, sound and auto-save." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Hub,
});
