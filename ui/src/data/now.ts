export type ShelfCategory = "anime" | "movies" | "music" | "tech" | "sitcom";

export interface ShelfItem {
  title: string;
  creator?: string;
  category: ShelfCategory;
  status: string;
  rating?: string;
  href?: string;
  note?: string;
  hrefLabel?: string;
}

export const nowMeta = {
  updated: "2026-12-30",
  location: "Iraq",
  summary:
    "A bit of what I've been into lately. music, sitcom shows, projects, and random stuff.",
  focus: [
    "Dabbling in C and lower level systems programming.",
    "Polishing binst.top",
  ],
  quickStats: [
    { label: "Location", value: "Iraq" },
    { label: "Main stack", value: "TypeScript, Go, C" },
  ],
};

export const shelfItems: ShelfItem[] = [
  {
    title: "Brooklyn 99",
    creator: "idk",
    category: "sitcom",
    status: "watching",
    note: "Just finished ep 1.. good start",
    rating: "9/10",
  },
];
