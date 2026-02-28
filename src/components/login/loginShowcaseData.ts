// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

export interface ShowcaseSlide {
  id: string
  category: 'ai' | 'platform'
  icon: string
  title: string
  headline: string
  description: string
  badge?: string
}

export const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    id: 'ai-writing-partner',
    category: 'ai',
    icon: 'MessageSquare',
    title: 'AI Writing Partner',
    headline: 'Your always-on content strategist',
    description:
      'Conversational AI embedded in your editor. Get context-aware suggestions for hooks, CTAs, and hashtags — then apply them with one click.',
    badge: 'AI-Powered',
  },
  {
    id: 'voice-profile',
    category: 'ai',
    icon: 'Sparkles',
    title: 'Voice Profile Training',
    headline: 'AI that writes like you',
    description:
      'Analyzes your published posts to extract your unique writing fingerprint. Every AI generation writes in your authentic voice.',
    badge: 'AI-Powered',
  },
  {
    id: 'url-remix',
    category: 'ai',
    icon: 'Globe',
    title: 'URL Remix Engine',
    headline: 'Any link becomes a post',
    description:
      'Paste any URL — articles, threads, videos. AI extracts the content and generates a fresh LinkedIn post in your voice.',
    badge: 'AI-Powered',
  },
  {
    id: 'quality-scorer',
    category: 'ai',
    icon: 'Target',
    title: 'Content Quality Scorer',
    headline: 'Real-time scoring across 8 dimensions',
    description:
      'Hook strength, readability, originality, and more. Get an instant score with actionable suggestions before you publish.',
    badge: 'AI-Powered',
  },
  {
    id: 'repurpose-engine',
    category: 'ai',
    icon: 'Layers',
    title: 'Repurpose Engine',
    headline: 'One post, five formats',
    description:
      'Identifies your top performers and generates carousel, video script, thread, newsletter, and blog post variants automatically.',
    badge: 'AI-Powered',
  },
  {
    id: 'content-calendar',
    category: 'platform',
    icon: 'Calendar',
    title: 'Content Calendar',
    headline: 'Plan your quarter in minutes',
    description:
      'Month, week, day, kanban, and agenda views. Drag-and-drop scheduling with a 6-status approval pipeline.',
  },
  {
    id: 'analytics-dashboard',
    category: 'platform',
    icon: 'BarChart3',
    title: 'Analytics Dashboard',
    headline: 'Data-driven decisions',
    description:
      'Engagement trends, reaction breakdowns, content pillar performance, and CSV export. Know what works.',
  },
  {
    id: 'linkedin-integration',
    category: 'platform',
    icon: 'Send',
    title: 'LinkedIn Integration',
    headline: 'Publish without leaving the app',
    description:
      'One-click publish, scheduled posting, and automatic analytics sync. Your entire LinkedIn workflow in one place.',
  },
]
