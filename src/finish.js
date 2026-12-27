/* What a filament looks like beyond its one color: speckled like marble,
 * grained like wood, or running from one color into the next — and, on top of
 * any of those, whether it has the shine of silk.
 *
 * A finish is drawn as background layers over the swatch's own hex, which stays
 * the color it is sorted and matched by. The same layers go on a library row,
 * on a roll's winding and on a project's dot, so a color looks like itself
 * wherever it turns up.
 *
 * `esc` arrives as an argument for the same reason it does in swatches.js:
 * index.html defines it and cannot import anything. */

import * as Color from "./color.js";

export const FINISHES = [
  { key: "", label: "Plain" },
  { key: "marble", label: "Marble" },
  { key: "wood", label: "Wood" },
  { key: "gradient", label: "Gradient" },
];

/* Beyond the swatch's own hex. */
export const MAX_BLEND = 4;
const FIRST_BLEND = "#44C27E";

/* ---------------------------------------------------------------- drawing */

/* Speckles and grain are darker than the filament, as they are on the real
   thing — except on one too dark for a darker mark to show. */
const TOO_DARK_TO_MARK = 0.42;
const markInk = hex => (Color.oklch(hex).L > TOO_DARK_TO_MARK ? "#16181D" : "#F2F1ED");

const tile = (width, height, body) => `url('data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`)}')`;

/* x, y, radius. Fixed rather than random, so a color does not reshuffle every
   time the bench is drawn, and clear of the edges, so the tile has no seam. */
const SPECKLES = [
  [5, 6, 1.3], [13, 3, .6], [20, 9, .9], [29, 5, 1.5], [38, 10, .7], [44, 4, 1],
  [9, 15, .7], [16, 19, 1.6], [26, 16, .6], [34, 20, 1.1], [43, 17, .8],
  [4, 25, 1], [12, 29, .6], [22, 27, 1.2], [31, 30, .7], [40, 27, 1.5],
  [7, 36, 1.4], [17, 38, .8], [27, 38, 1], [36, 37, .6], [44, 37, 1.1],
  [3, 44, .6], [12, 45, 1.1], [22, 44, .6], [32, 45, 1.4], [40, 45, .7],
];

const speckles = ink => tile(48, 48, `<g fill="${ink}" fill-opacity=".5">${
  SPECKLES.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.75}"/>`).join("")}</g>`);

/* y, sway, thickness. Every line leaves the tile at the height it came in, so
   the grain runs unbroken however long the row is. */
const GRAINS = [[3, 2, .8], [8, -2, 1.5], [13, 3, .6], [19, 2, 1.1], [24, -3, .7],
                [30, 3, 1.6], [36, -2, .6], [41, 2, 1], [46, -1, .7]];

const grain = ink => tile(260, 49, `<g fill="none" stroke="${ink}" stroke-opacity=".34">${
  GRAINS.map(([y, sway, w]) =>
    `<path stroke-width="${w}" d="M0 ${y}C50 ${y + sway} 80 ${y + sway} 130 ${y}S210 ${y - sway} 260 ${y}"/>`).join("")}</g>`);

const colorsOf = sw => [sw.hex, ...(sw.blend || [])];

const LAYER = {
  marble: sw => speckles(markInk(sw.hex)),
  wood: sw => grain(markInk(sw.hex)),
  gradient: (sw, esc) => `linear-gradient(100deg,${colorsOf(sw).map(esc).join(",")})`,
};

/* Light caught along the windings: two bright bands with a soft fold of shadow
   beside each. The folds are what make it read as shine on a white filament,
   where the bright bands have nothing to be brighter than. */
const SILK_SHEEN = "linear-gradient(100deg,rgba(0,0,0,.16),rgba(255,255,255,0) 14%,rgba(255,255,255,.42) 27%,"
  + "rgba(255,255,255,0) 40%,rgba(0,0,0,.18) 54%,rgba(255,255,255,0) 64%,rgba(255,255,255,.32) 76%,"
  + "rgba(255,255,255,0) 87%,rgba(0,0,0,.14))";

const pattern = (sw, esc) => (Object.hasOwn(LAYER, sw.finish || "") ? LAYER[sw.finish](sw, esc) : "");

/* The first layer sits on top, and shine falls across whatever is under it. */
const layer = (sw, esc) => [sw.silk ? SILK_SHEEN : "", pattern(sw, esc)].filter(Boolean).join(",");

/* A value for `background`: the finish, over the color. */
export const background = (sw, esc) => [layer(sw, esc), esc(sw.hex)].filter(Boolean).join(",");

const layerVar = (sw, esc) => (layer(sw, esc) ? `;--finish:${layer(sw, esc)}` : "");

/* What a roll's disc needs to know about its filament. */
export const discVars = (sw, esc) =>
  `--c:${esc(sw.hex)};--bore:${Color.bore(sw.hex)}${layerVar(sw, esc)}`;

/* No single ink reads on a row that runs from black to white, so a label on a
   finish also carries a glow of the opposite one. */
const OPPOSITE = { "#16181D": "#F2F1ED", "#F2F1ED": "#16181D" };

function label(sw, esc) {
  const ink = Color.readable(sw.hex);
  const glow = layer(sw, esc) ? `;--glow:drop-shadow(0 0 1.5px ${OPPOSITE[ink]})` : "";
  return `color:${ink}${glow}`;
}

/* The inline half of a swatch's paint job. Opaque ones set a background;
   translucent ones hand the stylesheet the true color and a thinned copy, and
   let it do the layering.

   Both take their label color from the raw hex, because both ends of a
   translucent row are the raw hex — the name sits on one, the stock count on
   the other. */
export const paint = (sw, esc) => (sw.transparent
  ? `--solid:${esc(sw.hex)};--tint:${esc(sw.hex)}${Color.CLEAR_HEX}${layerVar(sw, esc)};${label(sw, esc)}`
  : `background:${background(sw, esc)};${label(sw, esc)}`);

/* ------------------------------------------------------- choosing, in the form */

export const fieldHTML = sw => `<div class="field"><label>Finish</label>
    <div class="chips">${FINISHES.map(f =>
      `<button type="button" class="btn tiny${(sw.finish || "") === f.key ? " on" : ""}" data-finish="${f.key}">${f.label}</button>`).join("")}</div>
    <div id="w-blend"></div>
    <label class="never" style="display:inline-flex;margin-top:9px">
      <input type="checkbox" id="w-silk"${sw.silk ? " checked" : ""}> silk, extra shiny
    </label>
    <div id="w-look" aria-hidden="true" style="height:38px;margin-top:8px;border:1px solid var(--rule);border-radius:2px"></div>
  </div>`;

const blendRowHTML = (hex, i, cameraIcon) => `<div class="swatchrow" style="margin-top:7px">
    <button type="button" class="iconbtn" data-blendcam="${i}" title="Read color ${i + 2} off a photo" aria-label="Read color ${i + 2} off a photo">${cameraIcon}</button>
    <button type="button" class="chipbtn" data-blendpick="${i}" style="background:${hex}" title="Pick color ${i + 2}" aria-label="Pick color ${i + 2}"></button>
    <input type="text" class="mono" data-blendcode="${i}" value="${hex}" maxlength="7" spellcheck="false" aria-label="Hex of color ${i + 2}">
    <button type="button" class="btn ghost tiny" data-blenddel="${i}" aria-label="Remove color ${i + 2}">×</button>
  </div>`;

const blendHTML = (blend, cameraIcon) => blend.map((hex, i) => blendRowHTML(hex, i, cameraIcon)).join("")
  + (blend.length < MAX_BLEND
    ? `<button type="button" class="btn ghost tiny" data-blendadd style="margin-top:7px">+ Color</button>` : "");

/* Runs the field inside the swatch's sheet. `base` answers with the swatch's
   own color as it stands; `pick` and `sample` open the wheel and the camera.
   Hands back what to save, and a redraw for when the base color moves. */
export function wireField(scrim, sw, { base, pick, sample, cameraIcon }) {
  const rows = scrim.querySelector("#w-blend"), look = scrim.querySelector("#w-look");
  const silk = scrim.querySelector("#w-silk");
  const chips = [...scrim.querySelectorAll("[data-finish]")];
  let finish = sw.finish || "";
  const blend = (sw.blend || []).map(Color.cleanHex).filter(Boolean);

  const read = () => ({ finish, silk: silk.checked, blend: finish === "gradient" ? [...blend] : [] });
  const redraw = () => { look.style.background = background({ hex: base(), ...read() }, x => x); };
  const list = () => {
    rows.innerHTML = finish === "gradient" ? blendHTML(blend, cameraIcon) : "";
    redraw();
  };
  const setAt = i => hex => { blend[i] = hex; list(); };

  const choose = key => {
    finish = key;
    /* A gradient needs somewhere to go. */
    if (finish === "gradient" && !blend.length) blend.push(FIRST_BLEND);
    chips.forEach(c => c.classList.toggle("on", c.dataset.finish === finish));
    list();
  };
  silk.onchange = redraw;
  chips.forEach(c => { c.onclick = () => choose(c.dataset.finish); });

  rows.onclick = e => {
    const button = e.target.closest("button");
    if (!button) return;
    const { blendadd, blenddel, blendpick, blendcam } = button.dataset;
    if (blendadd !== undefined) { blend.push(blend.at(-1) || FIRST_BLEND); list(); }
    else if (blendpick) pick(blend[blendpick], setAt(+blendpick));
    else if (blendcam) sample(setAt(+blendcam));
    else if (blenddel) {
      blend.splice(+blenddel, 1);
      if (blend.length) list(); else choose("");
    }
  };
  /* Typing keeps the field alone — redrawing it would take the cursor away —
     and leaving it settles on the canonical spelling. */
  rows.oninput = e => {
    const i = e.target.dataset.blendcode, hex = Color.cleanHex(e.target.value);
    if (!hex) return;
    blend[i] = hex;
    rows.querySelector(`[data-blendpick="${i}"]`).style.background = hex;
    redraw();
  };
  rows.addEventListener("focusout", e => {
    const i = e.target.dataset.blendcode;
    if (i !== undefined) e.target.value = blend[i];
  });

  list();
  return { read, redraw };
}
