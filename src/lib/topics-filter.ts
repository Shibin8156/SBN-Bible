import type { TopicCustomItem } from "../data/encyclopedia";

export type TopicKindFilter = "ALL" | "topic" | "custom";

export function filterTopicsAndCustoms(
  items: TopicCustomItem[],
  kindFilter: TopicKindFilter,
  searchQuery: string
): TopicCustomItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return items.filter((item) => {
    if (kindFilter !== "ALL" && item.kind !== kindFilter) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      item.id,
      item.titleEn,
      item.titleMl,
      item.summaryEn,
      item.summaryMl,
      item.traditionsNoteEn,
      item.traditionsNoteMl,
      ...item.keyVerses,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function getTopicKindCounts(items: TopicCustomItem[]): {
  all: number;
  topic: number;
  custom: number;
} {
  let topic = 0;
  let custom = 0;
  for (const item of items) {
    if (item.kind === "topic") topic += 1;
    else if (item.kind === "custom") custom += 1;
  }
  return { all: items.length, topic, custom };
}
