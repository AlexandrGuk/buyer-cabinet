<script setup lang="ts">
import type { Payer } from '../lib/order'

defineProps<{
  payer: Payer
}>()
</script>

<template>
  <div class="card payer-card">
    <dl class="payer-grid">
      <div class="payer-field payer-field--wide">
        <dt>Организация</dt>
        <dd class="payer-name">{{ payer.name }}</dd>
      </div>
      <div class="payer-field">
        <dt>ИНН</dt>
        <dd>{{ payer.inn }}</dd>
      </div>
      <div class="payer-field">
        <dt>КПП</dt>
        <dd>{{ payer.kpp }}</dd>
      </div>
      <div class="payer-field">
        <dt>Адрес</dt>
        <dd>{{ payer.address }}</dd>
      </div>
      <div class="payer-field">
        <dt>Email</dt>
        <dd>{{ payer.email }}</dd>
      </div>
    </dl>

    <p class="fictional-note" role="note">
      <span class="fictional-note__mark" aria-hidden="true">i</span>
      <span>Вымышленные учебные реквизиты.</span>
    </p>
  </div>
</template>
