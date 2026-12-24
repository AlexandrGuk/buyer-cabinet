<script setup lang="ts">
import { computed } from 'vue'
import {
  DEMO_PAYMENT_NOTE,
  PROTOTYPE_PAYMENT_NOTE,
  type DemoPaymentStatus,
} from '../lib/order'

const props = defineProps<{
  status: DemoPaymentStatus
}>()

const isPaid = computed(() => props.status === 'paid')
</script>

<template>
  <aside class="card payment-card" aria-labelledby="payment-title" data-testid="payment-block">
    <p class="eyebrow">Отдельный от обработки процесс</p>
    <h3 id="payment-title" class="card-title">Оплата</h3>

    <ol class="payment-steps" role="list">
      <li
        class="payment-step"
        :class="isPaid ? 'payment-step--done' : 'payment-step--current'"
        :aria-current="isPaid ? undefined : 'step'"
      >
        <span class="payment-step__marker" aria-hidden="true">
          <svg
            v-if="isPaid"
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            focusable="false"
          >
            <path d="m5 12 5 5L20 7" />
          </svg>
          <template v-else>1</template>
        </span>
        <div>
          <p class="payment-step__title">Не оплачено</p>
          <p class="payment-step__state">{{ isPaid ? 'Пройден' : 'Текущий статус' }}</p>
        </div>
      </li>

      <li
        class="payment-step"
        :class="isPaid ? 'payment-step--current payment-step--demo' : 'payment-step--future'"
        :aria-current="isPaid ? 'step' : undefined"
      >
        <span class="payment-step__marker" aria-hidden="true">2</span>
        <div>
          <p class="payment-step__title">
            Оплачено
            <span v-if="isPaid" class="tag tag--demo">демо</span>
          </p>
          <p class="payment-step__state">
            {{ isPaid ? 'Текущий статус · демо' : 'Ожидается' }}
          </p>
        </div>
      </li>
    </ol>

    <p class="payment-note" :class="{ 'payment-note--demo': isPaid }" data-testid="payment-note">
      {{ isPaid ? DEMO_PAYMENT_NOTE : PROTOTYPE_PAYMENT_NOTE }}
    </p>
    <p class="payment-hint">
      Статус оплаты не меняет этап обработки заявки. В демо-режиме меняется только отображение
      статуса оплаты.
    </p>
  </aside>
</template>
