// 마을 그림 조각의 크기 [가로, 세로]. 그림은 public/img/village/*.webp
export const VILLAGE_IMG = {
  fountain: [366, 304],
  library: [334, 311],
  park: [348, 376],
  cinema: [323, 334],
  bakery: [355, 353],
  greenhouse: [351, 351],
  observatory: [335, 379],
  clocktower: [308, 425],
  scaffold: [370, 325],
  site: [386, 219],
  bench: [221, 145],
  lamp: [125, 218],
  flower0: [140, 184],
  flower1: [134, 184],
  flower2: [136, 187],
  flower3: [137, 187],
  tree1: [164, 174],
  tree2: [173, 270],
  tree3: [289, 337],
  tree4: [328, 390],
  tree5: [378, 448],
  background: [1536, 900],
};

const BASE = new URL('../img/village/', import.meta.url).href;

// 바닥 가운데가 (x, y)에 오도록 그려요
export function villageImage(name, { x = 0, y = 0, scale = 1 } = {}) {
  const [w, h] = VILLAGE_IMG[name];
  const n = (v) => +v.toFixed(1);
  return `<image href="${BASE}${name}.webp" x="${n(x - (w * scale) / 2)}" y="${n(y - h * scale)}" width="${n(w * scale)}" height="${n(h * scale)}"/>`;
}
