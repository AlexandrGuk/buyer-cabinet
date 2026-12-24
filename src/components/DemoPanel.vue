<script setup lang="ts">
import { computed } from 'vue'
import { demoStateLabel, type DemoPaymentStatus } from '../lib/order'

const props = defineProps<{
  modelValue: DemoPaymentStatus
  processedCount: number
  totalCount: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: DemoPaymentStatus]
}>()

const unpaidLabel = computed(() =>
  demoStateLabel(props.processedCount, props.totalCount, 'unpaid'),
)
const paidLabel = computed(() =>
  demoStateLabel(props.processedCount, props.totalCount, 'paid'),
)
const currentLabel = computed(() =>
  demoStateLabel(props.processedCount, props.totalCount, props.modelValue),
)

function select(status: DemoPaymentStatus) {
  emit('update:modelValue', status)
}
</script>

<template>
  <div class="demo-panel" role="group" aria-labelledby="demo-panel-title">
    <div class="demo-panel__intro">
      <p id="demo-panel-title" class="demo-panel__title">Демо-состояния</p>
      <p class="demo-panel__text">Только статус оплаты — остальные данные не меняются.</p>
    </div>

    <div class="demo-panel__controls">
      <div class="demo-toggle" role="group" aria-label="Демо-состояния">
        <button
          type="button"
          class="demo-toggle__btn"
          :aria-pressed="modelValue === 'unpaid'"
          data-demo-state="unpaid"
          @click="select('unpaid')"
        >
          <span class="demo-toggle__marker" aria-hidden="true"></span>
          {{ unpaidLabel }}
        </button>
        <button
          type="button"
          class="demo-toggle__btn"
          :aria-pressed="modelValue === 'paid'"
          data-demo-state="paid"
          @click="select('paid')"
        >
          <span class="demo-toggle__marker" aria-hidden="true"></span>
          {{ paidLabel }}
        </button>
      </div>
      <p class="sr-only demo-panel__current" aria-live="polite">
        Показано состояние: <strong>{{ currentLabel }}</strong>
      </p>
    </div>
  </div>
</template>
