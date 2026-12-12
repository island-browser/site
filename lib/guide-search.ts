export type GuideTopic = {
  title: string;
  href: string;
  description: string;
  group: string;
};

/** Prefer title matches since Enter opens the first result. Keep guide order for ties. */
export function searchGuide(topics: GuideTopic[], query: string) {
  const phrase = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!phrase) return [];
  const terms = phrase.split(" ");
  const score = ({ title }: GuideTopic) => {
    const name = title.toLowerCase();
    if (name === phrase) return 3;
    if (name.startsWith(phrase)) return 2;
    return name.includes(phrase) ? 1 : 0;
  };
  return topics
    .filter(({ title, description, group }) => {
      const text = `${title} ${group} ${description}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    })
    .sort((a, b) => score(b) - score(a));
}
