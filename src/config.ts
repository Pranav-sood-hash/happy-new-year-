export interface StarWhisper {
  id: string
  label: string
  line: string
  desktopX: number
  desktopY: number
  mobileX: number
  mobileY: number
}

export const APP_CONFIG = {
  title: 'A New Year, A New Chapter',
  fromYear: '2026',
  toYear: '2027',
  recipientName: 'My Dearest',
  senderName: 'Always Yours',
  intro: {
    eyebrow: 'December 31, 2026',
    buttonLabel: 'Tap to open your New Year',
    skipLabel: 'Skip',
  },
  loading: {
    eyebrow: 'December 31',
    subtitle: 'A quiet winter story awaits',
    beginLabel: 'Begin',
  },
  world: {
    handwrittenLines: [
      'A new year...',
      'A new beginning...',
      'New dreams...',
      'And beautiful moments waiting to happen.',
    ],
    scrollPrompt: 'Scroll gently toward the lake',
    dockPrompt: 'A letter waits by the lantern light',
    openEnvelopeLabel: 'Approach the Letter',
    stars: [
      {
        id: 'star-1',
        label: 'First winter star',
        line: 'Every quiet midnight with you feels like home.',
        desktopX: 54,
        desktopY: 14,
        mobileX: 18,
        mobileY: 11,
      },
      {
        id: 'star-2',
        label: 'Second winter star',
        line: 'May our boldest wishes find gentle wings in 2027.',
        desktopX: 70,
        desktopY: 10,
        mobileX: 43,
        mobileY: 8,
      },
      {
        id: 'star-3',
        label: 'Third winter star',
        line: 'Even the coldest night softens beside your warmth.',
        desktopX: 83,
        desktopY: 18,
        mobileX: 69,
        mobileY: 12,
      },
      {
        id: 'star-4',
        label: 'Fourth winter star',
        line: 'Thank you for turning ordinary days into constellations.',
        desktopX: 62,
        desktopY: 24,
        mobileX: 86,
        mobileY: 17,
      },
    ] as StarWhisper[],
  },
  envelope: {
    heading: 'Sealed for Midnight',
    instruction: 'Click, tap, or press Enter to break the wax seal',
    buttonLabel: 'Open the sealed envelope',
  },
  editor: {
    heading: 'Write Your Chapter',
    defaultMessage:
      'As the last night of 2026 fades into stillness, I wanted to gather a quiet sky, warm lantern light, and a page for everything I hope 2027 holds for us.',
    defaultDate: 'December 31, 2026',
    defaultQuote:
      '“Write it on your heart that every day is the best day in the year.”',
    nextLabel: 'Send Into the Sky',
  },
  lantern: {
    caption: 'Carry this wish across the midnight sky',
  },
  countdown: {
    values: [3, 2, 1] as const,
  },
  finale: {
    headline: 'HAPPY NEW YEAR! 2027',
    voiceoverText:
      "Happy New Year! Here's to another year of beautiful memories, unexpected adventures, endless possibilities and moments worth remembering. May this year bring you happiness, courage, love and everything your heart has been waiting for. Here's to a new chapter!",
    closingLine:
      "Some moments are too beautiful to be forgotten. Let's make more of them.",
    savePngLabel: 'Save as PNG',
    savePdfLabel: 'Save as PDF',
    replayLabel: 'Replay Story',
    editLabel: 'Edit Letter',
  },
} as const
