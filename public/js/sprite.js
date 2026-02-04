// 16x16 pixel-art sprites defined as string grids
// Each character maps to a color in the palette

const SPRITE_DATA = {
  orchestrator: [
    // Frame 0
    [
      "................",
      "......HHHH......",
      ".....HHHHHH.....",
      "....HSSSSSH.....",
      "....SEEEESH.....",
      "....SEEEESH.....",
      "....SSMMSS......",
      ".....SSSS.......",
      "....CCCCCC......",
      "...CCCCCCCC.....",
      "...CCCCCCCC.....",
      "...CC.CC.CC.....",
      "....CCCCCC......",
      "....LL..LL......",
      "....LL..LL......",
      "...BBB..BBB.....",
    ],
    // Frame 1 (bob up 1px)
    [
      "................",
      "................",
      "......HHHH......",
      ".....HHHHHH.....",
      "....HSSSSSH.....",
      "....SEEEESH.....",
      "....SEEEESH.....",
      "....SSMMSS......",
      ".....SSSS.......",
      "....CCCCCC......",
      "...CCCCCCCC.....",
      "...CCCCCCCC.....",
      "...CC.CC.CC.....",
      "....CCCCCC......",
      "....LL..LL......",
      "...BBB..BBB.....",
    ],
  ],
  worker: [
    // Frame 0
    [
      "................",
      "......HHHH......",
      ".....HHHHHH.....",
      "....HSSSSSH.....",
      "....SEEEESH.....",
      "....SEEEESH.....",
      "....SSMMSS......",
      ".....SSSS.......",
      "....CCCCCC......",
      "...CCCCCCCC.....",
      "...CCCCCCCC.....",
      "...CC.CC.CC.....",
      "....CCCCCC......",
      "....LL..LL......",
      "....LL..LL......",
      "...BBB..BBB.....",
    ],
    // Frame 1
    [
      "................",
      "................",
      "......HHHH......",
      ".....HHHHHH.....",
      "....HSSSSSH.....",
      "....SEEEESH.....",
      "....SEEEESH.....",
      "....SSMMSS......",
      ".....SSSS.......",
      "....CCCCCC......",
      "...CCCCCCCC.....",
      "...CCCCCCCC.....",
      "...CC.CC.CC.....",
      "....CCCCCC......",
      "....LL..LL......",
      "...BBB..BBB.....",
    ],
  ],
};

// Color palettes per role
const PALETTES = {
  orchestrator: {
    H: "#6c5ce7", // hat/hair — purple
    S: "#ffeaa7", // skin
    E: "#2d3436", // eyes
    M: "#e17055", // mouth
    C: "#6c5ce7", // coat — purple
    L: "#2d3436", // legs
    B: "#636e72", // boots
  },
  // Workers get unique palettes
  worker_0: {
    H: "#00cec9", S: "#ffeaa7", E: "#2d3436", M: "#e17055",
    C: "#00b894", L: "#2d3436", B: "#636e72",
  },
  worker_1: {
    H: "#fdcb6e", S: "#ffeaa7", E: "#2d3436", M: "#e17055",
    C: "#e17055", L: "#2d3436", B: "#636e72",
  },
  worker_2: {
    H: "#74b9ff", S: "#ffeaa7", E: "#2d3436", M: "#e17055",
    C: "#0984e3", L: "#2d3436", B: "#636e72",
  },
  worker_3: {
    H: "#ff7675", S: "#ffeaa7", E: "#2d3436", M: "#e17055",
    C: "#d63031", L: "#2d3436", B: "#636e72",
  },
  worker_4: {
    H: "#a29bfe", S: "#ffeaa7", E: "#2d3436", M: "#e17055",
    C: "#6c5ce7", L: "#2d3436", B: "#636e72",
  },
  worker_5: {
    H: "#55efc4", S: "#ffeaa7", E: "#2d3436", M: "#e17055",
    C: "#00b894", L: "#2d3436", B: "#636e72",
  },
};

const cache = new Map();

export class SpriteGenerator {
  static generate(role, workerIndex = 0) {
    const key = `${role}_${workerIndex}`;
    if (cache.has(key)) return cache.get(key);

    const type = role === "orchestrator" ? "orchestrator" : "worker";
    const paletteName =
      role === "orchestrator" ? "orchestrator" : `worker_${workerIndex % 6}`;
    const palette = PALETTES[paletteName];
    const frames = SPRITE_DATA[type];

    const rendered = frames.map((frame) => {
      const size = 48; // 16 * 3
      const canvas = new OffscreenCanvas(size, size);
      const ctx = canvas.getContext("2d");
      const px = 3;

      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const ch = frame[y][x];
          if (ch === ".") continue;
          ctx.fillStyle = palette[ch] ?? "#fff";
          ctx.fillRect(x * px, y * px, px, px);
        }
      }

      return canvas;
    });

    cache.set(key, rendered);
    return rendered;
  }
}
