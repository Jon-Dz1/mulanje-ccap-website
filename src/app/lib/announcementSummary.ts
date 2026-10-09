const importantTerms: Array<[RegExp, number]> = [
  [/\b(urgent|deadline|cancelled|canceled|postponed|closing date)\b/i, 5],
  [/\b(register|registration|apply|application|submit|contact|call|visit)\b/i, 4],
  [/\b(support(?:ing)?|donat(?:e|ion|ing)|fundrais(?:e|ing)|funding|financial pressure|shortage|scarce|doubled)\b/i, 3],
  [/\b(join|attend|invited|invitation|starts?|begins?|held|venue|meeting|service|worship|bring|available|open|closed)\b/i, 2],
  [/\b(important|attention|please|remember|consider)\b/i, 1],
];

export function getAnnouncementKeyMessage(message: string, title: string): string {
  const sentences = message
    .replace(/\r\n?/g, "\n")
    .split(/(?<=[.!?])\s+|\n+/)
    .flatMap((sentence) => sentence.split(/[,;:]\s+/))
    .map((sentence) => sentence.trim().replace(/\s+/g, " ").replace(/^[-*•\d.)\s]+/, "").replace(/^(?:and|but|or)\s+/i, ""))
    .filter(Boolean);

  if (sentences.length === 0) return "";

  const normalizedTitle = title.toLowerCase();
  const ranked = sentences.map((sentence, index) => {
    const wordCount = sentence.split(/\s+/).length;
    const hasDateOrTime =
      /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|\d{1,2}[/-]\d{1,2})(?:\s+\d{2,4})?\b|\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(sentence);
    const repeatsTitle = normalizedTitle.length > 4 && sentence.toLowerCase().includes(normalizedTitle);
    const termScore = importantTerms.reduce(
      (score, [pattern, weight]) => score + (pattern.test(sentence) ? weight : 0),
      0,
    );
    const lengthScore = wordCount < 4 ? -2 : wordCount <= 14 ? 2 : wordCount <= 20 ? 0 : -2;

    return {
      sentence,
      score:
        termScore +
        (hasDateOrTime ? 5 : 0) +
        lengthScore -
        (repeatsTitle ? 2 : 0) -
        index * 0.1,
    };
  });

  const keyMessage = ranked.reduce((best, candidate) => candidate.score > best.score ? candidate : best).sentence;
  if (keyMessage.length <= 110) return keyMessage;

  const shortened = keyMessage.slice(0, 107);
  const lastSpace = shortened.lastIndexOf(" ");
  return `${shortened.slice(0, lastSpace > 70 ? lastSpace : 107).replace(/[.,;:!?-]+$/, "")}...`;
}
