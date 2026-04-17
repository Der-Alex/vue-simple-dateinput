<script setup lang="ts">
import { ref } from 'vue'
import DateTimeInput from './DateTimeInput.vue'

const v1 = ref<Date | null>(null)
const v2 = ref<Date | null>(null)
const v3 = ref<Date | null>(null)
const v4 = ref<Date | null>(null)
const v5 = ref<Date | null>(null)
</script>

<template>
  <main
    style="
      padding: 2rem;
      font-family: sans-serif;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    "
  >
    <div>
      <label style="display: block; margin-bottom: 4px">type="date" (locale)</label>
      <DateTimeInput v-model="v1" type="date" :placeholder="' '" />
      <span style="margin-left: 1rem; color: #555; font-size: 0.9rem">{{
        v1 ? v1.toLocaleDateString() : '—'
      }}</span>
    </div>

    <div>
      <label style="display: block; margin-bottom: 4px">type="time" (locale)</label>
      <DateTimeInput v-model="v2" type="time" />
      <span style="margin-left: 1rem; color: #555; font-size: 0.9rem">{{
        v2 ? v2.toLocaleTimeString() : '—'
      }}</span>
    </div>

    <div>
      <label style="display: block; margin-bottom: 4px">type="datetime" (locale)</label>
      <DateTimeInput v-model="v3" type="datetime" />
      <span style="margin-left: 1rem; color: #555; font-size: 0.9rem">{{
        v3 ? v3.toLocaleString() : '—'
      }}</span>
    </div>

    <div>
      <label style="display: block; margin-bottom: 4px"
        >dateFormat="dd/mm/yyyy" (French-style date)</label
      >
      <DateTimeInput v-model="v4" dateFormat="dd/mm/yyyy" />
      <span style="margin-left: 1rem; color: #555; font-size: 0.9rem">{{
        v4 ? v4.toLocaleDateString() : '—'
      }}</span>
    </div>

    <div>
      <label style="display: block; margin-bottom: 4px"
        >dateFormat="MM/DD/YYYY h:mm:ss A" (US 12-hour)</label
      >
      <DateTimeInput v-model="v5" dateFormat="MM/DD/YYYY h:mm:ss A" />
      <span style="margin-left: 1rem; color: #555; font-size: 0.9rem">{{
        v5 ? v5.toLocaleString() : '—'
      }}</span>
    </div>
  </main>
</template>
