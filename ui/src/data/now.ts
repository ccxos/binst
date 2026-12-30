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
    title: "Community",
    creator: "Dan Harmon",
    category: "sitcom",
    status: "watching",
    note: "Just finished season 4.. It really was the gas leak year.",
    rating: "4/10",
  },
];
