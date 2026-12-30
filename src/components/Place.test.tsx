import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ordinal, placesOf } from '../lib/places';
import { Place } from './Place';

/** What's seen, and what a screen reader hears. */
function shown(place: number, among: number[]) {
  const { container } = render(<Place place={place} among={among} />);
  const heard = container.cloneNode(true) as HTMLElement;
  heard.querySelectorAll('[aria-hidden]').forEach((e) => e.remove());
  const seen = container.cloneNode(true) as HTMLElement;
  seen.querySelectorAll('.sr-only').forEach((e) => e.remove());
  return [seen.textContent, heard.textContent];
}

it('students who share a place are tied; the others keep the plain number', () => {
  const places = placesOf([698, 697, 684, 680, 680, 680, 678]);
  expect(places).toEqual([1, 2, 3, 4, 4, 4, 7]);
  expect(places.map((p) => shown(p, places))).toEqual([
    ['1', '1'],
    ['2', '2'],
    ['3', '3'],
    ['4 (tie)', 'tied for 4th'],
    ['4 (tie)', 'tied for 4th'],
    ['4 (tie)', 'tied for 4th'],
    ['7', '7'],
  ]);
});

it('says any place as a word', () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 25].map(ordinal)).toEqual([
    '1st',
    '2nd',
    '3rd',
    '4th',
    '11th',
    '12th',
    '13th',
    '21st',
    '22nd',
    '23rd',
    '25th',
  ]);
});
