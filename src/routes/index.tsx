import { createFileRoute } from "@tanstack/react-router";
import { BriefingApp } from "@/briefing/BriefingApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vibez Briefing — Briefing Inteligente para experiências e campanhas" },
      { name: "description", content: "Formulário gamificado em 6 etapas para briefar ativações, eventos, feiras e campanhas." },
      { property: "og:title", content: "Vibez Briefing" },
      { property: "og:description", content: "Grandes ideias começam com uma boa conversa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BriefingApp,
});
