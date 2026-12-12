// The shapes the seasons drop: a five-petal cherry blossom and three kinds of
// leaf. Drawn with Path2D on a 24-unit box centred on the origin, so the 2D
// weather canvas and the 3D scenes' textures share one drawing. No three.js here.

export type ShapeId = 'blossom' | 'maple' | 'oak' | 'long';

export const LEAF_SHAPES: ShapeId[] = ['maple', 'oak', 'long'];

/** Blossom pinks, and autumn's orange, gold and rust: picked per particle. */
export const BLOSSOM_COLORS = ['#f7b3c8', '#f9c8d7', '#f29bb8', '#fbd6e1'];
export const LEAF_COLORS = ['#e2702a', '#eeb23a', '#b3462a', '#d65f28', '#c98a2e'];

// One notched sakura petal, pointing up from the centre (paths are in a 24 box,
// with the origin at 12,12).
const PETAL = 'M12,12 C8.6,10.2 8.2,5.4 10.4,2.8 L12,4.5 L13.6,2.8 C15.8,5.4 15.4,10.2 12,12 Z';
const MAPLE =
  'M12,2 L13,5.5 L16,3.5 L15,7 L18.5,6.5 L17,10 L20.5,11 L17,13 L19,17 L15,15.5 L16,19 L13,17.5 L12.4,21.5 L11.6,21.5 L11,17.5 L8,19 L9,15.5 L5,17 L7,13 L3.5,11 L7,10 L5.5,6.5 L9,7 L8,3.5 L11,5.5 Z';
const OAK =
  'M12,2 C13.5,3 14,4.5 13.8,6 C15,5.5 16.5,5.5 17.5,6.5 C18,8 17,9.5 15.8,10 C17.5,10.2 19,11.5 19,13 C19,14.5 17.5,15.5 16,15.3 C16.8,16.5 16.5,18 15,18.5 C13.8,18.9 12.8,18.2 12.5,17 L12.5,22 L11.5,22 L11.5,17 C11.2,18.2 10.2,18.9 9,18.5 C7.5,18 7.2,16.5 8,15.3 C6.5,15.5 5,14.5 5,13 C5,11.5 6.5,10.2 8.2,10 C7,9.5 6,8 6.5,6.5 C7.5,5.5 9,5.5 10.2,6 C10,4.5 10.5,3 12,2 Z';
const LONG = 'M12,1.5 C16,5 18,9 18,14 C18,19 15,22 12,22.5 C9,22 6,19 6,14 C6,9 8,5 12,1.5 Z';

const cache: Partial<Record<string, Path2D>> = {};
const path = (d: string) => (cache[d] ??= new Path2D(d));

/**
 * Draws one shape centred on the current origin, `size` units across.
 * `fill` colours it; `detail` is the darker touch (the blossom's heart, a
 * leaf's midrib).
 */
export function drawShape(ctx: CanvasRenderingContext2D, id: ShapeId, size: number, fill: string, detail: string) {
  ctx.save();
  ctx.scale(size / 24, size / 24);
  ctx.translate(-12, -12);
  ctx.fillStyle = fill;
  if (id === 'blossom') {
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(12, 12);
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.translate(-12, -12);
      ctx.fill(path(PETAL));
      ctx.restore();
    }
    ctx.fillStyle = detail;
    ctx.beginPath();
    ctx.arc(12, 12, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fill(path(id === 'maple' ? MAPLE : id === 'oak' ? OAK : LONG));
    ctx.strokeStyle = detail;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(12, id === 'maple' ? 6 : 3.5);
    ctx.lineTo(12, 21);
    ctx.stroke();
  }
  ctx.restore();
}
