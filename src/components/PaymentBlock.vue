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
    <h3 id="payment-title" class="card-title">Оплата</h3>

    <ul class="payment-states" role="list">
      <li
        class="payment-state"
        :class="isPaid ? 'payment-state--inactive' : 'payment-state--unpaid'"
        :aria-current="isPaid ? undefined : 'true'"
        data-payment-state="unpaid"
      >
        <span class="payment-state__marker" aria-hidden="true"></span>
        Не оплачено
      </li>
      <li
        class="payment-state"
        :class="isPaid ? 'payment-state--paid' : 'payment-state--inactive'"
        :aria-current="isPaid ? 'true' : undefined"
        data-payment-state="paid"
      >
        <span class="payment-state__marker" aria-hidden="true"></span>
        Оплачено
      </li>
    </ul>

    <p class="payment-note" :class="{ 'payment-note--demo': isPaid }" data-testid="payment-note">
      {{ isPaid ? DEMO_PAYMENT_NOTE : PROTOTYPE_PAYMENT_NOTE }}
    </p>
  </aside>
</template>
