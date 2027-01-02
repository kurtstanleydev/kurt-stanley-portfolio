export interface WrappedSlideTheme {
  id: string;
  chapter: string;
  label: string;
  bg: string;
  glow: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  rule: string;
  progressTrack: string;
  progressFill: string;
  durationMs: number;
}

/**
 * 9 curated gallery/editorial print color pairings — bold, distinct, and calm,
 * designed with heavyweight contrast and generous negative space.
 */
export const WRAPPED_SLIDES: readonly WrappedSlideTheme[] = [
  {
    id: 'prologue',
    chapter: '01',
    label: 'Prologue',
    bg: '#0E24B8',
    glow: 'rgba(244, 196, 78, 0.14)',
    ink: '#F5F2EB',
    muted: 'rgba(245, 242, 235, 0.66)',
    accent: '#F4C44E',
    accentInk: '#0A1033',
    rule: 'rgba(245, 242, 235, 0.18)',
    progressTrack: 'rgba(245, 242, 235, 0.22)',
    progressFill: '#F5F2EB',
    durationMs: 7000,
  },
  {
    id: 'volume',
    chapter: '02',
    label: 'Volume',
    bg: '#F3EFE6',
    glow: 'rgba(224, 58, 30, 0.08)',
    ink: '#0B0B0D',
    muted: 'rgba(11, 11, 13, 0.58)',
    accent: '#E03A1E',
    accentInk: '#FAF8F5',
    rule: 'rgba(11, 11, 13, 0.14)',
    progressTrack: 'rgba(11, 11, 13, 0.16)',
    progressFill: '#0B0B0D',
    durationMs: 7500,
  },
  {
    id: 'momentum',
    chapter: '03',
    label: 'Momentum',
    bg: '#6B0F1A',
    glow: 'rgba(244, 184, 134, 0.14)',
    ink: '#FAF4EC',
    muted: 'rgba(250, 244, 236, 0.64)',
    accent: '#F4B886',
    accentInk: '#21060A',
    rule: 'rgba(250, 244, 236, 0.18)',
    progressTrack: 'rgba(250, 244, 236, 0.22)',
    progressFill: '#FAF4EC',
    durationMs: 7500,
  },
  {
    id: 'rhythm',
    chapter: '04',
    label: 'Rhythm',
    bg: '#0B0C0E',
    glow: 'rgba(52, 211, 153, 0.1)',
    ink: '#F4F3EE',
    muted: 'rgba(244, 243, 238, 0.56)',
    accent: '#34D399',
    accentInk: '#061A13',
    rule: 'rgba(244, 243, 238, 0.13)',
    progressTrack: 'rgba(244, 243, 238, 0.18)',
    progressFill: '#34D399',
    durationMs: 8500,
  },
  {
    id: 'shipped',
    chapter: '05',
    label: 'Shipped',
    bg: '#0A2620',
    glow: 'rgba(212, 232, 106, 0.1)',
    ink: '#F2EFE7',
    muted: 'rgba(242, 239, 231, 0.6)',
    accent: '#D4E86A',
    accentInk: '#081C17',
    rule: 'rgba(242, 239, 231, 0.15)',
    progressTrack: 'rgba(242, 239, 231, 0.2)',
    progressFill: '#D4E86A',
    durationMs: 9500,
  },
  {
    id: 'craft',
    chapter: '06',
    label: 'Craft',
    bg: '#E6D6BE',
    glow: 'rgba(19, 50, 184, 0.08)',
    ink: '#17120E',
    muted: 'rgba(23, 18, 14, 0.58)',
    accent: '#1332B8',
    accentInk: '#F7F5F0',
    rule: 'rgba(23, 18, 14, 0.15)',
    progressTrack: 'rgba(23, 18, 14, 0.18)',
    progressFill: '#17120E',
    durationMs: 8500,
  },
  {
    id: 'milestones',
    chapter: '07',
    label: 'Chapters',
    bg: '#0C1524',
    glow: 'rgba(232, 106, 66, 0.12)',
    ink: '#F4F1EA',
    muted: 'rgba(244, 241, 234, 0.58)',
    accent: '#E86A42',
    accentInk: '#0C1524',
    rule: 'rgba(244, 241, 234, 0.14)',
    progressTrack: 'rgba(244, 241, 234, 0.2)',
    progressFill: '#F4F1EA',
    durationMs: 8500,
  },
  {
    id: 'signature',
    chapter: '08',
    label: 'Signature',
    bg: '#230E29',
    glow: 'rgba(230, 199, 122, 0.12)',
    ink: '#FAF5F0',
    muted: 'rgba(250, 245, 240, 0.6)',
    accent: '#E6C77A',
    accentInk: '#1D0B22',
    rule: 'rgba(250, 245, 240, 0.16)',
    progressTrack: 'rgba(250, 245, 240, 0.2)',
    progressFill: '#E6C77A',
    durationMs: 8500,
  },
  {
    id: 'epilogue',
    chapter: '09',
    label: 'Epilogue',
    bg: '#06070B',
    glow: 'rgba(232, 201, 126, 0.14)',
    ink: '#F7F4EC',
    muted: 'rgba(247, 244, 236, 0.6)',
    accent: '#E8C97E',
    accentInk: '#09090B',
    rule: 'rgba(247, 244, 236, 0.14)',
    progressTrack: 'rgba(247, 244, 236, 0.18)',
    progressFill: '#E8C97E',
    durationMs: 14000,
  },
  {
    id: 'finale',
    chapter: '10',
    label: 'Keepsake',
    bg: '#09090B',
    glow: 'rgba(244, 242, 236, 0.05)',
    ink: '#F6F4EF',
    muted: 'rgba(246, 244, 239, 0.56)',
    accent: '#F6F4EF',
    accentInk: '#09090B',
    rule: 'rgba(246, 244, 239, 0.12)',
    progressTrack: 'rgba(246, 244, 239, 0.18)',
    progressFill: '#F6F4EF',
    durationMs: 12000,
  },
];

export type ShareCardPaletteId = 'cobalt' | 'ivory' | 'oxblood' | 'obsidian';

export interface ShareCardPalette {
  id: ShareCardPaletteId;
  label: string;
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  rule: string;
  heatLevels: [string, string, string, string, string];
}

export const SHARE_CARD_PALETTES: readonly ShareCardPalette[] = [
  {
    id: 'cobalt',
    label: 'Cobalt',
    bg: '#0E24B8',
    ink: '#F5F2EB',
    muted: 'rgba(245, 242, 235, 0.62)',
    accent: '#F4C44E',
    accentInk: '#0A1033',
    rule: 'rgba(245, 242, 235, 0.18)',
    heatLevels: [
      'rgba(245,242,235,0.1)',
      'rgba(245,242,235,0.28)',
      'rgba(245,242,235,0.52)',
      'rgba(245,242,235,0.8)',
      '#F4C44E',
    ],
  },
  {
    id: 'ivory',
    label: 'Ivory',
    bg: '#F3EFE6',
    ink: '#0B0B0D',
    muted: 'rgba(11, 11, 13, 0.56)',
    accent: '#E03A1E',
    accentInk: '#FAF8F5',
    rule: 'rgba(11, 11, 13, 0.14)',
    heatLevels: [
      'rgba(11,11,13,0.08)',
      'rgba(11,11,13,0.24)',
      'rgba(11,11,13,0.48)',
      'rgba(11,11,13,0.78)',
      '#E03A1E',
    ],
  },
  {
    id: 'oxblood',
    label: 'Oxblood',
    bg: '#6B0F1A',
    ink: '#FAF4EC',
    muted: 'rgba(250, 244, 236, 0.62)',
    accent: '#F4B886',
    accentInk: '#21060A',
    rule: 'rgba(250, 244, 236, 0.18)',
    heatLevels: [
      'rgba(250,244,236,0.1)',
      'rgba(250,244,236,0.28)',
      'rgba(250,244,236,0.54)',
      'rgba(250,244,236,0.82)',
      '#F4B886',
    ],
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    bg: '#111114',
    ink: '#F6F4EF',
    muted: 'rgba(246, 244, 239, 0.54)',
    accent: '#34D399',
    accentInk: '#061A13',
    rule: 'rgba(246, 244, 239, 0.14)',
    heatLevels: [
      'rgba(246,244,239,0.08)',
      'rgba(52,211,153,0.28)',
      'rgba(52,211,153,0.54)',
      'rgba(52,211,153,0.8)',
      '#34D399',
    ],
  },
];
