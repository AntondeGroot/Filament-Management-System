import { describe, expect, it } from "vitest";
import { openApp, setBench, stubMedia } from "./harness.js";

describe("a gradient swatch", () => {
  it("takes a third color in the sheet, and shows all three on the row", async () => {
    const { run, close } = await openApp();
    stubMedia(run);
    setBench(run);
    const type = (selector, value) => run(`(() => {
      const el = document.querySelector('${selector}');
      el.value = "${value}";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);

    run(`swatchForm(null)`);
    type("#w-code", "#00AA00");
    run(`document.querySelector('[data-finish="gradient"]').click()`);
    type('[data-blendcode="0"]', "#FF0000");
    run(`document.querySelector("[data-blendadd]").click()`);
    /* Spelled the short way: every color settles on the same form as the first. */
    type('[data-blendcode="1"]', "00f");
    run(`document.getElementById("w-save").click()`);

    const { hex, finish, blend } = run("state.swatches[0]");
    expect({ hex, finish, blend: [...blend] })
      .toEqual({ hex: "#00AA00", finish: "gradient", blend: ["#FF0000", "#0000FF"] });
    expect(run(`document.querySelector("#swatch-list .swatch").getAttribute("style")`))
      .toContain("linear-gradient(100deg,#00AA00,#FF0000,#0000FF)");

    close();
  });

  it("drops its extra colors when it goes back to plain", async () => {
    const { run, close } = await openApp();
    stubMedia(run);
    setBench(run, {
      swatches: [{ id: "sw", brand: "Eryone", material: "PLA", colorName: "Dragon", hex: "#00AA00",
                   finish: "gradient", blend: ["#FF0000", "#0000FF"] }],
    });

    run(`swatchForm(state.swatches[0])`);
    run(`document.querySelector('[data-finish=""]').click()`);
    run(`document.getElementById("w-save").click()`);

    const { hex, finish, blend } = run("state.swatches[0]");
    expect({ hex, finish, blend: [...blend] }).toEqual({ hex: "#00AA00", finish: "", blend: [] });
    /* Nothing over the color: the row is painted exactly as a plain one is. */
    expect(run(`document.querySelector("#swatch-list .swatch").getAttribute("style")`))
      .toMatch(/^background:#00AA00;color:#[0-9A-F]{6}$/);

    close();
  });

  it("becomes plain once its last extra color is removed", async () => {
    const { run, close } = await openApp();
    stubMedia(run);
    setBench(run, {
      swatches: [{ id: "sw", brand: "Eryone", material: "PLA", colorName: "Dragon", hex: "#00AA00",
                   finish: "gradient", blend: ["#FF0000", "#0000FF"] }],
    });
    const removeFirst = () => run(`document.querySelector('[data-blenddel="0"]').click()`);
    const chosen = () => run(`document.querySelector("[data-finish].on").textContent`);

    run(`swatchForm(state.swatches[0])`);

    /* One left is still a gradient, and it is the one that was not removed. */
    removeFirst();
    expect(chosen()).toBe("Gradient");
    expect(run(`document.querySelector('[data-blendcode="0"]').value`)).toBe("#0000FF");

    removeFirst();
    expect(chosen()).toBe("Plain");

    run(`document.getElementById("w-save").click()`);
    expect(run("state.swatches[0].finish")).toBe("");

    close();
  });
});

describe("a silk swatch", () => {
  it("lays its shine over the gradient it is combined with", async () => {
    const { run, close } = await openApp();
    stubMedia(run);
    setBench(run, {
      swatches: [{ id: "sw", brand: "Eryone", material: "PLA", colorName: "Dragon", hex: "#00AA00",
                   finish: "gradient", blend: ["#FF0000"] }],
    });

    run(`swatchForm(state.swatches[0])`);
    run(`document.getElementById("w-silk").click()`);
    run(`document.getElementById("w-save").click()`);

    expect(run("state.swatches[0].silk")).toBe(true);
    /* Shine first: the first background layer is the one on top. */
    expect(run(`document.querySelector("#swatch-list .swatch").getAttribute("style")`))
      .toMatch(/^background:linear-gradient\(.*rgba\(255,255,255.*linear-gradient\(100deg,#00AA00,#FF0000\),#00AA00;/);

    close();
  });
});

describe("a roll of a color with a finish", () => {
  it("is wound in that finish, folded up or laid out", async () => {
    const { run, close } = await openApp();
    setBench(run, {
      swatches: [{ id: "sw", brand: "Eryone", material: "PLA", colorName: "Dragon", hex: "#00AA00",
                   finish: "gradient", blend: ["#FF0000"] }],
      spools: [{ id: "r1", swatchId: "sw", low: false, sealed: false, ordered: false,
                 driedAt: "2026-08-01", since: "2026-08-01", used: 0 }],
      units: [{ id: "ams", kind: "ams", name: "AMS A", slots: ["r1", null, null, null] }],
    });
    const finishes = () => run(`[...document.querySelectorAll("#bench-sections .disc")]
      .map(el => el.style.getPropertyValue("--finish").trim())`);
    const gradient = "linear-gradient(100deg,#00AA00,#FF0000)";

    /* A chip while the unit is collapsed and a card once it is open: two
       separate pieces of markup, and either could forget the finish. */
    run("render()");
    expect([...finishes()]).toEqual([gradient]);

    run(`unit("ams").open = true; render()`);
    expect([...finishes()]).toEqual([gradient]);

    close();
  });
});
