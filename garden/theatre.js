// The menu is cut at display resolution. Each rank of hills is one paper layer.
export function theatre() {
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const cut = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
 ${cut("M0 0 Q6 -35 43 -27 C53 -79 112 -72 128 -46 Q174 -107 218 -33 Q259 -42 273 -11 Q311 -14 316 0Z", "#c5d6df")}
 ${cut("M-5 -7 Q15 -42 49 -32 C60 -76 115 -88 143 -46 Q175 -107 219 -41 Q245 -44 265 -17 Q300 -22 311 -7Z", "#fff4df")}
 ${cut("M57 -25 Q92 -57 122 -32 C153 -47 184 -43 202 -25 Z", "#ffe6c5")}</g>`;
  const turret = (
    x,
    y,
    s,
    roof,
    flag,
  ) => `<g transform="translate(${x} ${y}) scale(${s})">
 <rect x="-24" y="-104" width="48" height="165" fill="#ffdfac"/>
 <rect x="5" y="-104" width="19" height="166" fill="#cf8474"/>
 <rect x="-28" y="-98" width="56" height="9" fill="#90556a"/>
 <rect x="-27" y="-92" width="54" height="4" fill="#ffb350"/>
 ${repeat(3, (i) => `<path d="M${-19 + 14 * i} -58v-14q5 -14 10 0v14Z" fill="#353255"/><rect x="${-17 + 14 * i}" y="-70" width="4" height="10" fill="#ffb83f"/>`)}
 <path d="M0 -189V-94" stroke="#562f49" stroke-width="3"/>
 ${flag ? cut("M0 -186C21 -194 31 -176 65 -182L48 -173L60 -161C33 -153 20 -176 0 -165Z", "#de3357") : ""}
 ${cut("M-35 -97Q-12 -121 0 -169Q9 -126 35 -97Z", roof)}
 ${cut("M-35 -97Q-12 -121 0 -169L-5 -97Z", "#fff6b64d")}
 <circle cy="-169" r="4" fill="#ffc441"/>
 ${repeat(2, (i) => `<path d="M-24 ${-46 + 9 * i}H24" stroke="#b05b4f" stroke-width="3"/>`)}
 </g>`;
  const ridge = (j, y, col) =>
    `<g class="ridge">${cut("M-50 920 " + repeat(45, (i) => "L" + (i * 24 - 40) + " " + (y + Math.sin(i * 0.41 + j) * 42 + 28 * Math.cos(i * 2.3 + j * 2))) + "V920Z", col)}</g>`;
  const forest = (y, c, s) =>
    `<g transform="translate(0 ${y}) scale(1 ${s})">${repeat(78, (i) => `<path transform="translate(${i * 13} ${19 * Math.sin(i * 0.3) + 8 * Math.sin(i * 3)}) scale(${0.46 + 0.63 * (0.5 + 0.5 * Math.sin(271 * i))})" d="M-19 28L-8 4H-14L-5 -17H-9L0 -59L10 -17H6L16 4H10L20 28Z" fill="${c}"/>`)}</g>`;
  return `<svg class="panorama" viewBox="0 0 900 900" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="bluehour" x2="0" y2="1"><stop stop-color="#228fbd"/><stop offset=".32" stop-color="#85dbe3"/><stop offset=".56" stop-color="#ffedbd"/></linearGradient>
 <linearGradient id="evening" x2="0" y2="1"><stop stop-color="#282359"/><stop offset=".37" stop-color="#935999"/><stop offset=".58" stop-color="#ff916b"/></linearGradient></defs>
 <rect width="900" height="900" fill="url(#bluehour)"/>
 <g class="dusk"><rect width="900" height="900" fill="url(#evening)"/>${repeat(75, (i) => `<circle cx="${(i * 173) % 900}" cy="${(i * 137) % 390}" r="${1 + (i % 3) * 0.62}" fill="#ffe8bd"/>`)}</g>
 <g class="cloudbank">${cloud(338, 214, 0.95) + cloud(-60, 112, 1.36) + cloud(722, 278, 0.96) + cloud(90, 314, 0.61)}</g>
 <g class="swallows">${repeat(5, (i) => `<path d="M0 0Q12 -6 21 4Q28 -8 44 -6Q28 -4 22 10Q14 2 0 0" fill="#3a5273" transform="translate(${380 + i * 44} ${105 + 23 * Math.sin(i)}) scale(${0.48 + i * 0.088})"/>`)}</g>
 <g class="landscape">
 ${ridge(1, 437, "#aab6d1") + ridge(2, 498, "#738eb8") + ridge(3, 548, "#4d6893")}
 <g class="keep">${turret(695, 489, 1.48, "#263a71", true) + turret(794, 481, 0.87, "#246d8b", true) + turret(604, 487, 0.92, "#1c577b", false)}
 <rect x="582" y="446" width="255" height="94" fill="#e59d7d"/>
 ${repeat(14, (i) => `<rect x="${583 + 18 * i}" y="438" width="11" height="22" fill="#f6c798"/>`)}
 ${turret(550, 534, 0.89, "#bb3e50", true) + turret(641, 524, 1.05, "#376f80", false) + turret(746, 510, 1.1, "#3c457b", false) + turret(836, 540, 0.81, "#ab3956", true)}
 <path d="M666 529V485Q687 446 708 485V529Z" fill="#48355c"/></g>
 ${cut("M-10 671 Q218 631 385 567 T900 502 V920H-10Z", "#34666b")}
 ${forest(588, "#235761", 1.12)}
 ${cut("M-10 704 Q127 643 275 668 Q480 692 630 589 Q750 532 930 579 V920H-10Z", "#689559")}
 ${cut("M-20 552Q270 522 570 703T960 654V920H-20Z", "#97ae47")}
 <g transform="translate(195 629) rotate(-4)">
 ${repeat(9, (i) => `<path d="M${i * 61} 150V0h62v150h-8V48q-23 -51 -46 0v102Z" fill="#f7ca92"/><rect x="${i * 61}" y="-8" width="62" height="11" fill="#904459"/>`)}
 </g>
 ${forest(744, "#14565c", 1.77)}
 ${cut("M-10 782Q198 650 459 728T950 654V960H-10Z", "#417849")}
 ${cut("M-10 731Q280 863 601 769T940 719V930H-10Z", "#254e4e")}
 </g></svg>
 <button id="day" title="Change the hour" aria-label="Change the hour" aria-pressed="false"></button>`;
}
