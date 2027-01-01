<script setup>
defineProps({ motif: { type: String, required: true } })

const viewBoxes = {
  peek: '0 0 138 80',
  plane: '0 0 252 112',
  inkling: '0 0 184 96',
  cat: '0 0 188 152',
  book: '0 0 176 112',
  star: '0 0 112 52',
  paws: '0 0 112 52',
}
</script>

<template>
  <svg
    class="ink-doodle"
    :viewBox="viewBoxes[motif]"
    fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true" focusable="false"
  >
    <g v-if="motif === 'peek'">
      <!-- 两只前爪搭在分镜上沿。 -->
      <path fill="var(--surface)" d="M23 65Q15 52 23 35Q21 17 26 7Q29 4 48 21Q64 17 79 21Q96 4 99 9Q103 17 102 36Q110 51 101 65Z" />
      <path fill="currentColor" d="M23 35Q22 15 26 7Q29 4 48 21L58 20Q53 37 35 37L20 44Z" />
      <path fill="var(--spot)" stroke="none" d="M86 24L96 15L97 30Z" />
      <path d="M36 46L40 45M80 44L84 45" stroke-width="2" />
      <ellipse cx="45" cy="45" rx="3.5" ry="5" fill="currentColor" stroke="none" />
      <ellipse cx="77" cy="44" rx="3.5" ry="5" fill="currentColor" stroke="none" />
      <path d="M58 49L63 49L61 51ZM61 51Q58 57 54 53M61 51Q64 57 68 52M24 50L7 46M24 55L5 57M99 49L113 45M99 54L116 56" stroke-width="2.6" />
      <path d="M33 52L31 56M39 52L37 55M85 51L83 55M91 51L89 55" stroke="var(--spot)" />
      <path fill="var(--surface)" d="M25 67C25 57 47 56 48 66C49 81 24 81 25 67ZM76 68C77 56 98 57 99 67C101 79 75 82 76 68Z" />
      <path d="M33 76L33 71M40 76L39 72M84 76L84 71M91 76L90 71" stroke-width="2.2" />
      <path d="M112 24L119 11M118 31L133 25" stroke="var(--spot)" stroke-width="4" />
    </g>
    <g v-else-if="motif === 'plane'">
      <path d="M5 69C29 94 78 93 90 65C102 35 61 35 65 64C70 108 133 103 173 59" stroke-width="2.6" stroke-dasharray="6 8" />
      <path fill="var(--surface)" d="M142 37Q201 22 245 7L213 79L185 55L171 44Z" />
      <path fill="var(--spot)" d="M171 44L245 7L185 55L174 74Z" />
      <path fill="currentColor" d="M174 74L185 55L194 63Z" />
      <path d="M202 62L210 69L215 58M139 53L153 50M143 60L160 55M218 82L226 64" stroke-width="2.2" />
      <path fill="var(--spot)" d="M110 19Q111 30 123 31Q112 33 110 44Q108 33 97 32Q108 30 110 19Z" stroke-width="2.5" />
    </g>
    <g v-else-if="motif === 'inkling'">
      <path d="M42 78Q32 89 23 90L33 90M69 79L76 90L86 89M29 66Q15 65 12 51M9 52L5 46M12 51L12 42M15 52L19 46M82 64Q97 66 105 50" stroke-width="4" />
      <path fill="currentColor" d="M27 54Q26 42 40 35L34 28L47 31Q49 20 58 15Q56 26 62 30L74 24L73 33Q86 35 88 49L95 51L89 57Q93 70 80 77Q70 86 55 82Q39 88 28 76L19 76L25 68Q17 63 21 53Z" />
      <g fill="var(--paper)" stroke="none" transform="rotate(-9 59 52)">
        <ellipse cx="52" cy="52" rx="9" ry="13" />
        <ellipse cx="73" cy="51" rx="8" ry="12" />
        <path fill="currentColor" d="M54 45C59 45 59 57 54 57C50 57 50 45 54 45ZM75 44C80 44 80 55 75 55C71 55 71 44 75 44Z" />
      </g>
      <path stroke="var(--paper)" stroke-width="2.5" d="M57 70Q63 75 70 68" />
      <path stroke="var(--spot)" stroke-width="3.6" d="M34 64L39 63M80 60L85 59" />
      <path fill="var(--surface)" d="M106 56L112 43C86 16 138 -6 163 9C193 27 162 57 125 48Z" />
      <path fill="var(--spot)" stroke="none" d="M139 40C134 36 117 29 123 19Q129 11 138 21C149 5 166 18 139 40Z" />
    </g>
    <g v-else-if="motif === 'cat'">
      <path d="M17 137Q63 140 123 136M132 137L154 135M35 144L75 144" stroke-width="2.2" />
      <path d="M107 127C150 151 178 119 161 108C150 101 134 115 146 121" stroke-width="13" />
      <path d="M130 131L132 125M142 131L141 125" stroke="var(--surface)" stroke-width="4" />
      <path fill="var(--surface)" d="M65 76Q60 92 57 106C37 127 54 139 70 136L113 136C137 136 127 104 114 100L101 72Z" />
      <path fill="currentColor" d="M109 94Q121 106 108 119Q98 127 103 135L117 135Q131 131 124 115Q118 102 109 94Z" />
      <path fill="var(--surface)" d="M78 104L77 123C63 124 62 140 80 136L86 135L87 117M98 104L99 123C88 121 84 137 96 136L108 135" />
      <path fill="var(--spot)" d="M57 81Q74 89 101 77L104 86Q83 98 59 91Z" />
      <circle cx="80" cy="94" r="5" fill="var(--surface)" />
      <g transform="rotate(-14 75 55)">
        <path fill="var(--surface)" d="M35 43L40 14Q42 11 59 27Q77 22 91 27Q107 11 109 17L112 46C134 98 12 100 35 43Z" />
        <path fill="currentColor" d="M35 43L40 14Q42 11 59 27L68 25Q61 43 35 43Z" />
        <path fill="var(--spot)" stroke="none" d="M97 30L105 22L106 36Z" />
        <path d="M39 57L21 53M40 63L20 66M108 56L124 52M108 62L126 64M71 57L76 57L74 59ZM74 59Q71 66 67 62M74 59Q77 65 81 61" stroke-width="2.5" />
        <ellipse cx="57" cy="52" rx="3" ry="4.6" fill="currentColor" />
        <ellipse cx="90" cy="51" rx="3" ry="4.6" fill="currentColor" />
        <path stroke="var(--spot)" d="M48 61L46 65M54 61L52 65M95 60L93 64M101 60L99 64" />
      </g>
      <path d="M132 22C131 4 161 4 158 21C156 32 141 28 144 40" stroke="var(--spot)" stroke-width="6" />
      <circle cx="145" cy="51" r="3.8" fill="var(--spot)" stroke="none" />
    </g>
    <g v-else-if="motif === 'book'" transform="rotate(-7 88 56)">
      <path fill="var(--ink)" d="M25 39Q56 32 84 49Q110 33 147 38L155 91Q122 86 90 101Q58 88 20 92Z" />
      <path fill="var(--surface)" d="M25 34Q58 31 84 46Q109 29 147 31L153 86Q119 81 90 97Q61 81 21 87Z" />
      <path fill="var(--surface)" d="M31 26Q60 23 85 42Q108 23 139 22L147 80Q110 78 89 94Q64 77 29 79Z" />
      <path d="M85 43Q84 64 89 93M42 43Q59 42 72 51M41 54Q57 54 72 62M41 65L59 68M98 51Q112 42 130 41M99 62Q115 53 131 53M101 72L117 67" stroke-width="2.3" />
      <path fill="var(--spot)" d="M114 27L117 53L124 46L131 50L127 24Z" />
      <path d="M64 24L57 13M76 22L75 7M88 23L95 11M14 60L7 56M16 71L5 73" />
      <path fill="var(--spot)" d="M153 13Q154 26 166 27Q155 29 154 41Q151 30 142 28Q152 25 153 13Z" />
    </g>
    <g v-else-if="motif === 'star'">
      <path d="M6 36Q28 20 56 19M12 45Q33 30 59 28M39 42L55 36" />
      <path fill="var(--spot)" d="M66 6L78 14L92 8L89 23L101 33L85 35L79 48L71 35L55 33L67 22Z" />
      <path d="M20 9Q21 16 28 17Q21 19 21 25Q19 19 13 18Q19 16 20 9ZM101 14L107 9M103 21L110 20" stroke-width="2.4" />
    </g>
    <g v-else-if="motif === 'paws'" fill="currentColor" stroke="none">
      <g v-for="pose in ['translate(21 36) rotate(31)', 'translate(64 23) rotate(53)']" :key="pose" :transform="pose">
        <path d="M-12 5Q-12 1-5-5Q0-11 5-5C10 0 16 7 9 10Q7 11 2 9Q0 8-5 10Q-13 12-12 5Z" />
        <ellipse cx="-13" cy="-6" rx="3.3" ry="5" transform="rotate(-26 -13 -6)" />
        <ellipse cx="-5" cy="-14" rx="3.5" ry="5.1" />
        <ellipse cx="5" cy="-14" rx="3.5" ry="5.5" />
        <ellipse cx="13" cy="-6" rx="3.2" ry="4.8" transform="rotate(26 13 -6)" />
      </g>
      <path fill="var(--spot)" d="M95 16Q95 27 106 29Q96 29 94 42Q93 31 83 29Q93 27 95 16Z" />
    </g>
  </svg>
</template>

<style scoped>
.ink-doodle { display: block; max-width: 100%; height: auto; pointer-events: none; }
</style>
