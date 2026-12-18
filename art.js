/* OpenTowers placeholder art: original procedural SVG portraits.
   Every monster gets a distinct cute portrait generated from its name,
   species and attribute. This is placeholder art meant to be replaced
   by contributor art packs via pull request (see CONTRIBUTING_ART.md).
   No original game assets are used. */
(function (root) {
  "use strict";
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  const ATTR = {
    fire: ["#ff9a5c", "#7a1e12"], water: ["#5cc8ff", "#123a7a"],
    earth: ["#b8d97a", "#3d5218"], wind: ["#9fe8c9", "#14523c"],
    light: ["#ffe98a", "#7a5c12"], dark: ["#b48cff", "#2a1247"],
    holy: ["#fff3b0", "#8a6d1f"], nature: ["#8fe388", "#1e5218"],
  };
  const GIRL = /woman|mermaid|elf|witch|angel|valkyrie|succubus|dryad|nymph|queen|princess|girl|lady|maid|fairy|harpy|lamia|arachne|huldra|alseid|ghouleh|banshee|siren|gorgon|medusa|kitsune|neko|bunny|swan|cat woman|moon rabbit/i;
  function kind(m) {
    const n = (m.name + " " + m.species).toLowerCase();
    if (GIRL.test(m.name)) return "girl";
    if (/slime|jelly|ooze/.test(n)) return "slime";
    if (/dragon|drake|wyvern|bahamut|tiamet|hydra/.test(n)) return "dragon";
    if (/zombie|skeleton|ghost|vampire|lich|undead|wraith|reaper|death/.test(n)) return "undead";
    if (/automaton|robot|golem|mech|iron|steel/.test(n)) return "robot";
    if (/elemental|spirit|wisp|djinn|genie/.test(n)) return "spirit";
    if (/treant|plant|mushroom|flower|vine|wood/.test(n)) return "plant";
    if (/bird|griffon|phoenix|hawk|eagle|owl|crow|raven/.test(n)) return "bird";
    if (/fish|shark|octopus|squid|crab|serpent|snake|naga/.test(n)) return "aqua";
    if (m.species === "humanoid") return "humanoid";
    return "beast";
  }
  function portrait(m, form) {
    form = form || 0;
    const h = hash(m.name + m.id);
    const hue = h % 360, hue2 = (hue + 60 + (h >> 3) % 120) % 360;
    const bg = ATTR[m.attribute] || ["#c9a7ff", "#33204f"];
    const body = `hsl(${hue} 65% ${58 + (h >> 5) % 14}%)`;
    const dark = `hsl(${hue} 60% 34%)`;
    const accent = `hsl(${hue2} 80% 62%)`;
    const hair = `hsl(${(h >> 7) % 360} 70% ${45 + (h >> 9) % 25}%)`;
    const skin = ["#ffe3c2", "#ffd9b3", "#f7c9a0", "#e8b088"][(h >> 11) % 4];
    const k = kind(m);
    const n = m.name.toLowerCase();
    const wings = /angel|fairy|harpy|dragon|drake|succubus|valkyrie|bird|griffon|phoenix|bat/.test(n) || k === "dragon" || k === "bird";
    const horns = /demon|devil|succubus|dragon|oni|imp|ghouleh|lamia|bull|minotaur|goat|satyr/.test(n) || k === "dragon";
    const ears = /cat|fox|wolf|bunny|rabbit|elf|neko|kitsune|were/.test(n);
    const tail = /cat|fox|wolf|demon|succubus|lamia|mermaid|dragon|snake/.test(n) || k === "aqua";
    const crown = form === 2 || /queen|king|princess|prince|lord|emperor/.test(n);
    const aura = form > 0 ? `<circle cx="100" cy="105" r="${78 + form * 8}" fill="none" stroke="${accent}" stroke-width="${3 + form * 2}" opacity="0.55" stroke-dasharray="10 8"/>` : "";
    const wingSvg = wings ? `
      <path d="M58 108 Q8 78 16 34 Q44 58 62 66 Q40 44 52 22 Q74 52 70 92 Z" fill="${accent}" opacity="0.9"/>
      <path d="M142 108 Q192 78 184 34 Q156 58 138 66 Q160 44 148 22 Q126 52 130 92 Z" fill="${accent}" opacity="0.9"/>` : "";
    const earSvg = ears ? `
      <path d="M64 52 L56 16 L88 38 Z" fill="${hair}"/><path d="M136 52 L144 16 L112 38 Z" fill="${hair}"/>
      <path d="M66 44 L62 26 L80 38 Z" fill="#ffb7d5"/><path d="M134 44 L138 26 L120 38 Z" fill="#ffb7d5"/>` : "";
    const hornSvg = horns ? `
      <path d="M66 44 Q52 18 66 8 Q76 24 78 40 Z" fill="${dark}"/>
      <path d="M134 44 Q148 18 134 8 Q124 24 122 40 Z" fill="${dark}"/>` : "";
    const crownSvg = crown ? `<path d="M72 30 L82 12 L94 26 L100 8 L106 26 L118 12 L128 30 L124 40 L76 40 Z" fill="#ffd94d" stroke="#c9971c" stroke-width="2"/>` : "";
    const eyes = `<ellipse cx="84" cy="96" rx="7" ry="10" fill="#241433"/><ellipse cx="116" cy="96" rx="7" ry="10" fill="#241433"/>
      <circle cx="86" cy="92" r="2.6" fill="#fff"/><circle cx="118" cy="92" r="2.6" fill="#fff"/>
      <ellipse cx="70" cy="110" rx="8" ry="4.5" fill="#ff9ec4" opacity="0.75"/>
      <ellipse cx="130" cy="110" rx="8" ry="4.5" fill="#ff9ec4" opacity="0.75"/>`;
    let figure = "";
    if (k === "girl" || k === "humanoid") {
      const mermaid = /mermaid|siren|lamia|naga/.test(n);
      figure = `
      ${tail && !mermaid ? `<path d="M138 158 Q182 150 176 112 Q196 146 168 172 Q150 184 136 176 Z" fill="${dark}"/>` : ""}
      ${mermaid
        ? `<path d="M78 138 Q100 128 122 138 Q128 168 104 182 Q126 190 118 202 Q100 192 82 202 Q74 190 96 182 Q72 168 78 138Z" fill="${accent}"/>
           <path d="M84 150 Q100 158 116 150 M86 166 Q100 174 114 166" stroke="${dark}" fill="none" stroke-width="3" opacity="0.5"/>`
        : `<path d="M74 132 Q100 120 126 132 L140 184 Q100 196 60 184 Z" fill="${accent}"/>
           <path d="M74 132 Q100 144 126 132 L130 150 Q100 162 70 150 Z" fill="${dark}" opacity="0.55"/>
           <rect x="82" y="182" width="12" height="16" rx="5" fill="${skin}"/><rect x="106" y="182" width="12" height="16" rx="5" fill="${skin}"/>`}
      <path d="M62 92 Q54 34 100 30 Q146 34 138 92 L146 148 Q132 138 130 104 L70 104 Q68 138 54 148 Z" fill="${hair}"/>
      <circle cx="100" cy="92" r="38" fill="${skin}"/>
      <path d="M62 88 Q64 48 100 46 Q136 48 138 88 Q124 62 104 68 Q112 56 100 52 Q76 54 62 88Z" fill="${hair}"/>
      ${eyes}
      <path d="M94 112 Q100 117 106 112" stroke="#b34a6b" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="136" r="7" fill="#fff" opacity="0.9"/><circle cx="100" cy="136" r="4" fill="${accent}"/>`;
    } else if (k === "slime" || k === "spirit") {
      figure = `
      <path d="M100 34 Q150 84 152 132 Q152 186 100 186 Q48 186 48 132 Q50 84 100 34Z" fill="${body}" opacity="0.92"/>
      <ellipse cx="76" cy="96" rx="16" ry="26" fill="#fff" opacity="0.35"/>
      ${eyes}
      <path d="M90 114 Q100 122 110 114" stroke="#241433" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="150" r="10" fill="${accent}"/>`;
    } else if (k === "robot") {
      figure = `
      <rect x="58" y="118" width="84" height="62" rx="14" fill="${dark}"/>
      <circle cx="100" cy="148" r="14" fill="${accent}"/><circle cx="100" cy="148" r="7" fill="#fff"/>
      <rect x="56" y="46" width="88" height="76" rx="18" fill="${body}"/>
      <rect x="66" y="76" width="68" height="30" rx="12" fill="#241433"/>
      <circle cx="86" cy="91" r="7" fill="${accent}"/><circle cx="114" cy="91" r="7" fill="${accent}"/>
      <line x1="100" y1="46" x2="100" y2="24" stroke="${dark}" stroke-width="5"/><circle cx="100" cy="20" r="7" fill="${accent}"/>
      <rect x="40" y="122" width="16" height="44" rx="8" fill="${body}"/><rect x="144" y="122" width="16" height="44" rx="8" fill="${body}"/>`;
    } else {
      // beast, dragon, undead, plant, bird, aqua: round chibi creature
      const bone = k === "undead";
      const main = bone ? "#e9e4d8" : body;
      figure = `
      ${tail ? `<path d="M146 160 Q190 152 184 108 Q204 150 172 178 Q156 190 144 180Z" fill="${dark}"/>` : ""}
      <ellipse cx="100" cy="140" rx="52" ry="48" fill="${main}"/>
      <ellipse cx="100" cy="156" rx="30" ry="28" fill="#fff" opacity="0.55"/>
      <circle cx="100" cy="88" r="46" fill="${main}"/>
      ${k === "plant" ? `<path d="M100 44 Q84 18 60 24 Q76 46 96 48 Q92 22 112 12 Q118 36 106 48 Q124 30 142 38 Q126 56 104 50Z" fill="#4da653"/>` : ""}
      ${k === "bird" ? `<path d="M88 104 L112 104 L100 122Z" fill="#ffb02e"/>` : ""}
      ${eyes}
      ${bone
        ? `<path d="M82 122 L118 122 M88 122 L88 132 M100 122 L100 132 M112 122 L112 132" stroke="#241433" stroke-width="3.5"/>`
        : `<path d="M88 114 Q100 122 112 114" stroke="#241433" stroke-width="3.5" fill="none" stroke-linecap="round"/>
           <path d="M90 117 L94 117 L92 126Z" fill="#fff"/><path d="M106 117 L110 117 L108 126Z" fill="#fff"/>`}
      <ellipse cx="52" cy="142" rx="14" ry="22" fill="${dark}" transform="rotate(24 52 142)"/>
      <ellipse cx="148" cy="142" rx="14" ry="22" fill="${dark}" transform="rotate(-24 148 142)"/>
      <ellipse cx="76" cy="190" rx="16" ry="8" fill="${dark}"/><ellipse cx="124" cy="190" rx="16" ry="8" fill="${dark}"/>`;
    }
    return `<svg viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${m.name} placeholder art">
      <defs><radialGradient id="g${h % 99999}" cx="50%" cy="38%" r="75%">
        <stop offset="0%" stop-color="${bg[0]}"/><stop offset="100%" stop-color="${bg[1]}"/>
      </radialGradient></defs>
      <rect width="200" height="210" fill="url(#g${h % 99999})"/>
      <circle cx="${30 + h % 140}" cy="${24 + (h >> 4) % 40}" r="3" fill="#fff" opacity="0.8"/>
      <circle cx="${150 - h % 90}" cy="${18 + (h >> 6) % 34}" r="2.4" fill="#fff" opacity="0.7"/>
      <circle cx="${44 + (h >> 8) % 110}" cy="196" r="2.2" fill="#fff" opacity="0.6"/>
      ${aura}${wingSvg}${figure}${earSvg}${hornSvg}${crownSvg}
    </svg>`;
  }
  root.PlaceholderArt = { portrait, kind };
})(typeof window !== "undefined" ? window : globalThis);
