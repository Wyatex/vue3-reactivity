<script setup lang="ts">
import { ref } from 'vue'
import { GLOSSARY_NOTES } from '../data/chapter1'

const openTerm = ref<string | null>(null)

function toggle(term: string) {
  openTerm.value = openTerm.value === term ? null : term
}

const colors = ['#fff6c4', '#e7f6ee', '#ffe6e2', '#e9edff']
const tilts = ['-1.2deg', '0.9deg', '-0.7deg', '1.1deg']
</script>

<template>
  <aside class="pin-notes" aria-label="流程术语便签">
    <div
      v-for="(note, i) in GLOSSARY_NOTES"
      :key="note.term"
      class="pin-wrap"
      :class="{ open: openTerm === note.term }"
      :style="{ background: colors[i % colors.length], '--pin-tilt': tilts[i % tilts.length] }"
    >
      <button
        type="button"
        class="pin-note"
        :aria-expanded="openTerm === note.term"
        @click="toggle(note.term)"
      >
        <span class="pin-head" aria-hidden="true"></span>
        <span class="pin-term">{{ note.term }}</span>
        <span class="pin-arrow" aria-hidden="true">▾</span>
      </button>

      <div class="pin-dropdown" :class="{ open: openTerm === note.term }">
        <span class="pin-drop-head">
          <strong>{{ note.term }}</strong>
          <small>{{ note.en }}</small>
        </span>
        <span class="pin-drop-text">{{ note.text }}</span>
      </div>
    </div>
  </aside>
</template>
