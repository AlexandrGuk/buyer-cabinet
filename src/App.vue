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
  DEMO_PAYMENT_NOTE,
  INVOICE_SUPPLIER,
  PAYMENT_LABELS,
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
  isDemoPaid.value ? DEMO_INVOICE_NOTE : orderData.invoice.note,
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
    <div class="container">
      <p class="eyebrow">Учебный прототип</p>
      <h1 class="site-title">Кабинет покупателя</h1>
      <p class="site-subtitle">Статус заявки, подобранные товары и счёт в одном месте</p>
    </div>
  </header>

  <main id="main-content" class="container page" tabindex="-1">
    <section class="order-hero" aria-labelledby="order-title">
      <div class="order-hero__main">
        <p class="eyebrow">Ваша заявка</p>
        <h2 id="order-title" class="order-title">Заявка №{{ orderData.number }}</h2>
        <p class="order-lead">
          Заявка в обработке: подобрано {{ summary.processedCount }} из {{ summary.totalCount }}
          позиций. Следующее действие покупателя — скачать счёт PDF.
        </p>

        <div class="status-grid">
          <div class="status-card">
            <p class="status-card__label">Обработка заявки</p>
            <p class="status-card__value">
              <span class="status-dot status-dot--progress" aria-hidden="true"></span>
              В обработке
            </p>
            <p class="status-card__detail">
              Текущий этап — «Подбор товаров»: {{ summary.processedCount }} из
              {{ summary.totalCount }} позиций.
            </p>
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
              {{ isDemoPaid ? DEMO_PAYMENT_NOTE : PROTOTYPE_PAYMENT_NOTE }}
            </p>
          </div>
        </div>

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

      <aside class="order-hero__action" aria-labelledby="action-title">
        <p class="action-eyebrow">Следующее действие</p>
        <h3 id="action-title" class="action-title">Счёт {{ orderData.invoice.number }}</h3>
        <p class="action-text">
          Счёт на {{ summary.processedCount }} подобранных позиций уже доступен для скачивания.
          Позиция {{ pendingId }} в него пока не входит.
        </p>

        <DownloadInvoiceLink :href="invoiceHref" :filename="orderData.invoice.filename" />

        <p
          class="action-note"
          :class="{ 'action-note--demo': isDemoPaid }"
          data-testid="invoice-action-note"
        >
          {{ invoiceActionNote }}
        </p>
        <p class="action-meta">Файл {{ orderData.invoice.filename }} · PDF</p>
      </aside>

      <DemoPanel
        v-model="demoPaymentStatus"
        class="order-hero__demo"
        :processed-count="summary.processedCount"
        :total-count="summary.totalCount"
      />
    </section>

    <section class="section" aria-labelledby="next-title">
      <div class="section-heading">
        <p class="eyebrow">Порядок действий</p>
        <h2 id="next-title" class="section-title">Что дальше</h2>
      </div>

      <ol class="steps-list" role="list">
        <li class="step-card">
          <span class="step-card__num" aria-hidden="true">1</span>
          <div class="step-card__body">
            <h3 class="step-card__title">Скачать счёт PDF</h3>
            <p>
              Счёт {{ orderData.invoice.number }} на {{ summary.processedCount }} подобранных
              позиций уже доступен для скачивания.
            </p>
          </div>
        </li>
        <li class="step-card">
          <span class="step-card__num" aria-hidden="true">2</span>
          <div class="step-card__body">
            <h3 class="step-card__title">
              Дождаться обработки позиции {{ pendingId }}
            </h3>
            <p>
              Позиция {{ pendingId }} «{{ pendingItem?.clientName }}» ожидает подбора. Она не
              входит в текущий счёт и итог; после её обработки итог может измениться.
            </p>
          </div>
        </li>
        <li class="step-card step-card--notice">
          <span class="step-card__num" aria-hidden="true">3</span>
          <div class="step-card__body">
            <h3 class="step-card__title">Оплата в прототипе не проводится</h3>
            <p>
              Реальная оплата по счёту в учебном интерфейсе недоступна. В демо-режиме статус
              оплаты меняется только на экране.
            </p>
          </div>
        </li>
      </ol>
    </section>

    <section class="section" aria-labelledby="progress-title">
      <div class="section-heading">
        <p class="eyebrow">Статусы</p>
        <h2 id="progress-title" class="section-title">Обработка заявки</h2>
        <p class="section-lead">
          Обработка заявки и оплата — два отдельных процесса. Ниже видно, какие этапы обработки
          пройдены, какой идёт сейчас и что ожидается дальше.
        </p>
      </div>

      <div class="progress-grid">
        <ProcessingTimeline :stages="stages" />
        <PaymentBlock :status="demoPaymentStatus" />
      </div>
    </section>

    <section class="section" aria-labelledby="invoice-title">
      <div class="section-heading">
        <p class="eyebrow">Документ</p>
        <h2 id="invoice-title" class="section-title">Счёт и предложение</h2>
      </div>

      <div class="card invoice-card">
        <div class="invoice-card__info">
          <div class="invoice-card__head">
            <h3 class="invoice-card__title">Счёт {{ orderData.invoice.number }}</h3>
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
              <dd>{{ summary.processedCount }} подобранных позиций из {{ summary.totalCount }}</dd>
            </div>
          </dl>

          <p class="invoice-card__note">
            Счёт {{ orderData.invoice.number }} на {{ summary.processedCount }} подобранных позиций
            уже действителен. Позиция {{ pendingId }} в него не входит и будет добавлена позже.
            Оплата в прототипе не проводится.
          </p>
        </div>

        <div class="invoice-card__action">
          <DownloadInvoiceLink :href="invoiceHref" :filename="orderData.invoice.filename" />
          <p
            class="action-note"
            :class="{ 'action-note--demo': isDemoPaid }"
            data-testid="invoice-card-note"
          >
            {{ invoiceActionNote }}
          </p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="items-title">
      <div class="section-heading section-heading--row">
        <div>
          <p class="eyebrow">Состав заявки</p>
          <h2 id="items-title" class="section-title">Товарные позиции</h2>
        </div>
        <p class="items-summary">
          <span>Подобрано {{ summary.processedCount }} из {{ summary.totalCount }}</span>
          <span class="items-summary__sep" aria-hidden="true">·</span>
          <span>Ожидает подбора: {{ summary.pendingItems.length }}</span>
        </p>
      </div>

      <OrderItems :items="orderData.items" />

      <div class="items-recap" data-testid="items-total">
        <div>
          <p class="items-recap__label">
            Итог по {{ summary.processedCount }} подобранным позициям
          </p>
          <p class="items-recap__note">
            Позиция {{ pendingId }} не входит в итог. После обработки позиции {{ pendingId }} итог
            может измениться.
          </p>
        </div>
        <p class="items-recap__value">{{ summary.totalFormatted }}</p>
      </div>
    </section>

    <section class="section" aria-labelledby="payer-title">
      <div class="section-heading">
        <p class="eyebrow">Реквизиты</p>
        <h2 id="payer-title" class="section-title">Плательщик</h2>
      </div>
      <PayerDetails :payer="orderData.payer" />
    </section>
  </main>

  <footer class="site-footer">
    <div class="container site-footer__inner">
      <p class="site-footer__title">Кабинет покупателя · учебный прототип</p>
      <p class="site-footer__text">
        Все данные, реквизиты и документы вымышленные и предназначены только для демонстрации.
        Оплата в прототипе не проводится; демо-статус оплаты меняется только в интерфейсе.
      </p>
    </div>
  </footer>
</template>
