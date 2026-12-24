<script setup lang="ts">
import { computed, ref } from 'vue'
import DemoPanel from './components/DemoPanel.vue'
import DownloadInvoiceLink from './components/DownloadInvoiceLink.vue'
import OrderItems from './components/OrderItems.vue'
import PayerDetails from './components/PayerDetails.vue'
import PaymentBlock from './components/PaymentBlock.vue'
import ProcessingTimeline from './components/ProcessingTimeline.vue'
import {
  DEMO_DATES,
  DEMO_INVOICE_NOTE,
  DEMO_PAYMENT_STATUS_NOTE,
  INVOICE_SUPPLIER,
  PAYMENT_LABELS,
  PROTOTYPE_INVOICE_NOTE,
  PROTOTYPE_PAYMENT_NOTE,
  getProcessingStages,
  orderData,
  resolveInvoiceHref,
  summarizeOrder,
  type DemoPaymentStatus,
} from './lib/order'

const summary = computed(() => summarizeOrder(orderData.items))
const stages = computed(() => getProcessingStages(summary.value))
const pendingItem = computed(() => summary.value.pendingItems[0] ?? null)
const pendingId = computed(() => pendingItem.value?.id ?? 10)

const demoPaymentStatus = ref<DemoPaymentStatus>(orderData.paymentStatus)
const isDemoPaid = computed(() => demoPaymentStatus.value === 'paid')
const paymentLabel = computed(() => PAYMENT_LABELS[demoPaymentStatus.value])

const invoiceHref = computed(() =>
  resolveInvoiceHref(import.meta.env.BASE_URL, orderData.invoice.filename),
)
const invoiceActionNote = computed(() =>
  isDemoPaid.value ? DEMO_INVOICE_NOTE : PROTOTYPE_INVOICE_NOTE,
)
const paymentStatusNote = computed(() =>
  isDemoPaid.value ? DEMO_PAYMENT_STATUS_NOTE : PROTOTYPE_PAYMENT_NOTE,
)
</script>

<template>
  <a class="skip-link" href="#main-content">Перейти к содержимому</a>

  <div class="demo-banner" role="note" aria-label="Учебный режим">
    <div class="container demo-banner__inner">
      <span class="demo-banner__badge">Демо</span>
      <p><strong>Учебные данные.</strong> Не для реальной оплаты.</p>
    </div>
  </div>

  <header class="site-header">
    <div class="container site-header__inner">
      <h1 class="site-title">Кабинет покупателя</h1>

      <DemoPanel
        v-model="demoPaymentStatus"
        :processed-count="summary.processedCount"
        :total-count="summary.totalCount"
      />
    </div>
  </header>

  <main id="main-content" class="container page" tabindex="-1">
    <section class="order-hero" aria-labelledby="order-title">
      <div class="order-hero__main">
        <h2 id="order-title" class="order-title">Заявка №{{ orderData.number }}</h2>

        <div class="status-grid">
          <div class="status-card">
            <p class="status-card__label">Обработка заявки</p>
            <p class="status-card__value">
              <span class="status-dot status-dot--progress" aria-hidden="true"></span>
              Подбор товаров
            </p>
            <p class="status-card__detail">
              {{ summary.processedCount }} из {{ summary.totalCount }} позиций.
            </p>
            <p class="status-card__action">Действий от вас пока не требуется.</p>
          </div>

          <div class="status-card" data-testid="payment-status">
            <p class="status-card__label">Оплата</p>
            <p class="status-card__value">
              <span
                class="status-dot"
                :class="isDemoPaid ? 'status-dot--paid' : 'status-dot--neutral'"
                aria-hidden="true"
              ></span>
              {{ paymentLabel }}
              <span v-if="isDemoPaid" class="tag tag--demo">демо</span>
            </p>
            <p class="status-card__detail">
              {{ paymentStatusNote }}
            </p>
          </div>
        </div>

        <ProcessingTimeline :stages="stages" :pending-id="pendingId" />

        <div class="total-block">
          <p class="total-block__label">
            Итог по {{ summary.processedCount }} подобранным позициям
          </p>
          <p class="total-block__value" data-testid="order-total">{{ summary.totalFormatted }}</p>
          <p class="total-block__note">
            После обработки позиции {{ pendingId }} итог может измениться.
          </p>
        </div>
      </div>

      <div class="order-hero__side">
        <aside class="order-hero__action" aria-labelledby="action-title">
          <h3 id="action-title" class="action-title">Счёт {{ orderData.invoice.number }}</h3>
          <p class="action-text">
            Счёт на {{ summary.processedCount }} позиций. Позицию {{ pendingId }} добавим позже.
          </p>

          <DownloadInvoiceLink :href="invoiceHref" :filename="orderData.invoice.filename" />

          <p
            class="action-note"
            :class="{ 'action-note--demo': isDemoPaid }"
            data-testid="invoice-action-note"
          >
            {{ invoiceActionNote }}
          </p>
          <p class="action-meta">{{ orderData.invoice.filename }}</p>
        </aside>

        <PaymentBlock :status="demoPaymentStatus" />
      </div>
    </section>

    <section class="section" aria-labelledby="items-title">
      <div class="section-heading section-heading--row">
        <h2 id="items-title" class="section-title">Товарные позиции</h2>
        <p class="items-summary">
          <span>Подобрано {{ summary.processedCount }} из {{ summary.totalCount }}</span>
        </p>
      </div>

      <OrderItems :items="orderData.items" />

      <div class="items-recap" data-testid="items-total">
        <div>
          <p class="items-recap__label">
            Итог по {{ summary.processedCount }} подобранным позициям
          </p>
          <p class="items-recap__note">
            Позиция {{ pendingId }} не входит в итог. После её обработки итог может измениться.
          </p>
        </div>
        <p class="items-recap__value">{{ summary.totalFormatted }}</p>
      </div>
    </section>

    <section class="section" aria-labelledby="invoice-title">
      <div class="card invoice-card">
        <div class="invoice-card__info">
          <div class="invoice-card__head">
            <h2 id="invoice-title" class="invoice-card__title">
              Счёт {{ orderData.invoice.number }}
            </h2>
            <span class="tag tag--neutral">Учебный документ</span>
          </div>

          <dl class="invoice-meta">
            <div class="invoice-meta__item invoice-meta__item--wide">
              <dt>Поставщик</dt>
              <dd>{{ INVOICE_SUPPLIER }}</dd>
            </div>
            <div class="invoice-meta__item">
              <dt>Дата счёта</dt>
              <dd>{{ DEMO_DATES.invoice }} <span class="date-demo">(демо)</span></dd>
            </div>
            <div class="invoice-meta__item">
              <dt>Сумма счёта</dt>
              <dd>{{ summary.totalFormatted }}</dd>
            </div>
            <div class="invoice-meta__item">
              <dt>Состав счёта</dt>
              <dd>{{ summary.processedCount }} позиций из {{ summary.totalCount }}</dd>
            </div>
          </dl>

          <p class="invoice-card__note">
            Счёт на {{ summary.processedCount }} позиций уже действителен. Позицию
            {{ pendingId }} добавим после подбора.
          </p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="payer-title">
      <div class="section-heading">
        <h2 id="payer-title" class="section-title">Плательщик</h2>
      </div>
      <PayerDetails :payer="orderData.payer" />
    </section>
  </main>

  <footer class="site-footer">
    <div class="container site-footer__inner">
      <p class="site-footer__title">Кабинет покупателя · учебный прототип</p>
    </div>
  </footer>
</template>
