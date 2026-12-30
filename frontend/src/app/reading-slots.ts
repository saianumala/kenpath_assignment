import type { ReadingSlot } from './services/api-client';

export const readingSlots: { id: ReadingSlot; label: string }[] = [
  { id: 'fasting', label: 'Morning (fasting)' },
  { id: 'after_breakfast', label: 'After breakfast' },
  { id: 'after_lunch', label: 'After lunch' },
  { id: 'after_dinner', label: 'After dinner' },
];
