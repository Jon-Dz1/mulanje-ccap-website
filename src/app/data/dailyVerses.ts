export const DAILY_VERSES = [
  { text: "God is our refuge and strength, a very present help in trouble.", reference: "Psalm 46:1" },
  { text: "Trust in the LORD with all thine heart; and lean not unto thine own understanding.", reference: "Proverbs 3:5" },
  { text: "They that wait upon the LORD shall renew their strength.", reference: "Isaiah 40:31" },
  { text: "Let your light so shine before men, that they may see your good works.", reference: "Matthew 5:16" },
  { text: "Come unto me, all ye that labour and are heavy laden, and I will give you rest.", reference: "Matthew 11:28" },
  { text: "That ye love one another; as I have loved you.", reference: "John 13:34" },
  { text: "Rejoicing in hope; patient in tribulation; continuing instant in prayer.", reference: "Romans 12:12" },
  { text: "I can do all things through Christ which strengtheneth me.", reference: "Philippians 4:13" },
] as const;

export function getDailyVerse(date: Date) {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  return DAILY_VERSES[dayNumber % DAILY_VERSES.length];
}
