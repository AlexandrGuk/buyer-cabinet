<script setup lang="ts">
import type { ProcessingStage } from '../lib/order'

defineProps<{
  stages: ProcessingStage[]
}>()
</script>

<template>
  <div class="card timeline-card">
    <h3 class="card-title">Этапы обработки</h3>
    <ol class="timeline" role="list">
      <li
        v-for="(stage, index) in stages"
        :key="stage.id"
        class="timeline__item"
        :class="`timeline__item--${stage.state}`"
        :aria-current="stage.state === 'current' ? 'step' : undefined"
        :data-stage="stage.id"
      >
        <span class="timeline__marker" aria-hidden="true">
          <svg
            v-if="stage.state === 'done'"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            focusable="false"
          >
            <path d="m5 12 5 5L20 7" />
          </svg>
          <template v-else>{{ index + 1 }}</template>
        </span>

        <div class="timeline__body">
          <div class="timeline__top">
            <h4 class="timeline__title">{{ stage.title }}</h4>
            <span class="state-chip" :class="`state-chip--${stage.state}`">
              {{ stage.stateLabel }}
            </span>
          </div>
          <p v-if="stage.detail" class="timeline__detail">{{ stage.detail }}</p>
          <p v-if="stage.date" class="timeline__date">
            {{ stage.date }} <span class="date-demo">(демо)</span>
          </p>
        </div>
      </li>
    </ol>
  </div>
</template>
