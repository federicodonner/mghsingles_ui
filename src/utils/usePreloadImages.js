import { useEffect, useRef } from "react";

// How many pages past the one on screen have their art fetched in advance.
export const PRELOAD_PAGES = 2;

// Fetch card images before they are on screen, so turning the page shows them
// at once instead of nine blanks filling in.
//
// Low priority: the page being looked at always loads first. The Image objects
// are kept while the container is open, so the browser holds on to what it
// already fetched and nothing is asked for twice.
export default function usePreloadImages(urls) {
  const loaded = useRef(new Map());
  // The list is rebuilt on every render; only its contents matter.
  const key = [...new Set(urls.filter(Boolean))].join("\n");

  useEffect(() => {
    if (!key) return;
    for (const url of key.split("\n")) {
      if (loaded.current.has(url)) continue;
      const image = new Image();
      image.fetchPriority = "low";
      // A failed fetch is forgotten, so it can be tried again later.
      image.onerror = () => loaded.current.delete(url);
      loaded.current.set(url, image);
      image.src = url;
    }
  }, [key]);
}

// The art showing on a set of binder pages: only the top card of each pocket.
export const pocketImages = (pages) =>
  pages
    .filter(Boolean)
    .flatMap((page) => page.pockets)
    .map((pocket) => pocket.cards?.[0]?.image);
