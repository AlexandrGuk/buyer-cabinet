<script setup lang="ts">
defineProps<{
  href: string
  filename: string
}>()
</script>

<template>
  <a class="btn btn--primary" :href="href" :download="filename">
    <svg
      class="btn__icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M4 19h16" />
    </svg>
    <span>Скачать счёт PDF</span>
  </a>
</template>
