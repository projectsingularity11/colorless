// A little paper theater before the playable scene. Three illustrations,
// no video, downloaded assets, or motion that continues while you read.
const plate = (content) =>
  `<svg viewBox="0 0 430 480" xmlns="http://www.w3.org/2000/svg" role="presentation">
    <rect width="430" height="480" fill="#244749"/>
    <rect x="14" y="14" width="402" height="452" rx="182" fill="none" stroke="#e4bf81" stroke-opacity=".55"/>
    <path d="M33 429h364M33 51h364" stroke="#e4bf81" stroke-opacity=".4"/>
    <g fill="#e5bb74"><path d="m54 63 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="m376 395 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>
    ${content}
  </svg>`;

export const prologue = [
  {
    kicker: "The castle · Festival day",
    title: "Six bells before sundown",
    copy: "Every ward has festival mail to deliver. At sunset, the last bell will call the castle choir to sing.",
    caption: "I · THE LANTERN FESTIVAL",
    art: plate(`
      <circle cx="223" cy="197" r="111" fill="#dea961"/>
      <circle cx="223" cy="197" r="99" fill="none" stroke="#ffda9e" stroke-width="1"/>
      <path d="M23 310 105 179l77 109 69-81 160 120v80H23z" fill="#78918a"/>
      <path d="M23 352 85 252l106 103 105-98 115 77v73H23z" fill="#416c66"/>
      <path d="M57 389q72-92 169-70 100 33 148 42v57H57z" fill="#183a3f"/>
      <g stroke="#563e42" stroke-width="3" stroke-linejoin="round">
        <path d="M109 338v-74h39v12h20v-12h32v12h24v-12h36v12h16v-12h45v74z" fill="#d69f73"/>
        <path d="M120 341V221h38v120m110 0V215h42v126M184 341V202h62v139" fill="#ecd1a1"/>
        <path d="m112 221 27-49 28 49zm145-6 32-63 33 63zm-85-14 42-83 43 83z" fill="#a35154"/>
        <path d="M198 340v-41a17 22 0 0 1 34 0v41z" fill="#344844"/>
        <path d="M135 248h8v19h-8zm151-9h8v19h-8zm-82-12h22v33h-22z" fill="#554347"/>
      </g>
      <path class="opening-pennant" d="M214 118V91q15 13 30 9l-12 12q-9 2-18-3" fill="#f4b968" stroke="#f4b968" stroke-width="2"/>
      <path d="M104 379q44-41 98-30t126 34" fill="none" stroke="#e6ba76" stroke-dasharray="2 9" stroke-linecap="round" stroke-width="2"/>
    `),
  },
  {
    kicker: "Sonya & Mina",
    title: "Two blue envelopes",
    copy: "Best friends Sonya and Mina tried out for the choir. Mina got in. Sonya didn’t. She hasn’t told Mina yet.",
    caption: "II · THE CHOIR LIST",
    art: plate(`
      <circle cx="215" cy="236" r="133" fill="#406968"/>
      <circle cx="215" cy="236" r="145" fill="none" stroke="#dfb67e" stroke-dasharray="2 7"/>
      <g class="opening-envelope"><g transform="rotate(-15 194 187)">
        <path d="M97 126h207v134H97z" fill="#183537" opacity=".65" transform="translate(5 8)"/>
        <path d="M97 126h207v134H97z" fill="#adc8c7" stroke="#294c57" stroke-width="2"/>
        <path d="m99 258 103-78 99 78" fill="none" stroke="#759da7" stroke-width="2"/>
        <path d="m98 127 102 74 103-74" fill="#c2d7d3" stroke="#759da7" stroke-width="2"/>
        <path d="M199 181c22-3 26 23 10 30-20 8-32-26-10-30z" fill="#a35051"/>
        <path d="m199 187 5 15m-10-6 16-2" stroke="#edb792" stroke-width="2"/>
      </g></g>
      <g transform="rotate(11 235 295)">
        <path d="M130 224h210v151H130z" fill="#102e32" opacity=".65" transform="translate(5 8)"/>
        <path d="M130 224h210v151H130z" fill="#f3dfb4" stroke="#60514a" stroke-width="2"/>
        <path d="M151 257h106m-106 16h160m-160 16h130m-130 16h143" stroke="#ad9573" stroke-width="2"/>
        <path d="m289 326 16-10 15 10-5 26h-20z" fill="none" stroke="#a35051" stroke-width="2"/>
        <path d="M137 327q98 18 198-3" fill="none" stroke="#c7a981" stroke-width="1" stroke-dasharray="3 4"/>
      </g>
    `),
  },
  {
    kicker: "Tonight · Above the choir",
    title: "The Unsent Letter",
    copy: "Play as Sonya. Deliver the post, ring the bells, and meet Mina on the roof. What you tell her is up to you.",
    caption: "III · THE ROAD TO THE ROOF",
    art: plate(`
      <circle cx="216" cy="230" r="139" fill="#315957"/>
      <circle cx="216" cy="230" r="153" fill="none" stroke="#8c9e81"/>
      <path d="M109 344c9-69 176-9 162-85s-152-34-151-97c1-23 39-39 89-45" fill="none" stroke="#f0c785" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
      <g fill="#f0c785"><circle cx="108" cy="347" r="7"/><circle cx="188" cy="313" r="4"/><circle cx="269" cy="267" r="4"/><circle cx="199" cy="221" r="4"/><circle cx="121" cy="161" r="4"/></g>
      <path d="M194 128v-38h10v-12h11v12h10V78h11v12h11v38z" fill="#eed39c" stroke="#946c59" stroke-width="2"/>
      <path d="M209 127v-13a11 12 0 0 1 22 0v13z" fill="#345858"/>
      <g class="opening-plane"><g transform="rotate(-13 239 298)">
        <path d="m135 326 220-91-109 159-23-59z" fill="#163337" opacity=".7" transform="translate(4 9)"/>
        <path d="m135 326 220-91-109 159-23-59z" fill="#f3dfb4" stroke="#634e49" stroke-width="2" stroke-linejoin="round"/>
        <path d="m223 335 132-100-105 120-4 39z" fill="#d6a66a" stroke="#634e49" stroke-width="2" stroke-linejoin="round"/>
        <path d="m230 337 125-102" stroke="#a4524e" stroke-width="2" stroke-dasharray="3 5"/>
      </g></g>
    `),
  },
];
