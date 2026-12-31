/**
 * Central Personalisation Configuration for Stage 6.
 * Edit the values below to customise the recipient, sender, heartfelt letter,
 * photo memories, and final New Year greeting — no other files need changes!
 */

export interface MemoryPhoto {
  id: string;
  title: string;
  date: string;
  caption: string;
  /**
   * Paste any personal image URL (e.g. "/photos/memory-1.jpg" or "https://...").
   * When left empty, a bespoke midnight keepsake illustration renders automatically.
   */
  imageUrl: string;
  /** Fallback keepsake illustration theme used when imageUrl is empty */
  artTheme: 'starlight' | 'lanterns' | 'moonrise' | 'spark';
}

export interface PersonalizationConfig {
  recipientName: string;
  senderName: string;
  giftPromptEyebrow: string;
  giftPromptButton: string;
  letterSalutation: string;
  letterBody: string;
  letterClosing: string;
  finalLeadLine: string;
  finalGreeting: string;
  photos: readonly MemoryPhoto[];
}

export const PERSONALIZATION_CONFIG: PersonalizationConfig = {
  recipientName: 'Someone Special',
  senderName: 'With Love',
  giftPromptEyebrow: 'A LITTLE SURPRISE FOR YOU',
  giftPromptButton: 'OPEN YOUR GIFT',
  letterSalutation: 'To Someone Special',
  letterBody:
    'Another year, another beautiful collection of memories. May this year bring happiness, unforgettable moments and countless reasons to smile.',
  letterClosing: 'Always wishing you magic,',
  finalLeadLine: "Here's to another year of beautiful memories.",
  finalGreeting: 'HAPPY NEW YEAR 2027',
  photos: [
    {
      id: 'memory-1',
      title: 'Together in the Hills',
      date: 'Favorite Moment',
      caption: 'Dressed up and smiling together under a bright blue sky.',
      imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-30_at_00.29.42_cbc5a266.jpeg',
      artTheme: 'starlight',
    },
    {
      id: 'memory-2',
      title: 'All Smiles Together',
      date: 'Our Selfie',
      caption: 'Double peace signs, bright sunshine, and the best kind of laugh.',
      imageUrl: '/assets/aistudio/image_41015acd.png',
      artTheme: 'lanterns',
    },
    {
      id: 'memory-3',
      title: 'Hand in Hand',
      date: 'Together Always',
      caption: 'Walking side by side and never letting go.',
      imageUrl: '/assets/aistudio/image_8d09452c.png',
      artTheme: 'moonrise',
    },
    {
      id: 'memory-4',
      title: 'That Laughing Moment',
      date: 'Sweet Memory',
      caption: 'Big laughs and unforgettable candid smiles.',
      imageUrl: '/assets/aistudio/Screenshot_2026-04-12_211529_cad121f4.png',
      artTheme: 'spark',
    },
    {
      id: 'memory-5',
      title: 'Little Throwback',
      date: 'Childhood',
      caption: 'A timeless little throwback photo to treasure forever.',
      imageUrl: '/assets/aistudio/Screenshot_2026-04-11_204137_2af2f423.png',
      artTheme: 'starlight',
    },
  ],
} as const;
