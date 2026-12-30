/** Helpers for unit tests of modes and adapters. Not part of the extension bundle. */

/**
 * jsdom has no layout. This gives elements the box from their `data-rect="x,y,w,h"` attribute.
 * Elements without one have no box, and the scanner looks through them.
 */
export function useFakeLayout(): void {
  Element.prototype.getBoundingClientRect = function () {
    const [x, y, w, h] = (this.getAttribute('data-rect') ?? '0,0,0,0').split(',').map(Number);
    return new DOMRect(x, y, w, h);
  };
}
