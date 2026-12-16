// Marker-style arrows (the brand's "look here" mark), shared by the glossary
// and the guides' "Here it is" pointer.
const arrow = (d, head) =>
  `<svg viewBox="0 0 52 28" width="52" height="28"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="${head}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const ARROW_RIGHT = arrow("M3 21 C 14 5, 32 3, 45 13", "M37 6.5 L 46.5 13.5 L 36.5 19");
export const ARROW_LEFT = arrow("M49 21 C 38 5, 20 3, 7 13", "M15 6.5 L 5.5 13.5 L 15.5 19");

// Curving down and left, for the spot above a heading.
export const ARROW_DOWN_LEFT =
  '<svg viewBox="0 0 44 34" width="44" height="34"><path d="M40 3 C 39 17, 29 26, 10 28" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M17 21 L 8 28.2 L 16.5 33" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
