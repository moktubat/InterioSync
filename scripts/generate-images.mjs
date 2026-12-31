// Generates the illustrations (covers, design gallery, avatars, logo)
// into public/images. Run: npm run gen:images
// Replace these files with real photos later — keep the same file names.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
  "images",
);
mkdirSync(outDir, { recursive: true });

// Avatar gradients stay inside the palette — a four-step forest ramp, dark
// enough at the bottom stop for the white initials on every variant.
const palettes = [
  ["#365C45", "#20372D"],
  ["#4E7D5E", "#294738"],
  ["#7BA586", "#365C45"],
  ["#294738", "#17291F"],
];

// --- Drawing helpers. Scenes are 800x500; the app crops them to a wide strip,
// --- so the furniture sits between y=130 and y=370.
const r = (x, y, w, h, f, rx = 0, o = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
const c = (x, y, rad, f, o = 1) =>
  `<circle cx="${x}" cy="${y}" r="${rad}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
const p = (d, f, o = 1) =>
  `<path d="${d}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
const l = (d, s, w = 3) =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">${body}</svg>`;
const room = (wall, floor, body) =>
  wrap(
    r(0, 0, 800, 500, wall) +
      r(0, 350, 800, 150, floor) +
      r(0, 344, 800, 8, "#ffffff", 0, 0.55) +
      body,
  );

const plant = (x, y, k = 1, pot = "#c9784f") =>
  `<g transform="translate(${x} ${y}) scale(${k})">` +
  p("M0-40C-10-90-46-96-50-120C-18-120 0-90 0-40Z", "#4f8a63") +
  p("M0-40C8-100 44-108 52-134C16-130-2-96 0-40Z", "#3f7552") +
  p("M0-40C-4-96-12-120 0-150C14-120 8-90 0-40Z", "#62a077") +
  p("M-22-42H22L16 0H-16Z", pot) +
  "</g>";
const pendant = (x, y, f, w = 26) =>
  l(`M${x} 0V${y}`, "#4a4550", 2.5) +
  p(
    `M${x - w} ${y + 26}Q${x - w} ${y} ${x} ${y}Q${x + w} ${y} ${x + w} ${y + 26}Z`,
    f,
  ) +
  c(x, y + 28, 7, "#fff3c9");
const skyWindow = (x, y, w, h, sky = "#bfe0ee", bars = 2) =>
  r(x - 8, y - 8, w + 16, h + 16, "#ffffff", 4) +
  r(x, y, w, h, sky) +
  c(x + w * 0.76, y + h * 0.3, Math.min(w, h) * 0.12, "#fff6d8") +
  [0.08, 0.27, 0.42, 0.62, 0.8]
    .map((t, i) =>
      r(
        x + w * t,
        y + h * [0.55, 0.4, 0.62, 0.48, 0.6][i],
        w * 0.13,
        h * (1 - [0.55, 0.4, 0.62, 0.48, 0.6][i]),
        "#8fb7cb",
      ),
    )
    .join("") +
  Array.from({ length: bars - 1 }, (_, i) =>
    r(x + (w * (i + 1)) / bars - 3, y, 6, h, "#ffffff"),
  ).join("");
const frame = (x, y, w, h, a, b) =>
  r(x, y, w, h, "#ffffff", 2) +
  r(x + 7, y + 7, w - 14, h - 14, a) +
  c(x + w / 2, y + h * 0.42, w * 0.18, b) +
  p(
    `M${x + 7} ${y + h - 7}V${y + h * 0.7}L${x + w * 0.45} ${y + h * 0.52}L${x + w - 7} ${y + h * 0.76}V${y + h - 7}Z`,
    b,
    0.6,
  );
const sofa = (x, y, w, f, d) =>
  r(x, y, w, 72, d, 16) +
  r(x + 18, y + 14, (w - 40) / 2, 56, f, 10) +
  r(x + 22 + (w - 40) / 2, y + 14, (w - 40) / 2, 56, f, 10) +
  r(x + 8, y + 60, w - 16, 38, f, 8) +
  r(x - 14, y + 34, 32, 68, d, 12) +
  r(x + w - 18, y + 34, 32, 68, d, 12) +
  r(x + 6, y + 100, 8, 18, "#6b4a34") +
  r(x + w - 14, y + 100, 8, 18, "#6b4a34");
const floorLamp = (x, y, f) =>
  l(`M${x} ${y}V${y - 170}`, "#4a4550", 4) +
  r(x - 22, y - 4, 44, 6, "#4a4550", 3) +
  p(`M${x - 20} ${y - 212}H${x + 20}L${x + 34} ${y - 164}H${x - 34}Z`, f);

const living = (v) =>
  room(
    v.wall,
    v.floor,
    skyWindow(70, 105, 170, 165) +
      frame(330, 118, 76, 92, v.a, v.b) +
      frame(420, 118, 76, 92, v.b, v.a) +
      p("M180 410L250 372H610L690 410Z", v.rug) +
      sofa(300, 238, 250, v.sofa, v.sofaD) +
      r(318, 262, 42, 38, v.a, 8) +
      r(492, 262, 42, 38, v.b, 8) +
      floorLamp(618, 354, "#f7dfa4") +
      plant(720, 356, 1.05) +
      r(360, 372, 150, 12, "#8a5f3f", 6) +
      r(376, 384, 8, 26, "#6b4a34") +
      r(486, 384, 8, 26, "#6b4a34") +
      r(405, 358, 46, 14, "#ffffff", 3),
  );

const kitchen = (v) =>
  room(
    v.wall,
    v.floor,
    r(60, 120, 170, 92, v.up, 4) +
      l("M145 120V212", "#00000022", 2) +
      r(520, 120, 90, 92, v.up, 4) +
      p("M300 180L330 120H430L460 180Z", "#c8ccd0") +
      r(296, 178, 168, 14, "#a9afb5", 3) +
      r(60, 212, 550, 54, v.tile) +
      Array.from({ length: 13 }, (_, i) =>
        l(`M${60 + i * 44} 212V266`, "#ffffff88", 2),
      ).join("") +
      l("M60 239H610", "#ffffff88", 2) +
      r(46, 264, 580, 14, "#f6f3ee", 3) +
      r(56, 278, 560, 82, v.low) +
      [170, 296, 464].map((x) => l(`M${x} 278V360`, "#00000026", 2)).join("") +
      [140, 260, 494].map((x) => r(x, 290, 22, 5, "#e6c98d", 2)).join("") +
      r(310, 288, 140, 62, "#3a3d42", 5) +
      r(322, 304, 116, 38, "#63686f", 3) +
      r(334, 252, 40, 12, "#3a3d42", 3) +
      r(338, 236, 34, 18, "#d9694a", 4) +
      r(394, 256, 40, 8, "#3a3d42", 3) +
      l("M112 264V240Q112 226 126 226Q138 226 138 238", "#8b9197", 5) +
      r(650, 140, 104, 220, "#d5d9dc", 8) +
      l("M650 226H754", "#00000022", 3) +
      r(662, 188, 6, 28, "#8b9197", 3) +
      r(662, 240, 6, 48, "#8b9197", 3) +
      plant(566, 266, 0.4) +
      pendant(200, 66, v.accent, 22),
  );

const bedroom = (v) =>
  room(
    v.wall,
    v.floor,
    r(200, 128, 400, 214, v.panel, 6) +
      [280, 360, 440, 520]
        .map((x) => l(`M${x} 128V342`, "#00000014", 3))
        .join("") +
      r(262, 194, 276, 110, v.head, 14) +
      r(250, 268, 300, 86, "#ffffff", 12) +
      r(280, 238, 104, 46, "#fdfaf5", 12) +
      r(416, 238, 104, 46, "#fdfaf5", 12) +
      r(246, 296, 308, 70, v.cover, 12) +
      r(246, 296, 308, 20, v.throw, 8) +
      r(258, 364, 10, 16, "#6b4a34") +
      r(532, 364, 10, 16, "#6b4a34") +
      [
        [178, 0],
        [566, 0],
      ]
        .map(
          ([x]) =>
            r(x, 304, 60, 58, "#a8764f", 5) +
            r(x + 22, 324, 16, 4, "#e6c98d", 2) +
            r(x + 27, 276, 6, 28, "#4a4550") +
            p(
              `M${x + 14} 278L${x + 20} 248H${x + 40}L${x + 46} 278Z`,
              "#f7dfa4",
            ),
        )
        .join("") +
      skyWindow(40, 120, 110, 176, "#cfe6ee", 2) +
      r(20, 104, 26, 250, v.throw, 0, 0.85) +
      r(146, 104, 26, 250, v.throw, 0, 0.85) +
      plant(710, 360, 1.05),
  );

const villa = () =>
  wrap(
    r(0, 0, 800, 500, "#cfe7f2") +
      c(660, 120, 34, "#fff3cf") +
      r(0, 356, 800, 144, "#8fbb84") +
      p("M0 356C60 300 110 310 150 356Z", "#6fa36b") +
      p("M640 356C690 290 760 296 800 340V356Z", "#6fa36b") +
      r(190, 210, 400, 148, "#fbf8f2") +
      r(170, 196, 440, 16, "#6b4a34", 2) +
      r(270, 120, 250, 78, "#efe7da") +
      r(250, 106, 290, 16, "#6b4a34", 2) +
      r(292, 136, 90, 52, "#8fc3da") +
      r(404, 136, 90, 52, "#8fc3da") +
      l("M337 136V188M449 136V188", "#ffffff", 4) +
      r(214, 232, 130, 100, "#8fc3da") +
      l("M279 232V332", "#ffffff", 5) +
      r(372, 236, 62, 122, "#a8683d", 2) +
      c(424, 300, 4, "#f3d79a") +
      r(460, 232, 110, 76, "#8fc3da") +
      l("M515 232V308", "#ffffff", 5) +
      r(190, 332, 160, 26, "#d9cdb8") +
      p("M372 358H434L480 500H330Z", "#e2d8c6") +
      r(96, 268, 12, 90, "#7b5a40") +
      c(102, 240, 44, "#4f8a63") +
      c(74, 262, 28, "#5d9a71") +
      r(694, 262, 12, 96, "#7b5a40") +
      c(700, 232, 48, "#4f8a63") +
      c(728, 258, 28, "#5d9a71") +
      [220, 260, 300, 480, 520, 560]
        .map((x) => c(x, 356, 16, "#4f8a63"))
        .join(""),
  );

const desk = (x, a) =>
  r(x, 290, 178, 10, "#c79a6b", 3) +
  r(x + 8, 300, 7, 58, "#4a4f57") +
  r(x + 163, 300, 7, 58, "#4a4f57") +
  r(x + 54, 232, 74, 46, "#2f343b", 4) +
  r(x + 59, 237, 64, 36, "#9ed0e6", 2) +
  r(x + 87, 278, 8, 12, "#2f343b") +
  r(x + 70, 262, 44, 46, a, 10) +
  r(x + 64, 306, 56, 12, a, 6) +
  r(x + 89, 318, 6, 26, "#4a4f57") +
  l(`M${x + 72} 352L${x + 92} 342L${x + 112} 352`, "#4a4f57", 5) +
  r(x + 146, 276, 16, 14, "#ffffff", 2);
const office = (v) =>
  room(
    v.wall,
    v.floor,
    skyWindow(50, 112, 420, 130, "#bfe0ee", 4) +
      r(530, 112, 220, 246, "#d9eef2") +
      l("M530 112H750V358M530 112V358M640 112V358", "#4a4f57", 5) +
      r(560, 280, 160, 10, "#8a5f3f", 3) +
      r(636, 290, 8, 60, "#4a4f57") +
      r(560, 160, 60, 40, "#2f343b", 3) +
      r(566, 252, 28, 46, v.a, 8) +
      r(684, 252, 28, 46, v.a, 8) +
      [150, 260, 370]
        .map(
          (x) =>
            l(`M${x} 0V84`, "#4a4f57", 2) + r(x - 44, 84, 88, 9, "#fff3c9", 4),
        )
        .join("") +
      desk(56, v.a) +
      desk(276, v.b) +
      plant(500, 358, 0.75, "#ffffff"),
  );

const stool = (x, f) =>
  r(x - 16, 306, 32, 9, f, 4) +
  l(`M${x - 10} 315L${x - 15} 360M${x + 10} 315L${x + 15} 360`, "#4a3a30", 4);
const cafe = (v) =>
  room(
    v.wall,
    v.floor,
    r(40, 118, 250, 104, "#3b3a3c", 6) +
      [138, 156, 174, 192]
        .map((y, i) => r(60, y, [120, 150, 100, 136][i], 5, "#ffffff", 2, 0.75))
        .join("") +
      c(248, 168, 20, "#ffffff", 0.25) +
      r(30, 268, 280, 92, v.a, 4) +
      [80, 130, 180, 230, 280]
        .map((x) => l(`M${x} 278V360`, "#00000022", 3))
        .join("") +
      r(20, 256, 300, 14, "#e9d3b0", 4) +
      r(48, 208, 74, 48, "#c8ccd0", 5) +
      r(58, 222, 54, 12, "#4a4550", 2) +
      r(150, 236, 14, 20, "#ffffff", 3) +
      r(172, 236, 14, 20, "#ffffff", 3) +
      r(214, 222, 80, 34, "#d9eef2", 4) +
      r(224, 242, 18, 10, "#d99a55", 4) +
      r(250, 242, 18, 10, "#b8683f", 4) +
      skyWindow(400, 118, 330, 130, "#c9e4ec", 3) +
      [400, 520, 640].map((x) => pendant(x + 40, 92, v.b, 24)).join("") +
      [
        [452, 0],
        [630, 0],
      ]
        .map(
          ([x]) =>
            r(x - 50, 282, 100, 9, "#8a5f3f", 4) +
            r(x - 4, 291, 8, 64, "#4a3a30") +
            r(x - 24, 353, 48, 7, "#4a3a30", 3) +
            r(x - 10, 268, 18, 14, "#ffffff", 3),
        )
        .join("") +
      stool(382, v.a) +
      stool(522, v.a) +
      stool(560, v.a) +
      stool(700, v.a) +
      plant(760, 360, 0.8),
  );

const penthouse = () =>
  room(
    "#3d3553",
    "#8d7a68",
    r(60, 60, 680, 276, "#2a2f55") +
      c(610, 120, 26, "#fbeec4") +
      [
        [70, 200, 60],
        [140, 160, 50],
        [200, 220, 70],
        [280, 180, 46],
        [336, 240, 80],
        [430, 170, 54],
        [494, 210, 60],
        [566, 190, 50],
        [626, 230, 60],
        [692, 176, 46],
      ]
        .map(
          ([x, y, w]) =>
            r(x, y, w, 336 - y, "#3f4a7d") +
            [0, 1, 2, 3]
              .map((k) =>
                r(
                  x + 8 + (k % 2) * 18,
                  y + 12 + k * 18,
                  8,
                  9,
                  "#f6d48a",
                  1,
                  0.85,
                ),
              )
              .join(""),
        )
        .join("") +
      l(
        "M60 60V336M230 60V336M400 60V336M570 60V336M740 60V336",
        "#1d1a2b",
        7,
      ) +
      sofa(250, 238, 300, "#e7dccb", "#cdbda6") +
      r(270, 262, 44, 38, "#b98a3c", 8) +
      p("M180 412L250 376H590L660 412Z", "#d9cbb7") +
      r(330, 374, 150, 12, "#f3efe8", 5) +
      r(398, 386, 14, 24, "#b98a3c") +
      floorLamp(640, 356, "#f7dfa4") +
      plant(140, 360, 1, "#f3efe8"),
  );

const bathroom = () =>
  room(
    "#dcebea",
    "#b9c6c6",
    Array.from({ length: 14 }, (_, i) =>
      l(`M${i * 60} 0V344`, "#ffffff", 2),
    ).join("") +
      [70, 130, 190, 250, 310]
        .map((y) => l(`M0 ${y}H800`, "#ffffff", 2))
        .join("") +
      c(200, 172, 52, "#ffffff") +
      c(200, 172, 45, "#a9d3dd") +
      r(96, 268, 210, 12, "#f6f3ee", 3) +
      r(104, 280, 194, 74, "#a8764f", 3) +
      l("M201 280V354", "#00000026", 2) +
      p("M152 244H248Q244 268 222 268H178Q156 268 152 244Z", "#ffffff") +
      l("M200 244V226Q200 218 212 218", "#8b9197", 5) +
      p("M400 270H680Q676 350 636 350H444Q404 350 400 270Z", "#ffffff") +
      r(388, 260, 304, 14, "#ffffff", 7) +
      l("M430 260V206Q430 196 444 196H456", "#8b9197", 6) +
      r(560, 250, 70, 40, "#e0a27f", 4) +
      r(480, 120, 150, 12, "#a8764f", 3) +
      r(500, 92, 22, 28, "#5fa3a3", 4) +
      r(532, 98, 18, 22, "#e0a27f", 4) +
      plant(596, 120, 0.42) +
      plant(740, 356, 0.9),
  );

const clinic = () =>
  room(
    "#e6f1f3",
    "#cdd9dc",
    r(60, 118, 200, 90, "#ffffff", 6) +
      p(
        "M160 136C146 126 126 132 128 154C130 172 138 194 146 194C154 194 154 176 160 176C166 176 166 194 174 194C182 194 190 172 192 154C194 132 174 126 160 136Z",
        "#5fa9b5",
      ) +
      r(50, 262, 230, 96, "#ffffff", 8) +
      r(50, 262, 230, 14, "#c79a6b", 4) +
      r(50, 316, 230, 8, "#5fa9b5") +
      r(100, 226, 62, 36, "#2f343b", 4) +
      r(105, 231, 52, 26, "#9ed0e6", 2) +
      r(320, 112, 6, 246, "#a9b9bd") +
      skyWindow(620, 118, 130, 120) +
      l("M440 0V96L520 138", "#8b9197", 6) +
      p("M496 122L556 134L548 160L488 148Z", "#ffffff") +
      p("M494 146L546 157L542 163L490 152Z", "#fff3c9") +
      p(
        "M400 212Q414 200 426 214L470 276H578Q592 276 592 288Q592 298 578 298H458Q446 298 440 288L396 226Z",
        "#5fa9b5",
      ) +
      r(486, 298, 26, 42, "#a9b9bd") +
      r(450, 340, 100, 14, "#8b9197", 6) +
      l("M420 290H380V252", "#8b9197", 5) +
      r(352, 244, 50, 9, "#ffffff", 3) +
      r(640, 280, 100, 76, "#ffffff", 5) +
      l("M640 305H740M640 330H740", "#cdd9dc", 3),
  );

const plan = () =>
  wrap(
    r(0, 0, 800, 500, "#f4f1ea") +
      Array.from({ length: 27 }, (_, i) =>
        l(`M${i * 30} 0V500`, "#e4dfd3", 1),
      ).join("") +
      Array.from({ length: 17 }, (_, i) =>
        l(`M0 ${i * 30}H800`, "#e4dfd3", 1),
      ).join("") +
      r(130, 90, 540, 320, "#ffffff") +
      l(
        "M130 90H670V410H470M410 410H130V90M390 90V200M390 250V410M130 250H250M300 250H390M390 250H500M560 250H670",
        "#20372D",
        9,
      ) +
      l("M410 410A60 60 0 0 1 470 350V410", "#4E7D5E", 2) +
      l("M250 250A50 50 0 0 1 300 200V250", "#4E7D5E", 2) +
      r(160, 112, 110, 88, "#D3E5D7", 6) +
      r(168, 118, 42, 26, "#ffffff", 5) +
      r(218, 118, 42, 26, "#ffffff", 5) +
      r(340, 104, 38, 84, "#e9d3b0", 3) +
      r(150, 280, 40, 104, "#ACCBB3", 8) +
      r(150, 280, 150, 36, "#ACCBB3", 8) +
      r(222, 336, 70, 36, "#e9d3b0", 5) +
      r(410, 106, 240, 32, "#e9d3b0", 3) +
      c(470, 122, 8, "#ffffff") +
      c(494, 122, 8, "#ffffff") +
      r(580, 112, 40, 20, "#bfe0ee", 4) +
      r(470, 300, 120, 56, "#e9d3b0", 8) +
      [490, 530, 570]
        .map(
          (x) =>
            r(x - 13, 280, 26, 14, "#ACCBB3", 5) +
            r(x - 13, 362, 26, 14, "#ACCBB3", 5),
        )
        .join("") +
      l("M130 440H670M130 432V448M390 432V448M670 432V448", "#77716a", 2),
  );

const electrical = () =>
  wrap(
    r(0, 0, 800, 500, "#23345c") +
      Array.from({ length: 27 }, (_, i) =>
        l(`M${i * 30} 0V500`, "#2d416e", 1),
      ).join("") +
      Array.from({ length: 17 }, (_, i) =>
        l(`M0 ${i * 30}H800`, "#2d416e", 1),
      ).join("") +
      l(
        "M120 90H680V410H120ZM410 90V230M410 290V410M120 250H280M340 250H410",
        "#ffffff",
        6,
      ) +
      l(
        "M200 170C260 120 300 220 330 170S480 150 540 170M200 330C260 370 300 300 330 330S480 350 540 330M540 170V330M640 250H540",
        "#f6d48a",
        3,
      ) +
      [
        [200, 170],
        [330, 170],
        [540, 170],
        [200, 330],
        [330, 330],
        [540, 330],
      ]
        .map(
          ([x, y]) =>
            c(x, y, 17, "#23345c") +
            `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="#f6d48a" stroke-width="3"/>` +
            l(
              `M${x - 11} ${y - 11}L${x + 11} ${y + 11}M${x + 11} ${y - 11}L${x - 11} ${y + 11}`,
              "#f6d48a",
              2,
            ),
        )
        .join("") +
      r(634, 226, 26, 48, "#f6d48a", 3) +
      p("M649 232L640 252H647L644 268L655 247H648Z", "#23345c"),
  );

const moodboard = () =>
  wrap(
    r(0, 0, 800, 500, "#efe9df") +
      r(110, 100, 210, 170, "#d8b48a") +
      [0, 1, 2, 3, 4, 5]
        .map((i) =>
          l(
            `M110 ${118 + i * 28}C170 ${104 + i * 28} 250 ${136 + i * 28} 320 ${116 + i * 28}`,
            "#b98d60",
            2.5,
          ),
        )
        .join("") +
      r(340, 84, 150, 130, "#f8f5f0") +
      l(
        "M350 200C390 160 380 130 430 120S470 100 484 88M360 100C390 120 400 170 480 190",
        "#c9c3bb",
        3,
      ) +
      r(340, 232, 150, 150, "#a9b99a") +
      Array.from({ length: 10 }, (_, i) =>
        l(`M${340 + i * 16} 232V382`, "#97a888", 2),
      ).join("") +
      r(110, 290, 96, 96, "#e7ddcf") +
      r(224, 290, 96, 96, "#c9784f") +
      r(512, 100, 180, 200, "#ffffff", 3) +
      r(524, 112, 156, 150, "#dfe7dc") +
      r(560, 190, 86, 30, "#8f9f80", 8) +
      r(550, 206, 106, 26, "#a9b99a", 8) +
      r(558, 232, 6, 12, "#6b4a34") +
      r(642, 232, 6, 12, "#6b4a34") +
      [
        ["#5b6b52", 536],
        ["#a9b99a", 580],
        ["#d8b48a", 624],
        ["#c9784f", 668],
      ]
        .map(([f, x]) => c(x, 344, 20, f))
        .join("") +
      c(130, 112, 7, "#d9694a") +
      c(415, 92, 7, "#4E7D5E") +
      c(602, 106, 7, "#d9694a"),
  );

const images = {
  "cover-living.webp": living({
    wall: "#efe4d6",
    floor: "#c79a6b",
    a: "#d9a24c",
    b: "#5f8f86",
    rug: "#f5ede1",
    sofa: "#4f7f78",
    sofaD: "#3f6a64",
  }),
  "cover-kitchen.webp": kitchen({
    wall: "#e9efe6",
    floor: "#cdb79a",
    up: "#ffffff",
    low: "#5d8069",
    tile: "#cfdccb",
    accent: "#d9a24c",
  }),
  "cover-bedroom.webp": bedroom({
    wall: "#eadfdb",
    floor: "#c49a78",
    panel: "#dcc7bf",
    head: "#a9685c",
    cover: "#c98578",
    throw: "#8d5349",
  }),
  "cover-villa.webp": villa(),
  "cover-office.webp": office({
    wall: "#e8ecef",
    floor: "#aeb8bf",
    a: "#3f7fa6",
    b: "#e08a4a",
  }),
  "cover-cafe.webp": cafe({
    wall: "#f0d9b8",
    floor: "#b98a63",
    a: "#b5523b",
    b: "#e0a93f",
  }),
  "cover-penthouse.webp": penthouse(),
  "cover-bathroom.webp": bathroom(),
  "cover-clinic.webp": clinic(),
  "design-2d-plan.webp": plan(),
  "design-2d-elevation.webp": electrical(),
  "design-3d-living.webp": living({
    wall: "#dfe6ea",
    floor: "#b99a7c",
    a: "#c9784f",
    b: "#8aa0b5",
    rug: "#eef1f3",
    sofa: "#e3d9cb",
    sofaD: "#c9bba6",
  }),
  "design-3d-kitchen.webp": kitchen({
    wall: "#f1e8da",
    floor: "#d9ccb8",
    up: "#fbf7ef",
    low: "#a8683d",
    tile: "#e6d8c3",
    accent: "#3a3d42",
  }),
  "design-3d-bedroom.webp": bedroom({
    wall: "#d9dce6",
    floor: "#a99686",
    panel: "#c3c7d8",
    head: "#4c5478",
    cover: "#6b749c",
    throw: "#c79f55",
  }),
  "design-3d-office.webp": office({
    wall: "#f0ece4",
    floor: "#c2b7a6",
    a: "#5d8069",
    b: "#5d8069",
  }),
  "design-3d-cafe.webp": cafe({
    wall: "#dfe5da",
    floor: "#a98b6d",
    a: "#4f7358",
    b: "#c9784f",
  }),
  "design-moodboard.webp": moodboard(),
};
for (const [name, content] of Object.entries(images))
  writeFileSync(join(outDir, name), content);

// Avatars: colored circles with initials
const names = [
  "MJ",
  "TR",
  "SH",
  "NE",
  "RH",
  "SA",
  "JI",
  "FH",
  "MC",
  "IS",
  "RA",
  "KH",
  "DM",
  "AB",
  "PK",
  "NC",
  "NJ",
  "FK",
  "SC",
  "XT",
];
names.forEach((ini, idx) => {
  const n = idx + 1;
  const [c1, c2] = palettes[idx % palettes.length];
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="120" height="120" rx="60" fill="url(#g)"/>
  <text x="60" y="72" text-anchor="middle" font-family="Segoe UI, Arial" font-size="34" font-weight="bold" fill="#fff">${ini}</text>
</svg>`;
  writeFileSync(join(outDir, `av-${n}.svg`), s);
});
// Client avatars (c1..c8)
["TA", "FC", "NW", "NJ", "FK", "SC", "SD", "AL"].forEach((ini, idx) => {
  const [c1, c2] = palettes[(idx + 3) % palettes.length];
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="120" height="120" rx="60" fill="url(#g)"/>
  <text x="60" y="72" text-anchor="middle" font-family="Segoe UI, Arial" font-size="34" font-weight="bold" fill="#fff">${ini}</text>
</svg>`;
  writeFileSync(join(outDir, `av-c${idx + 1}.svg`), s);
});

// Logo: simple InterioSync mark
writeFileSync(
  join(outDir, "logo.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#20372D"/>
  <path d="M20 44V20h6v24h-6zm12 0V20h5l7 13V20h6v24h-5l-7-13v13h-6z" fill="#fff"/>
  <circle cx="50" cy="16" r="5" fill="#C3EB6A"/>
</svg>`,
);

console.log(
  `Generated ${Object.keys(images).length + names.length + 8 + 1} images in ${outDir}`,
);
