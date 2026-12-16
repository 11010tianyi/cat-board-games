import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gameTest } from "../src/main.ts";
import { captureKeys, landingKeys, motionClassName } from "../src/motion.ts";

test("landing keys follow real piece arrivals and ignore quiet states", () => {
  const empty = { board: [null, null, null] };
  assert.deepEqual(landingKeys("gomoku", empty, { board: ["black", null, "white"] }), ["0,0", "0,2"]);
  assert.deepEqual(landingKeys("go", empty, empty), []);
  assert.deepEqual(
    landingKeys(
      "xiangqi",
      { pieces: [{ id: "rook", row: 0, col: 0 }, { id: "pawn", row: 6, col: 0 }] },
      { pieces: [{ id: "rook", row: 0, col: 4 }, { id: "pawn", row: 6, col: 0 }] },
    ),
    ["0,4"],
  );
  assert.deepEqual(
    landingKeys("jump", { pieces: { "2,2": "black", "6,2": "white" } }, { pieces: { "3,2": "black", "6,2": "white" } }),
    ["3,2"],
  );
  assert.deepEqual(
    landingKeys("reversi", { board: [null, null, null, null] }, { board: ["black", null, "white", null] }),
    ["0,0", "0,2"],
  );
  assert.deepEqual(
    landingKeys("jungle", { pieces: [{ id: "lion", row: 0, col: 0 }] }, { pieces: [{ id: "lion", row: 1, col: 0 }] }),
    ["1,0"],
  );
  assert.deepEqual(
    landingKeys(
      "chess",
      { game: { board: [null, { type: "p", side: "white" }, null] } },
      { game: { board: [{ type: "p", side: "white" }, null, null] } },
    ),
    ["0,0"],
  );
  assert.equal(motionClassName(false, { lands: [], result: null, shell: null, reject: false }), "app-shell");
  assert.deepEqual(
    captureKeys("go", { board: ["black", "white", null] }, { board: ["black", null, null] }),
    ["0,1"],
  );
  assert.deepEqual(
    captureKeys(
      "xiangqi",
      { pieces: [{ id: "rook", row: 0, col: 0 }, { id: "pawn", row: 6, col: 0 }] },
      { pieces: [{ id: "rook", row: 0, col: 4 }] },
    ),
    ["6,0"],
  );
  assert.deepEqual(captureKeys("jump", { pieces: { "2,2": "black" } }, { pieces: { "3,2": "black" } }), ["2,2"]);
  assert.deepEqual(captureKeys("gomoku", { board: [null] }, { board: ["black"] }), []);
  assert.equal(
    motionClassName(true, { lands: ["7,7"], result: "win", shell: "enter", reject: false }),
    "app-shell is-immersive motion-enter motion-win motion-land",
  );
});

test("a placed cat springs once, a refused click nudges, and the shell enters and leaves", () => {
  gameTest.resetShell();
  gameTest.playAction("gomokuMode:local");
  gameTest.playCell(7, 7);
  const landed = gameTest.shellHtml();
  assert.equal(landed.match(/is-landing/g)?.length, 1);
  assert.match(landed, /is-ripple/);
  assert.match(landed, /fx-spark/);
  assert.match(landed, /paperGlow/);
  assert.match(landed, /lantern-sky/);
  assert.match(landed, /motion-land/);
  assert.match(landed, /is-live/);
  assert.doesNotMatch(landed, /motion-reject/);

  gameTest.selectGame("gomoku");
  assert.doesNotMatch(gameTest.shellHtml(), /is-landing/);

  gameTest.playCell(7, 7);
  const refused = gameTest.shellHtml();
  assert.match(refused, /motion-reject/);
  assert.doesNotMatch(refused, /is-landing/);

  gameTest.useGame("xiangqi");
  gameTest.playCell(6, 0);
  assert.doesNotMatch(gameTest.shellHtml(), /motion-reject|is-landing/);
  gameTest.playCell(1, 1);
  assert.match(gameTest.shellHtml(), /motion-reject/);

  gameTest.useGame("chess");
  gameTest.playAction("chessMode:local");
  gameTest.playCell(6, 4);
  gameTest.playCell(4, 4);
  const chess = gameTest.shellHtml();
  assert.match(chess, /chess-svg/);
  assert.equal(chess.match(/is-landing/g)?.length, 1);
  assert.match(chess, /capture-ghost/);
  assert.match(chess, /chessGlow/);

  gameTest.useGame("reversi");
  gameTest.playAction("reversiMode:local");
  gameTest.playCell(2, 3);
  const reversi = gameTest.shellHtml();
  assert.match(reversi, /reversi-svg/);
  assert.equal(reversi.match(/is-landing/g)?.length, 1);
  assert.match(reversi, /capture-ghost/);
  assert.match(reversi, /feltGlow/);

  gameTest.useGame("gomoku");
  gameTest.patch("gomoku", (state) => {
    state.mode = "local";
    state.turn = "black";
    for (let col = 0; col < 4; col += 1) {
      state.board[col] = "black";
      state.moves += 1;
    }
  });
  gameTest.playCell(0, 4);
  const win = gameTest.shellHtml();
  assert.match(win, /motion-win/);
  assert.match(win, /result-bloom/);
  assert.match(win, /is-landing/);

  gameTest.setImmersive(true);
  assert.match(gameTest.shellHtml(), /motion-enter/);
  assert.match(gameTest.shellHtml(), /is-immersive/);
  gameTest.selectGame("go");
  assert.match(gameTest.shellHtml(), /motion-switch/);
  assert.match(gameTest.shellHtml(), /is-immersive/);
  assert.equal(gameTest.pressEscape(), true);
  const left = gameTest.shellHtml();
  assert.match(left, /motion-exit/);
  assert.doesNotMatch(left, /is-immersive/);

  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /@keyframes piece-spring/);
  assert.match(css, /@keyframes glass-rise/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /backdrop-filter: blur\(22px\)/);
});
