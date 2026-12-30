/** Styles for the menus. They live in the shadow root, so the page never sees them. */
export const CSS = `
:host { color-scheme: dark; }
* { box-sizing: border-box; }
.surface, canvas:not(.tab canvas) { position: absolute; inset: 0; width: 100%; height: 100%; }
.surface { touch-action: none; }
canvas:not(.tab canvas) { pointer-events: none; outline: none; }
.bar { position: absolute; top: 12px; right: 12px; display: flex; gap: 8px; }
.panel {
  position: absolute; inset: 0; margin: auto; width: min(780px, calc(100% - 32px)); height: fit-content;
  max-height: calc(100% - 32px); display: flex; flex-direction: column;
  font: 15px/1.45 ui-monospace, Menlo, Consolas, monospace; color: #f4efff;
}
.tab {
  align-self: flex-start; display: flex; align-items: center; gap: 10px; padding: 8px 20px 8px 12px;
  background: #17132b; border-radius: 12px 12px 0 0; font-size: 20px; font-weight: 700;
}
.tab canvas { width: 40px; height: 40px; image-rendering: pixelated; }
.body {
  background: #17132b; border-radius: 0 12px 12px 12px; padding: 20px; overflow: auto;
  box-shadow: 0 18px 60px rgb(0 0 0 / 0.45); display: grid; gap: 14px;
}
h2 { margin: 0; font-size: 22px; line-height: 1.25; text-wrap: balance; }
p { margin: 0; color: #c9c0e6; }
.list { display: grid; gap: 6px; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); }
.wide { grid-column: 1 / -1; }
button {
  font: inherit; color: inherit; background: #2a2347; border: 2px solid transparent; border-radius: 8px;
  padding: 8px 14px; cursor: pointer; text-align: left;
}
button:hover { background: #3a3162; }
button:focus-visible { outline: none; border-color: #ffd23f; }
.bar button { background: rgb(23 19 43 / 0.88); font: 700 13px ui-monospace, Menlo, Consolas, monospace; color: #f4efff; }
.mode { display: grid; gap: 2px; align-content: start; width: 100%; padding: 10px 14px; }
.mode b { font-size: 16px; }
.mode span { color: #c9c0e6; font-size: 13.5px; }
.mode em { font-style: normal; color: #ffd23f; font-size: 13px; }
.main { background: #ff9a3c; color: #17132b; font-weight: 700; }
.main:hover { background: #ffb164; }
.main:focus-visible { border-color: #fff; }
.main span, .main em { color: #3b2210; font-weight: 400; }
.row { display: flex; flex-wrap: wrap; gap: 8px; }
dl { margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; }
dt { color: #c9c0e6; font-size: 13px; }
dd { margin: 0; font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; }
kbd { font: inherit; color: #ffd23f; }
.keys { font-size: 13.5px; }
@media (max-height: 560px) { .body { padding: 14px; gap: 10px; } }
`;
