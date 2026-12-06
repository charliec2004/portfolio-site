import { useSyncExternalStore } from 'react';

// The prerendered HTML is built with the build date. Hydration starts from that
// same date, then React swaps in the visitor's date if a new term has begun.
const BUILD_DATE = new Date(import.meta.env.VITE_BUILD_DATE ?? Date.now());

/**
 * Upcoming academic terms, starting with the one a student would be planning
 * from: Spring through May, Fall from June (summer plans the coming Fall), and
 * Spring of next year once December's finals arrive.
 */
export function upcomingTerms(date, count = 4) {
  const month = date.getMonth();
  let year = date.getFullYear();
  let season;

  if (month <= 4) {
    season = 'Spring';
  } else if (month <= 10) {
    season = 'Fall';
  } else {
    season = 'Spring';
    year += 1;
  }

  const terms = [];
  for (let index = 0; index < count; index += 1) {
    terms.push(`${season} ${year}`);
    if (season === 'Fall') {
      season = 'Spring';
      year += 1;
    } else {
      season = 'Fall';
    }
  }
  return terms;
}

const subscribe = () => () => {};
const currentKey = () => upcomingTerms(new Date(), 1)[0];
const buildKey = () => upcomingTerms(BUILD_DATE, 1)[0];

export function useUpcomingTerms(count = 4) {
  const first = useSyncExternalStore(subscribe, currentKey, buildKey);
  const [season, year] = first.split(' ');
  // Rebuild the list from the first term so server and client agree on shape.
  return upcomingTerms(new Date(Number(year), season === 'Spring' ? 0 : 6, 1), count);
}
