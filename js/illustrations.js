// Bespoke kawaii Japanese storybook SVG illustrations matching the SoraTabi mascot:
// Coral map-pin mascot wearing a pastel yellow cap, smiling paper airplane, smiling clouds & Fuji

// 1. Hero Floating Mascot Scene (Home Page) — Pin-chan riding smiling paper plane among smiling clouds & stars
export const MASCOT_HERO_SCENE = `
<svg viewBox="0 0 240 165" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-svg kawaii-hero-svg" aria-hidden="true">
  <!-- Soft pastel sky glow -->
  <ellipse cx="122" cy="86" rx="98" ry="64" fill="currentColor" opacity="0.06"/>

  <!-- Dashed flight trail -->
  <path d="M188 70 C206 58, 214 42, 198 37 C184 33, 180 49, 194 55 C208 61, 224 52, 228 40"
        stroke="#5D7B98" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="5 5" opacity="0.72"/>

  <!-- Twinkling 4-point stars -->
  <g class="kawaii-twinkle">
    <path d="M40 72 L43 80 L51 83 L43 86 L40 94 L37 86 L29 83 L37 80 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M192 92 L194 97 L199 99 L194 101 L192 106 L190 101 L185 99 L190 97 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M170 28 L171.8 32.5 L176 34.2 L171.8 36 L170 40.5 L168.2 36 L164 34.2 L168.2 32.5 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.4" stroke-linejoin="round"/>
  </g>

  <!-- Floating cute pink hearts -->
  <path d="M68 41 C68 37.5 63.5 36.5 61.5 39.5 C59.5 36.5 55 37.5 55 41 C55 45 61.5 49 61.5 49 C61.5 49 68 45 68 41 Z"
        fill="#F8A8B3" stroke="#4E6A85" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M54 55 C54 52.8 51.2 52.2 50 54 C48.8 52.2 46 52.8 46 55 C46 57.5 50 60 50 60 C50 60 54 57.5 54 55 Z"
        fill="#F8A8B3" stroke="#4E6A85" stroke-width="1.6" stroke-linejoin="round"/>

  <!-- Background small cloud top-right -->
  <path d="M178 52 C178 46 183 42 189 43 C192 37 202 36 206 42 C212 41 217 46 216 52 C219 55 217 61 211 61 L182 61 C177 61 174 56 178 52 Z"
        fill="#FFFDF9" stroke="#5B7A96" stroke-width="2" stroke-linejoin="round"/>

  <!-- Smiling sunrise & mini Mt Fuji bottom-right -->
  <g transform="translate(148, 108)">
    <circle cx="44" cy="24" r="14" fill="#F2846B" stroke="#4E6A85" stroke-width="2"/>
    <circle cx="40" cy="23" r="1.4" fill="#3B4F66"/>
    <circle cx="48" cy="23" r="1.4" fill="#3B4F66"/>
    <path d="M42.2 25.5 Q44 27.5 45.8 25.5" stroke="#3B4F66" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M8 46 L26 20 Q30 16 34 20 L52 46 Z" fill="#8AB6D6" stroke="#4E6A85" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M21 27 L26 20 Q30 16 34 20 L39 27 Q35 24 32 28 Q29 24 26 28 Q23 25 21 27 Z" fill="#FFFDF9" stroke="#4E6A85" stroke-width="1.6" stroke-linejoin="round"/>
  </g>

  <!-- Main floating mascot + smiling paper airplane -->
  <g class="kawaii-float">
    <!-- Paper airplane -->
    <path d="M44 121 L160 89 L186 108 L44 121 Z" fill="#FFFDF9" stroke="#4E6A85" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M44 121 L132 76 L154 88 L44 121 Z" fill="#F4F8FC" stroke="#4E6A85" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M82 117 L146 105 L138 118 Z" fill="#DCE9F5" stroke="#4E6A85" stroke-width="2.2" stroke-linejoin="round"/>
    <!-- Paper airplane smiling face -->
    <circle cx="148" cy="103" r="2" fill="#364A62"/>
    <circle cx="163" cy="100.5" r="2" fill="#364A62"/>
    <path d="M153.5 103.5 Q156 106.5 158.5 103" stroke="#364A62" stroke-width="1.8" stroke-linecap="round"/>
    <ellipse cx="143" cy="106" rx="3" ry="1.8" fill="#F7A8B0" opacity="0.8"/>
    <ellipse cx="168" cy="103" rx="3" ry="1.8" fill="#F7A8B0" opacity="0.8"/>

    <!-- Mascot Pin-chan body -->
    <!-- Waving left arm -->
    <path d="M82 78 C71 75 63 68 62 62 C61 58 66 56 69 59 C72 62 76 66 84 68"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Right supporting arm -->
    <path d="M132 82 C138 89 141 96 138 99 C135 101 131 98 128 91"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Cute sitting legs -->
    <path d="M90 100 C85 106 81 107 79 104 C77 101 80 97 87 95"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M106 104 C103 111 98 113 96 110 C94 107 97 102 102 99"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Coral teardrop map-pin torso -->
    <path d="M108 32 C87 32 76 47 78 67 C80 86 98 103 108 107 C118 103 136 86 138 67 C140 47 129 32 108 32 Z"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Soft highlight on coral pin -->
    <path d="M87 48 C89 42 94 38 99 37" stroke="#FFD0C2" stroke-width="3" stroke-linecap="round" opacity="0.8"/>

    <!-- Cream round face -->
    <circle cx="108" cy="64" r="20" fill="#FFF3E6" stroke="#4E6A85" stroke-width="2.3"/>
    <!-- Cute face eyes, blush & smile -->
    <circle cx="100" cy="63" r="2.4" fill="#2E4159"/>
    <circle cx="116" cy="63" r="2.4" fill="#2E4159"/>
    <path d="M105 66 Q108 70 111 66" stroke="#2E4159" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="94" cy="68" rx="4" ry="2.4" fill="#F8A8B3" opacity="0.85"/>
    <ellipse cx="122" cy="68" rx="4" ry="2.4" fill="#F8A8B3" opacity="0.85"/>

    <!-- Yellow explorer cap -->
    <path d="M96 34 C99 22 117 19 125 27 C129 31 128 38 124 41 L97 37 Z"
          fill="#F9DB7B" stroke="#4E6A85" stroke-width="2.4" stroke-linejoin="round"/>
    <!-- Cap visor -->
    <path d="M94 36 C86 35 84 31 92 29 C98 28 106 31 114 35"
          fill="#F5C954" stroke="#4E6A85" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Tiny shield badge on cap -->
    <path d="M111 26 L116 26 L115.5 31 L113.5 32.5 L111.5 31 Z" fill="#FFFDF9" stroke="#4E6A85" stroke-width="1.5" stroke-linejoin="round"/>
  </g>

  <!-- Smiling foreground cloud bottom-left -->
  <g transform="translate(8, 114)">
    <path d="M10 38 C2 38 0 28 7 24 C6 15 16 9 25 14 C31 6 46 8 49 19 C57 18 64 25 61 33 C63 38 58 42 52 42 L14 42 C10 42 10 38 10 38 Z"
          fill="#FFFDF9" stroke="#5B7A96" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="26" cy="29" r="1.8" fill="#364A62"/>
    <circle cx="38" cy="29" r="1.8" fill="#364A62"/>
    <path d="M30 31 Q32 33.5 34 31" stroke="#364A62" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="21" cy="31.5" rx="2.8" ry="1.6" fill="#F7A8B0" opacity="0.8"/>
    <ellipse cx="43" cy="31.5" rx="2.8" ry="1.6" fill="#F7A8B0" opacity="0.8"/>
  </g>
</svg>`;

// 2. Mini Peeking Pin-chan Mascot (Trip Hero / Header Accent)
export const MASCOT_PEEK_MINI = `
<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-svg kawaii-mini-mascot" aria-hidden="true">
  <circle cx="32" cy="36" r="24" fill="#EAF4FB" opacity="0.7"/>
  <!-- Pin-chan -->
  <path d="M32 14 C21 14 15 22 16 33 C17 44 26 53 32 56 C38 53 47 44 48 33 C49 22 43 14 32 14 Z"
        fill="#EE7C64" stroke="#4E6A85" stroke-width="2.3" stroke-linejoin="round"/>
  <circle cx="32" cy="32" r="11.5" fill="#FFF3E6" stroke="#4E6A85" stroke-width="2"/>
  <circle cx="27.5" cy="31.5" r="1.6" fill="#2E4159"/>
  <circle cx="36.5" cy="31.5" r="1.6" fill="#2E4159"/>
  <path d="M30 33.5 Q32 36 34 33.5" stroke="#2E4159" stroke-width="1.7" stroke-linecap="round"/>
  <ellipse cx="24" cy="34.5" rx="2.4" ry="1.4" fill="#F8A8B3" opacity="0.85"/>
  <ellipse cx="40" cy="34.5" rx="2.4" ry="1.4" fill="#F8A8B3" opacity="0.85"/>
  <!-- Yellow cap -->
  <path d="M24 16 C26 9 37 8 42 13 C44 15 44 19 41 21 L24 18 Z"
        fill="#F9DB7B" stroke="#4E6A85" stroke-width="2" stroke-linejoin="round"/>
  <path d="M23 17 C18 16.5 17 14 22 13 C26 12.5 31 14 35 16"
        fill="#F5C954" stroke="#4E6A85" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Tiny star -->
  <path d="M54 14 L55.4 17.5 L59 19 L55.4 20.5 L54 24 L52.6 20.5 L49 19 L52.6 17.5 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.3"/>
</svg>`;

// 3. Empty Day Mascot — Pin-chan holding a folded travel map
export const MASCOT_EMPTY_DAY = `
<svg viewBox="0 0 150 118" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-svg kawaii-empty-svg" aria-hidden="true">
  <!-- Soft cloud base -->
  <ellipse cx="75" cy="100" rx="54" ry="10" fill="#B8DCF0" opacity="0.32"/>
  <!-- Twinkle stars -->
  <path d="M26 36 L28 41 L33 43 L28 45 L26 50 L24 45 L19 43 L24 41 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.5"/>
  <path d="M124 30 L125.6 34 L129.5 35.6 L125.6 37.2 L124 41 L122.4 37.2 L118.5 35.6 L122.4 34 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.4"/>

  <g class="kawaii-float">
    <!-- Pin-chan body -->
    <path d="M75 20 C59 20 50 32 52 48 C54 64 67 78 75 82 C83 78 96 64 98 48 C100 32 91 20 75 20 Z"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="75" cy="46" r="15.5" fill="#FFF3E6" stroke="#4E6A85" stroke-width="2.1"/>
    <circle cx="69" cy="45" r="2" fill="#2E4159"/>
    <circle cx="81" cy="45" r="2" fill="#2E4159"/>
    <path d="M72.5 48 Q75 51 77.5 48" stroke="#2E4159" stroke-width="1.8" stroke-linecap="round"/>
    <ellipse cx="64" cy="49" rx="3" ry="1.8" fill="#F8A8B3" opacity="0.85"/>
    <ellipse cx="86" cy="49" rx="3" ry="1.8" fill="#F8A8B3" opacity="0.85"/>
    <!-- Yellow cap -->
    <path d="M64 22 C67 12 81 10 88 16 C91 19 90 25 87 27 L64 24 Z"
          fill="#F9DB7B" stroke="#4E6A85" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M63 23 C56 22 55 19 61 17.5 C66 16.5 73 18.5 79 22"
          fill="#F5C954" stroke="#4E6A85" stroke-width="2" stroke-linecap="round"/>

    <!-- Folded pastel map held in front -->
    <path d="M46 72 L62 66 L75 72 L88 66 L104 72 L104 94 L88 88 L75 94 L62 88 L46 94 Z"
          fill="#FFFDF9" stroke="#4E6A85" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M62 66 L62 88 M75 72 L75 94 M88 66 L88 88" stroke="#8AB6D6" stroke-width="1.6" stroke-dasharray="3 2"/>
    <path d="M54 80 Q68 74 78 82 T96 78" stroke="#EE7C64" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/>
    <circle cx="96" cy="78" r="3" fill="#EE7C64"/>
  </g>
</svg>`;

// 4. Budget Mascot — Pin-chan with shiny gold coin & stars
export const MASCOT_BUDGET = `
<svg viewBox="0 0 88 76" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-svg kawaii-tab-mascot" aria-hidden="true">
  <g class="kawaii-float">
    <!-- Pin-chan -->
    <path d="M36 16 C24 16 17 25 19 37 C20 49 30 59 36 62 C42 59 52 49 53 37 C55 25 48 16 36 16 Z"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="36" cy="36" r="12" fill="#FFF3E6" stroke="#4E6A85" stroke-width="2"/>
    <circle cx="31.5" cy="35" r="1.6" fill="#2E4159"/>
    <circle cx="40.5" cy="35" r="1.6" fill="#2E4159"/>
    <path d="M34 37.5 Q36 40 38 37.5" stroke="#2E4159" stroke-width="1.7" stroke-linecap="round"/>
    <ellipse cx="28" cy="38.5" rx="2.5" ry="1.4" fill="#F8A8B3" opacity="0.85"/>
    <ellipse cx="44" cy="38.5" rx="2.5" ry="1.4" fill="#F8A8B3" opacity="0.85"/>
    <!-- Yellow cap -->
    <path d="M27 18 C29 10 41 9 46 14 C48 16 48 20 45 22 L27 20 Z"
          fill="#F9DB7B" stroke="#4E6A85" stroke-width="2" stroke-linejoin="round"/>
    <!-- Big shiny coin -->
    <circle cx="64" cy="48" r="15" fill="#FDE28A" stroke="#4E6A85" stroke-width="2.2"/>
    <circle cx="64" cy="48" r="10.5" fill="#FFF3C4" stroke="#E0B24C" stroke-width="1.4" stroke-dasharray="3 2"/>
    <text x="64" y="53" text-anchor="middle" fill="#B57A1E" font-size="13" font-weight="900">$</text>
    <!-- Sparkle -->
    <path d="M72 18 L73.6 22 L77.5 23.6 L73.6 25.2 L72 29 L70.4 25.2 L66.5 23.6 L70.4 22 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.3"/>
  </g>
</svg>`;

// 5. Checklist Mascot — Pin-chan sitting on a cute pastel travel suitcase
export const MASCOT_CHECKLIST = `
<svg viewBox="0 0 88 76" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-svg kawaii-tab-mascot" aria-hidden="true">
  <!-- Suitcase -->
  <rect x="34" y="34" width="42" height="32" rx="8" fill="#A9D2EC" stroke="#4E6A85" stroke-width="2.2"/>
  <path d="M47 34 L47 26 C47 24 49 23 51 23 L59 23 C61 23 63 24 63 26 L63 34" stroke="#4E6A85" stroke-width="2.2" stroke-linecap="round"/>
  <rect x="42" y="42" width="12" height="8" rx="3" fill="#F9DB7B" stroke="#4E6A85" stroke-width="1.5"/>
  <circle cx="64" cy="54" r="5" fill="#F8A8B3" stroke="#4E6A85" stroke-width="1.5"/>
  <!-- Cute Pin-chan beside suitcase -->
  <g class="kawaii-float">
    <path d="M27 18 C17 18 11 26 12 37 C13 48 21 57 27 60 C33 57 41 48 42 37 C43 26 37 18 27 18 Z"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="27" cy="36" r="10.5" fill="#FFF3E6" stroke="#4E6A85" stroke-width="1.9"/>
    <circle cx="23" cy="35" r="1.5" fill="#2E4159"/>
    <circle cx="31" cy="35" r="1.5" fill="#2E4159"/>
    <path d="M25 37.5 Q27 39.8 29 37.5" stroke="#2E4159" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M19 19 C21 12 31 11 36 15 C38 17 37 21 35 22 L19 20 Z"
          fill="#F9DB7B" stroke="#4E6A85" stroke-width="1.9" stroke-linejoin="round"/>
  </g>
</svg>`;

// 6. Notes Mascot — Pin-chan writing in a kawaii travel notebook
export const MASCOT_NOTES = `
<svg viewBox="0 0 88 76" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-svg kawaii-tab-mascot" aria-hidden="true">
  <!-- Cute notebook -->
  <rect x="38" y="28" width="38" height="38" rx="7" fill="#FFFDF9" stroke="#4E6A85" stroke-width="2.2"/>
  <path d="M46 39 L68 39 M46 47 L66 47 M46 55 L60 55" stroke="#8AB6D6" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M36 35 L41 35 M36 45 L41 45 M36 55 L41 55" stroke="#EE7C64" stroke-width="2.4" stroke-linecap="round"/>
  <!-- Cute Pin-chan -->
  <g class="kawaii-float">
    <path d="M26 16 C16 16 10 24 11 35 C12 46 20 55 26 58 C32 55 40 46 41 35 C42 24 36 16 26 16 Z"
          fill="#EE7C64" stroke="#4E6A85" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="26" cy="34" r="10.5" fill="#FFF3E6" stroke="#4E6A85" stroke-width="1.9"/>
    <circle cx="22" cy="33" r="1.5" fill="#2E4159"/>
    <circle cx="30" cy="33" r="1.5" fill="#2E4159"/>
    <path d="M24 35.5 Q26 38 28 35.5" stroke="#2E4159" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M18 17 C20 10 30 9 35 13 C37 15 36 19 34 20 L18 18 Z"
          fill="#F9DB7B" stroke="#4E6A85" stroke-width="1.9" stroke-linejoin="round"/>
  </g>
</svg>`;

// 7. Smiling Cloud Decoration (subtle divider / footer charm)
export const KAWAII_CLOUD_SMILE = `
<svg viewBox="0 0 72 40" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-svg kawaii-cloud-mini" aria-hidden="true">
  <path d="M14 34 C7 34 4 27 9 22 C9 14 18 9 26 13 C31 6 45 7 49 16 C56 15 63 21 61 28 C63 32 59 35 53 35 L16 35 Z"
        fill="#FFFDF9" stroke="#5B7A96" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="29" cy="24" r="1.7" fill="#364A62"/>
  <circle cx="41" cy="24" r="1.7" fill="#364A62"/>
  <path d="M33 26 Q35 28.5 37 26" stroke="#364A62" stroke-width="1.6" stroke-linecap="round"/>
  <ellipse cx="24" cy="26.5" rx="2.6" ry="1.5" fill="#F7A8B0" opacity="0.8"/>
  <ellipse cx="46" cy="26.5" rx="2.6" ry="1.5" fill="#F7A8B0" opacity="0.8"/>
</svg>`;

// 8. Auto-selected kawaii destination stamp badge for Trip Cards on the Home Page
export function getTripStampSvg(trip) {
  const text = `${trip.title || ''} ${trip.destination || ''}`.toLowerCase();

  // Snowy / Winter / Nordic / Aurora (e.g., 芬蘭, 雪國, 北海道, 冰島, 挪威)
  if (/芬蘭|愛莎尼亞|愛沙尼亞|雪|極光|冰島|挪威|瑞典|北歐|北海道|滑雪|finland|lapland|rovaniemi|snow/.test(text)) {
    return `
    <svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-stamp-svg" aria-hidden="true">
      <rect x="4" y="4" width="48" height="48" rx="14" fill="#E6F4FC" stroke="#5B91B8" stroke-width="2" stroke-dasharray="4 2"/>
      <!-- Aurora ribbon -->
      <path d="M12 20 Q22 12 32 18 T46 15" stroke="#7AD3B5" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
      <!-- Snow mountain -->
      <path d="M12 44 L26 22 Q28 19 30 22 L44 44 Z" fill="#8AB6D6" stroke="#4E6A85" stroke-width="2" stroke-linejoin="round"/>
      <path d="M21 30 L26 22 Q28 19 30 22 L35 30 Q31 27 28 30 Q25 27 21 30 Z" fill="#FFFDF9"/>
      <!-- Cute snow pine -->
      <path d="M39 44 L43 34 L47 44 Z" fill="#65A888" stroke="#4E6A85" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="17" cy="27" r="1.5" fill="#FFFDF9"/>
      <circle cx="42" cy="24" r="1.5" fill="#FFE07D"/>
    </svg>`;
  }

  // Japan (東京, 大阪, 京都, 日本, 富士山)
  if (/東京|大阪|京都|日本|福岡|沖繩|富士|tokyo|osaka|kyoto|japan/.test(text)) {
    return `
    <svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-stamp-svg" aria-hidden="true">
      <rect x="4" y="4" width="48" height="48" rx="14" fill="#FFF2EC" stroke="#E87455" stroke-width="2" stroke-dasharray="4 2"/>
      <circle cx="38" cy="18" r="6.5" fill="#F2846B" stroke="#4E6A85" stroke-width="1.6"/>
      <path d="M10 44 L25 21 Q28 17 31 21 L46 44 Z" fill="#7FA9C9" stroke="#4E6A85" stroke-width="2" stroke-linejoin="round"/>
      <path d="M20 29 L25 21 Q28 17 31 21 L36 29 Q32 26 28 29 Q24 26 20 29 Z" fill="#FFFDF9"/>
      <circle cx="16" cy="19" r="2.5" fill="#F8A8B3"/>
      <circle cx="20" cy="15" r="2" fill="#F8A8B3"/>
    </svg>`;
  }

  // Taiwan / Food / City / Asia
  if (/台北|台灣|高雄|台中|澳門|香港|首爾|曼谷|新加坡|taipei|taiwan|seoul|bangkok/.test(text)) {
    return `
    <svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-stamp-svg" aria-hidden="true">
      <rect x="4" y="4" width="48" height="48" rx="14" fill="#FFF6E5" stroke="#E59A46" stroke-width="2" stroke-dasharray="4 2"/>
      <!-- Cute sky lantern -->
      <path d="M20 16 Q28 11 36 16 L34 34 Q28 37 22 34 Z" fill="#F2846B" stroke="#4E6A85" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="28" cy="34" rx="5.5" ry="2.5" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.5"/>
      <circle cx="25" cy="24" r="1.4" fill="#2E4159"/>
      <circle cx="31" cy="24" r="1.4" fill="#2E4159"/>
      <path d="M26.5 26.5 Q28 28.5 29.5 26.5" stroke="#2E4159" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M14 42 Q20 38 26 42 T38 42" stroke="#8AB6D6" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }

  // Default: Smiling Paper Airplane & Cloud Stamp
  return `
  <svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" class="kawaii-stamp-svg" aria-hidden="true">
    <rect x="4" y="4" width="48" height="48" rx="14" fill="#EAF4FB" stroke="#5B91B8" stroke-width="2" stroke-dasharray="4 2"/>
    <path d="M12 36 L44 17 L37 38 L26 32 Z" fill="#FFFDF9" stroke="#4E6A85" stroke-width="2" stroke-linejoin="round"/>
    <path d="M12 36 L44 17 L26 32" stroke="#4E6A85" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M13 42 Q18 39 22 42" stroke="#EE7C64" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/>
    <path d="M16 15 L17.3 18 L20.2 19.2 L17.3 20.4 L16 23.4 L14.7 20.4 L11.8 19.2 L14.7 18 Z" fill="#FFE07D" stroke="#4E6A85" stroke-width="1.2"/>
  </svg>`;
}
