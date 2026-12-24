<script setup lang="ts">
import type { ProcessingStage } from '../lib/order'

defineProps<{
  stages: ProcessingStage[]
  pendingId: number
}>()
</script>

<template>
  <div class="timeline-card">
    <h3 class="timeline-card__label">Этапы обработки</h3>
    <ol class="timeline" role="list">
      <li
        v-for="(stage, index) in stages"
        :key="stage.id"
        class="timeline__item"
        :class="`timeline__item--${stage.state}`"
        :aria-current="stage.state === 'current' ? 'step' : undefined"
        :data-stage="stage.id"
      >
        <div class="timeline__top">
          <span class="timeline__marker" aria-hidden="true">
            <svg
              v-if="stage.state === 'done'"
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="2.6"
              stroke-linecap="round"
              stroke-linejoin="round"
              focusable="false"
            >
              <path d="m5 12 5 5L20 7" />
            </svg>
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span class="state-chip" :class="`state-chip--${stage.state}`">
            {{ stage.stateLabel }}
          </span>
        </div>

        <div class="timeline__body">
          <h4 class="timeline__title">{{ stage.title }}</h4>
          <p v-if="stage.detail" class="timeline__detail">{{ stage.detail }}</p>
          <p v-if="stage.date" class="timeline__date">
            {{ stage.date }} <span class="date-demo">(демо)</span>
          </p>
        </div>
      </li>
    </ol>

    <p class="timeline-card__next">
      <strong>Что дальше:</strong> после подбора позиции {{ pendingId }} появится итоговое
      предложение и счёт по всем позициям.
    </p>
  </div>
</template>
