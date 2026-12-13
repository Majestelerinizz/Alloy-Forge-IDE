import React from 'react';
import type { ProviderId } from '../../../shared/types';

export function AlloyLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="alloyForgeGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF542E" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#111214" stroke="#2A2B2E" strokeWidth="1.5" />
      <path d="M32 13L50 47H40.5L32 30.5L23.5 47H14L32 13Z" fill="url(#alloyForgeGrad)" />
      <circle cx="32" cy="45" r="4.5" fill="#FF542E" />
    </svg>
  );
}

export const PROVIDER_BADGES: Record<
  ProviderId,
  {
    label: string;
    short: string;
    color: string;
    bg: string;
    border: string;
    lightColor: string;
    lightBg: string;
    lightBorder: string;
    hex: string;
  }
> = {
  openai: {
    label: 'OpenAI GPT',
    short: 'GPT',
    color: 'text-emerald-300',
    bg: 'bg-emerald-500/15',
    border: 'border-emerald-500/30',
    lightColor: 'text-emerald-800',
    lightBg: 'bg-emerald-50',
    lightBorder: 'border-emerald-200',
    hex: '#10B981',
  },
  anthropic: {
    label: 'Anthropic Claude',
    short: 'Claude',
    color: 'text-amber-300',
    bg: 'bg-amber-500/15',
    border: 'border-amber-500/30',
    lightColor: 'text-amber-900',
    lightBg: 'bg-amber-50',
    lightBorder: 'border-amber-200',
    hex: '#F59E0B',
  },
  google: {
    label: 'Google Gemini',
    short: 'Gemini',
    color: 'text-orange-300',
    bg: 'bg-orange-500/15',
    border: 'border-orange-500/30',
    lightColor: 'text-orange-900',
    lightBg: 'bg-orange-50',
    lightBorder: 'border-orange-200',
    hex: '#FF542E',
  },
  xai: {
    label: 'xAI Grok',
    short: 'Grok',
    color: 'text-rose-300',
    bg: 'bg-rose-500/15',
    border: 'border-rose-500/30',
    lightColor: 'text-rose-900',
    lightBg: 'bg-rose-50',
    lightBorder: 'border-rose-200',
    hex: '#E11D48',
  },
  perplexity: {
    label: 'Perplexity Sonar',
    short: 'Perplexity',
    color: 'text-teal-300',
    bg: 'bg-teal-500/15',
    border: 'border-teal-500/30',
    lightColor: 'text-teal-900',
    lightBg: 'bg-teal-50',
    lightBorder: 'border-teal-200',
    hex: '#0D9488',
  },
  deepseek: {
    label: 'DeepSeek V4',
    short: 'DeepSeek',
    color: 'text-lime-300',
    bg: 'bg-lime-500/15',
    border: 'border-lime-500/30',
    lightColor: 'text-lime-900',
    lightBg: 'bg-lime-50',
    lightBorder: 'border-lime-200',
    hex: '#65A30D',
  },
  qwen: {
    label: 'Alibaba Qwen',
    short: 'Qwen',
    color: 'text-amber-200',
    bg: 'bg-yellow-500/15',
    border: 'border-yellow-500/30',
    lightColor: 'text-yellow-900',
    lightBg: 'bg-yellow-50',
    lightBorder: 'border-yellow-200',
    hex: '#CA8A04',
  },
  kimi: {
    label: 'Moonshot Kimi',
    short: 'Kimi',
    color: 'text-red-300',
    bg: 'bg-red-500/15',
    border: 'border-red-500/30',
    lightColor: 'text-red-900',
    lightBg: 'bg-red-50',
    lightBorder: 'border-red-200',
    hex: '#DC2626',
  },
  glm: {
    label: 'Zhipu GLM',
    short: 'GLM',
    color: 'text-emerald-200',
    bg: 'bg-teal-500/15',
    border: 'border-teal-400/30',
    lightColor: 'text-emerald-900',
    lightBg: 'bg-teal-50',
    lightBorder: 'border-teal-200',
    hex: '#059669',
  },
  openrouter: {
    label: 'OpenRouter',
    short: 'Router',
    color: 'text-stone-200',
    bg: 'bg-stone-500/20',
    border: 'border-stone-500/30',
    lightColor: 'text-stone-900',
    lightBg: 'bg-stone-100',
    lightBorder: 'border-stone-300',
    hex: '#111214',
  },
};

export function ProviderPill({
  provider,
  compact = false,
  theme = 'dark',
}: {
  provider: ProviderId;
  compact?: boolean;
  theme?: 'light' | 'dark';
}) {
  const meta = PROVIDER_BADGES[provider] || PROVIDER_BADGES.openai;
  const cls =
    theme === 'light'
      ? `${meta.lightBg} ${meta.lightColor} ${meta.lightBorder}`
      : `${meta.bg} ${meta.color} ${meta.border}`;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.hex }}
      />
      {compact ? meta.short : meta.label}
    </span>
  );
}
