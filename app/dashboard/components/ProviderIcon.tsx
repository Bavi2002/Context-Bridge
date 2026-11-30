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
    color: "#0F766E",
    bg: "#F0FDFA",
    border: "#99F6E4",
  },
  claude: {
    label: "Claude",
    color: "#C2410C",
    bg: "#FFF7ED",
    border: "#FED7AA",
  },
  gemini: {
    label: "Gemini",
    color: "#1D4ED8",
    bg: "#EFF6FF",
    border: "#BFDBFE",
  },
  grok: {
    label: "Grok",
    color: "#334155",
    bg: "#F1F5F9",
    border: "#CBD5E1",
  },
  other: {
    label: "Other AI",
    color: "#475569",
    bg: "#F8FAFC",
    border: "#E2E8F0",
  },
  unknown: {
    label: "AI Chat",
    color: "#475569",
    bg: "#F8FAFC",
    border: "#E2E8F0",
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
