import {
  MessageSquare,
  Cpu,
  Sparkles,
  Terminal,
  Globe,
} from "lucide-react";

const PROVIDER_META: Record<
  string,
  { label: string; color: string; bg: string; border: string }
> = {
  chatgpt: {
    label: "ChatGPT",
    color: "#0A0A0A",
    bg: "#F5F5F5",
    border: "#E5E5E5",
  },
  claude: {
    label: "Claude",
    color: "#0A0A0A",
    bg: "#F5F5F5",
    border: "#E5E5E5",
  },
  gemini: {
    label: "Gemini",
    color: "#0A0A0A",
    bg: "#F5F5F5",
    border: "#E5E5E5",
  },
  grok: {
    label: "Grok",
    color: "#0A0A0A",
    bg: "#F5F5F5",
    border: "#E5E5E5",
  },
  other: {
    label: "Other AI",
    color: "#525252",
    bg: "#FAFAFA",
    border: "#E5E5E5",
  },
  unknown: {
    label: "AI Chat",
    color: "#525252",
    bg: "#FAFAFA",
    border: "#E5E5E5",
  },
};

export function ProviderGlyph({
  provider,
  size = 13,
}: {
  provider?: string | null;
  size?: number;
}) {
  const key = (provider || "other").toLowerCase();
  switch (key) {
    case "chatgpt":
      return <MessageSquare size={size} />;
    case "claude":
      return <Cpu size={size} />;
    case "gemini":
      return <Sparkles size={size} />;
    case "grok":
      return <Terminal size={size} />;
    default:
      return <Globe size={size} />;
  }
}

export function ProviderBadge({ provider }: { provider?: string | null }) {
  const key = (provider || "unknown").toLowerCase();
  const meta = PROVIDER_META[key] || PROVIDER_META.unknown;

  return (
    <span
      className="badge"
      style={{
        background: meta.bg,
        color: meta.color,
        border: `1px solid ${meta.border}`,
      }}
    >
      <ProviderGlyph provider={key} size={12} />
      {meta.label}
    </span>
  );
}
