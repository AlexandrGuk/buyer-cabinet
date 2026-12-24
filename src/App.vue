<script setup lang="ts">
import { computed, ref } from 'vue'
import DemoPanel from './components/DemoPanel.vue'
import DownloadInvoiceLink from './components/DownloadInvoiceLink.vue'
import OrderItems from './components/OrderItems.vue'
import PayerDetails from './components/PayerDetails.vue'
import PaymentBlock from './components/PaymentBlock.vue'
import ProcessingTimeline from './components/ProcessingTimeline.vue'
import {
  DEMO_INVOICE_NOTE,
  DEMO_ITEM_NOTE,
  DEMO_PAYMENT_STATUS_NOTE,
  INVOICE_SUPPLIER,
  PAYMENT_LABELS,
  PROCESSING_LABELS,
  PROTOTYPE_INVOICE_NOTE,
  PROTOTYPE_PAYMENT_NOTE,
  getDemoItems,
  getDemoProcessingContent,
  getProcessingStages,
  orderData,
  resolveInvoiceHref,
  summarizeOrder,
  type DemoPaymentStatus,
  type DemoProcessingState,
} from './lib/order'

const demoProcessing = ref<DemoProcessingState>('matching')
const demoPaymentStatus = ref<DemoPaymentStatus>(orderData.paymentStatus)

const items = computed(() => getDemoItems(demoProcessing.value))
const summary = computed(() => summarizeOrder(items.value))
const stages = computed(() => getProcessingStages(summary.value, demoProcessing.value))
const content = computed(() => getDemoProcessingContent(demoProcessing.value, summary.value))

const isDemoPaid = computed(() => demoPaymentStatus.value === 'paid')
const isDemoTen = computed(
  () => demoProcessing.value === 'offer' || demoProcessing.value === 'completed',
)
const paymentLabel = computed(() => PAYMENT_LABELS[demoPaymentStatus.value])

const invoiceHref = computed(() =>
  resolveInvoiceHref(import.meta.env.BASE_URL, orderData.invoice.filename),
)
const invoiceActionNote = computed(() => {
  if (!isDemoTen.value) {
    return isDemoPaid.value ? DEMO_INVOICE_NOTE : PROTOTYPE_INVOICE_NOTE
  }
  return isDemoPaid.value
    ? `${DEMO_INVOICE_NOTE} ${DEMO_ITEM_NOTE}`
    : `Учебный счёт. ${DEMO_ITEM_NOTE}`
})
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
        v-model:processing="demoProcessing"
        v-model:payment="demoPaymentStatus"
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
            <p class="status-card__value" data-testid="processing-status">
              <span class="status-dot status-dot--progress" aria-hidden="true"></span>
              {{ PROCESSING_LABELS[demoProcessing] }}
            </p>
            <p class="status-card__detail">{{ content.statusDetail }}</p>
            <p class="status-card__action">{{ content.actionText }}</p>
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

        <ProcessingTimeline :stages="stages" :next-note="content.nextNote" />

        <div class="total-block">
          <p class="total-block__label">{{ content.totalLabel }}</p>
          <p class="total-block__value" data-testid="order-total">{{ content.totalValue }}</p>
          <p class="total-block__note">{{ content.totalNote }}</p>
        </div>
      </div>

      <div class="order-hero__side">
        <aside class="order-hero__action" aria-labelledby="action-title">
          <h3 id="action-title" class="action-title">Счёт {{ orderData.invoice.number }}</h3>
          <p class="action-text">{{ content.invoiceActionText }}</p>

          <DownloadInvoiceLink
            v-if="content.canDownloadInvoice"
            :href="invoiceHref"
            :filename="orderData.invoice.filename"
          />

          <p
            v-if="content.canDownloadInvoice"
            class="action-note"
            :class="{ 'action-note--demo': isDemoPaid || isDemoTen }"
            data-testid="invoice-action-note"
          >
            {{ invoiceActionNote }}
          </p>
          <p v-if="content.canDownloadInvoice" class="action-meta">
            {{ orderData.invoice.filename }}
          </p>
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

      <OrderItems :items="items" />

      <div class="items-recap" data-testid="items-total">
        <div>
          <p class="items-recap__label">{{ content.totalLabel }}</p>
          <p class="items-recap__note">{{ content.itemsRecapNote }}</p>
        </div>
        <p class="items-recap__value">{{ content.totalValue }}</p>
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
              <dd v-if="content.invoiceDate">
                {{ content.invoiceDate }} <span class="date-demo">(демо)</span>
              </dd>
              <dd v-else>—</dd>
            </div>
            <div class="invoice-meta__item">
              <dt>Сумма счёта</dt>
              <dd>{{ content.invoiceAmount }}</dd>
            </div>
            <div class="invoice-meta__item">
              <dt>Состав счёта</dt>
              <dd>{{ content.invoiceComposition }}</dd>
            </div>
          </dl>

          <p class="invoice-card__note">{{ content.invoiceCardNote }}</p>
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
