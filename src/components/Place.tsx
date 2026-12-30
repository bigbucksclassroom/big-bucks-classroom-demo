// A place in a ranking. One that's shared says so: "4 (tie)", or "tied for 4th" to a screen reader.

import { ordinal } from '../lib/places';
import './Place.css';

export function Place({ place, among }: { place: number; /** Everybody's. */ among: number[] }) {
  if (among.filter((p) => p === place).length < 2) return place;
  return (
    <>
      <span className="place__tie" aria-hidden="true">
        {place} <small>(tie)</small>
      </span>
      <span className="sr-only">tied for {ordinal(place)}</span>
    </>
  );
}
