/* Leokadia: an original character for the intro, the badge book and (later) the stories. She is blonde.
   Parts that move have ids the intro can animate: #lk-wave (waving arm), #lk-eyes (blinks), #lk-tails (pigtails sway). */
export const LEOKADIA_SVG = `
<svg class="leokadia" viewBox="0 0 200 250" aria-hidden="true">
  <defs>
    <linearGradient id="lkHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#f7cf5c"/><stop offset="1" stop-color="#e2ab35"/></linearGradient>
    <radialGradient id="lkSkin" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#fff0e4"/><stop offset="1" stop-color="#f9cfb2"/></radialGradient>
    <linearGradient id="lkDress" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8cc0"/><stop offset="1" stop-color="#e94f93"/></linearGradient>
  </defs>
  <!-- pigtails (behind the head) -->
  <g id="lk-tails" style="transform-origin:100px 90px">
    <path d="M44 86 C14 96 10 140 28 168 C34 150 40 136 52 122 Z" fill="url(#lkHair)"/>
    <path d="M156 86 C186 96 190 140 172 168 C166 150 160 136 148 122 Z" fill="url(#lkHair)"/>
    <circle cx="47" cy="98" r="9" fill="#ff5fa2"/><circle cx="153" cy="98" r="9" fill="#ff5fa2"/>
  </g>
  <!-- legs and shoes -->
  <rect x="80" y="214" width="13" height="24" rx="6" fill="#f9cfb2"/><rect x="107" y="214" width="13" height="24" rx="6" fill="#f9cfb2"/>
  <ellipse cx="85" cy="240" rx="13" ry="7" fill="#e94f93"/><ellipse cx="115" cy="240" rx="13" ry="7" fill="#e94f93"/>
  <!-- dress -->
  <path d="M74 150 Q100 140 126 150 L146 218 Q100 230 54 218 Z" fill="url(#lkDress)"/>
  <path d="M60 206 Q100 218 140 206" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="2 9" stroke-linecap="round"/>
  <path d="M84 148 Q100 160 116 148" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
  <!-- left arm (down) -->
  <path d="M76 158 Q58 180 60 198" stroke="#f9cfb2" stroke-width="13" fill="none" stroke-linecap="round"/>
  <!-- right arm (waving) -->
  <g id="lk-wave" style="transform-origin:124px 158px">
    <path d="M124 158 Q148 140 154 112" stroke="#f9cfb2" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="155" cy="106" r="11" fill="#f9cfb2"/>
  </g>
  <!-- head -->
  <path d="M42 92 C40 40 160 40 158 92 C160 116 150 128 140 134 L60 134 C50 128 40 116 42 92 Z" fill="url(#lkHair)"/>
  <circle cx="100" cy="96" r="50" fill="url(#lkSkin)"/>
  <!-- fringe -->
  <path d="M50 92 C52 54 86 40 104 42 C132 44 152 62 150 92 C140 78 128 70 116 66 C112 76 102 80 92 80 C96 74 96 68 94 64 C80 70 66 80 50 92 Z" fill="url(#lkHair)"/>
  <path d="M70 70 C80 60 92 56 102 56" stroke="#fff4c7" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
  <!-- face -->
  <g id="lk-eyes" style="transform-origin:100px 102px">
    <ellipse cx="81" cy="102" rx="7.5" ry="9.5" fill="#2b2350"/><ellipse cx="119" cy="102" rx="7.5" ry="9.5" fill="#2b2350"/>
    <circle cx="84" cy="98" r="3" fill="#fff"/><circle cx="122" cy="98" r="3" fill="#fff"/>
  </g>
  <circle cx="70" cy="118" r="8" fill="#ff8fb0" opacity=".55"/><circle cx="130" cy="118" r="8" fill="#ff8fb0" opacity=".55"/>
  <path d="M88 122 Q100 134 112 122" stroke="#c2366f" stroke-width="4.5" fill="#ff7aa8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
