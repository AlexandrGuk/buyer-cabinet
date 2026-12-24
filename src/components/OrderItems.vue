<script setup lang="ts">
import { formatKopecks, type OrderItem } from '../lib/order'

defineProps<{
  items: OrderItem[]
}>()
</script>

<template>
  <div class="items-table">
    <div class="items-head" aria-hidden="true">
      <span class="items-head__cell">№</span>
      <span class="items-head__cell">Позиция покупателя</span>
      <span class="items-head__cell">Товар поставщика</span>
      <span class="items-head__cell items-head__cell--num">Кол-во</span>
      <span class="items-head__cell items-head__cell--num">Цена за ед.</span>
      <span class="items-head__cell items-head__cell--num">Сумма</span>
      <span class="items-head__cell">Срок отгрузки</span>
      <span class="items-head__cell items-head__cell--end">Статус</span>
    </div>

    <ol class="items-list" role="list" data-testid="items-list">
      <li
        v-for="item in items"
        :key="item.id"
        class="item-row"
        :class="{ 'item-row--pending': item.status === 'pending' }"
        :data-item-id="item.id"
      >
        <div class="item-row__top">
          <p class="item-number">
            <span class="item-number__prefix">Позиция</span> №{{ item.id }}
          </p>
          <p
            class="item-status"
            :class="item.status === 'matched' ? 'item-status--matched' : 'item-status--pending'"
          >
            <span class="item-status__marker" aria-hidden="true"></span>
            {{ item.status === 'matched' ? 'Подобран' : 'Ожидает подбора' }}
            <span v-if="item.isDemo" class="tag tag--demo">демо</span>
          </p>
        </div>

        <div class="item-row__match">
          <div class="item-panel item-panel--request">
            <p class="field-label">Позиция покупателя</p>
            <p class="item-name">{{ item.clientName }}</p>
          </div>

          <div class="item-arrow" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              focusable="false"
            >
              <path d="M4 12h15" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </div>

          <div
            class="item-panel item-panel--offer"
            :class="{ 'item-panel--pending': item.status === 'pending' }"
          >
            <p class="field-label">Товар поставщика</p>
            <p class="item-name" :class="{ 'item-name--empty': !item.supplierName }">
              {{ item.supplierName ?? '—' }}
            </p>
            <p class="item-sku">
              <span class="field-label">SKU</span>
              <span class="sku-value" :class="{ 'sku-value--empty': !item.supplierSku }">
                {{ item.supplierSku ?? '—' }}
              </span>
            </p>
          </div>
        </div>

        <dl class="item-row__metrics">
          <div class="metric">
            <dt>Кол-во</dt>
            <dd>{{ item.quantity }} {{ item.unit }}</dd>
          </div>
          <div class="metric">
            <dt>Цена за ед.</dt>
            <dd>
              {{ item.unitPriceKopecks !== null ? formatKopecks(item.unitPriceKopecks) : '—' }}
            </dd>
          </div>
          <div class="metric metric--total">
            <dt>Сумма</dt>
            <dd>
              {{ item.lineTotalKopecks !== null ? formatKopecks(item.lineTotalKopecks) : '—' }}
            </dd>
          </div>
          <div class="metric metric--eta">
            <dt>Срок отгрузки</dt>
            <dd>{{ item.shippingEta ?? '—' }}</dd>
          </div>
        </dl>

        <p v-if="item.status === 'pending'" class="item-row__pending-note">
          <strong>Не входит в итог.</strong>
          Цена, сумма и срок — после подбора.
        </p>
      </li>
    </ol>
  </div>
</template>
