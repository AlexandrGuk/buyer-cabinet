<script setup lang="ts">
import { computed } from 'vue'
import {
  DEMO_PROCESSING_LABELS,
  DEMO_PROCESSING_STATES,
  PAYMENT_LABELS,
  demoStateLabel,
  type DemoPaymentStatus,
  type DemoProcessingState,
} from '../lib/order'

const props = defineProps<{
  processing: DemoProcessingState
  payment: DemoPaymentStatus
}>()

const emit = defineEmits<{
  'update:processing': [value: DemoProcessingState]
  'update:payment': [value: DemoPaymentStatus]
}>()

const currentLabel = computed(() => demoStateLabel(props.processing, props.payment))

function selectProcessing(state: DemoProcessingState) {
  emit('update:processing', state)
}

function selectPayment(status: DemoPaymentStatus) {
  emit('update:payment', status)
}
</script>

<template>
  <div class="demo-panel" role="group" aria-labelledby="demo-panel-title">
    <div class="demo-panel__intro">
      <p id="demo-panel-title" class="demo-panel__title">Демо-состояния</p>
      <p class="demo-panel__text">Обработка и оплата переключаются независимо.</p>
    </div>

    <div class="demo-panel__controls">
      <div class="demo-field">
        <span id="demo-processing-label" class="demo-field__label">Обработка заявки</span>
        <div class="demo-toggle" role="group" aria-labelledby="demo-processing-label">
          <button
            v-for="state in DEMO_PROCESSING_STATES"
            :key="state"
            type="button"
            class="demo-toggle__btn"
            :aria-pressed="processing === state"
            :data-demo-processing="state"
            @click="selectProcessing(state)"
          >
            <span class="demo-toggle__marker" aria-hidden="true"></span>
            {{ DEMO_PROCESSING_LABELS[state] }}
          </button>
        </div>
      </div>

      <div class="demo-field">
        <span id="demo-payment-label" class="demo-field__label">Оплата</span>
        <div class="demo-toggle demo-toggle--payment" role="group" aria-labelledby="demo-payment-label">
          <button
            type="button"
            class="demo-toggle__btn"
            :aria-pressed="payment === 'unpaid'"
            data-demo-payment="unpaid"
            @click="selectPayment('unpaid')"
          >
            <span class="demo-toggle__marker" aria-hidden="true"></span>
            {{ PAYMENT_LABELS.unpaid }}
          </button>
          <button
            type="button"
            class="demo-toggle__btn"
            :aria-pressed="payment === 'paid'"
            data-demo-payment="paid"
            @click="selectPayment('paid')"
          >
            <span class="demo-toggle__marker" aria-hidden="true"></span>
            {{ PAYMENT_LABELS.paid }}
          </button>
        </div>
      </div>

      <p class="sr-only demo-panel__current" aria-live="polite">
        Показано состояние: <strong>{{ currentLabel }}</strong>
      </p>
    </div>
  </div>
</template>
