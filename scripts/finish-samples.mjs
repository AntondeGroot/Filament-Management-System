/* Renders docs/screenshots/finishes.png: each finish on a few colors, as a roll
 * and as a library row. Called by generate-readme-images.mjs, inside the app's
 * own page, so the drawing, the stylesheet and the fonts are all the app's. */

import { writeFile } from "node:fs/promises";
import { join } from "node:path";

const wait = ms => new Promise(done => setTimeout(done, ms));

const GREEN = "#11AA33", RED = "#E02020", BLUE = "#2233DD";

const SAMPLES = {
  Marble: [
    { name: "White", hex: "#FFFFFF", finish: "marble" },
    { name: "Grey", hex: "#899FAB", finish: "marble" },
    { name: "Black", hex: "#1B1B1D", finish: "marble" },
  ],
  Wood: [
    { name: "Light wood", hex: "#C09F83", finish: "wood" },
    { name: "Walnut", hex: "#7A5236", finish: "wood" },
    { name: "Ebony", hex: "#2E211A", finish: "wood" },
  ],
  Gradient: [
    { name: "Two colors", hex: GREEN, finish: "gradient", blend: [RED] },
    { name: "Three colors", hex: GREEN, finish: "gradient", blend: [RED, BLUE] },
    { name: "Five colors", hex: RED, finish: "gradient", blend: ["#FF9A00", "#FFE600", GREEN, BLUE] },
  ],
  Silk: [
    { name: "Gold", hex: "#D9A520", silk: true },
    { name: "White", hex: "#FFFFFF", silk: true },
    { name: "Three colors", hex: GREEN, finish: "gradient", blend: [RED, BLUE], silk: true },
    { name: "Marble", hex: "#899FAB", finish: "marble", silk: true },
  ],
};

/* Runs in the page: swaps the app for the sheet and answers with its height. */
const DRAW = `(async () => {
  const sample = sw => \`<div style="display:flex;gap:12px;align-items:center;margin-bottom:7px">
    <div class="disc" style="\${Finish.discVars(sw, esc)};--fill:1;width:48px;height:48px">
      <div class="flange"></div><div class="wind"></div><div class="hub"></div></div>
    <div class="swatch" style="\${Finish.paint(sw, esc)};flex:1;height:48px;padding:0 12px;border-radius:4px">
      <span class="sw-name">\${esc(sw.name)}</span></div></div>\`;
  const group = ([title, list]) => \`<div class="section-head" style="margin:16px 0 9px">
    <div class="eyebrow">\${title}</div><div class="hair"></div></div>\${list.map(sample).join("")}\`;
  document.body.innerHTML = \`<div id="sheet" style="padding:2px 18px 12px">\${
    Object.entries(${JSON.stringify(SAMPLES)}).map(group).join("")}</div>\`;
  await document.fonts.ready;
  return Math.ceil(document.getElementById("sheet").getBoundingClientRect().height);
})()`;

/* cdp: the DevTools client the screenshots were taken with. `phone` is the
   screen they were taken on; the sheet is as wide, and as tall as it needs. */
export async function renderFinishSamples(cdp, { url, out, phone }) {
  await cdp.send("Page.navigate", { url });
  await wait(900);                                    /* the app boots and renders */
  const { result } = await cdp.send("Runtime.evaluate",
    { expression: DRAW, awaitPromise: true, returnByValue: true });
  await cdp.send("Emulation.setDeviceMetricsOverride", { ...phone, height: result.value });
  await wait(400);                                    /* the new size settles */
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  await writeFile(join(out, "finishes.png"), Buffer.from(data, "base64"));
  console.log(`  ${"finishes.png".padEnd(18)} marble, wood, gradient and silk`);
}
