import rawOrder from '../data/order.json'

export type DemoPaymentStatus = 'unpaid' | 'paid'
export type OrderItemStatus = 'matched' | 'pending'

export interface OrderItem {
  id: number
  clientName: string
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: OrderItemStatus
}

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
  isFictional: boolean
  note: string
}

export interface Invoice {
  number: string
  filename: string
  url: string
  isTraining: boolean
  note: string
}

export interface Order {
  number: string
  paymentStatus: DemoPaymentStatus
  processedCount: number
  totalCount: number
  currency: string
  totalKopecks: number
  payer: Payer
  invoice: Invoice
  items: OrderItem[]
  processingNote: string
}

/** Исходные учебные данные заявки. Файл src/data/order.json не изменяется. */
export const orderData = rawOrder as Order

export const NBSP = '\u00A0'

/** Демонстрационные даты, привязанные к дате счёта 19.12.2026. */
export const DEMO_DATES = {
  requestReceived: '18.12.2026',
  matching: '19.12.2026',
  invoice: '19.12.2026',
} as const

export const INVOICE_SUPPLIER = 'ООО Учебный поставщик (вымышленная организация)'

export const PAYMENT_LABELS: Record<DemoPaymentStatus, string> = {
  unpaid: 'Не оплачено',
  paid: 'Оплачено',
}

export const PROTOTYPE_PAYMENT_NOTE = 'Оплата в прототипе не проводится.'

/** Статус оплаты в верхнем блоке заявки (paid). */
export const DEMO_PAYMENT_STATUS_NOTE = 'Оплата не проводилась.'

/** Примечание в блоке оплаты (paid). */
export const DEMO_PAYMENT_NOTE = 'Оплата не проводилась. Статус изменён только в интерфейсе.'

/** Заметка у кнопки скачивания в состоянии «Не оплачено». */
export const PROTOTYPE_INVOICE_NOTE = 'Учебный счёт.'

/** Заметка у кнопки скачивания в верхнем блоке (paid). */
export const DEMO_INVOICE_NOTE =
  'Демо: оплата не проводилась. Скачиваемый PDF — исходный учебный счёт со статусом «не оплачено».'

function groupThousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
}

/** Форматирует копейки как сумму с двумя знаками: 203800 → «2 038,00 ₽». */
export function formatKopecks(kopecks: number): string {
  const rubles = Math.floor(kopecks / 100)
  const cents = String(kopecks % 100).padStart(2, '0')
  return `${groupThousands(rubles)},${cents}${NBSP}₽`
}

/** Форматирует итог в целых рублях: 13178600 → «131 786 ₽». */
export function formatWholeRubles(kopecks: number): string {
  return `${groupThousands(Math.round(kopecks / 100))}${NBSP}₽`
}

export interface OrderSummary {
  matchedItems: OrderItem[]
  pendingItems: OrderItem[]
  processedCount: number
  totalCount: number
  totalKopecks: number
  totalFormatted: string
}

/** Сумма lineTotalKopecks только по подобранным (matched) позициям. */
export function calculateTotalKopecks(items: readonly OrderItem[]): number {
  return items.reduce((total, item) => {
    if (item.status !== 'matched' || item.lineTotalKopecks === null) {
      return total
    }
    return total + item.lineTotalKopecks
  }, 0)
}

export function summarizeOrder(items: readonly OrderItem[]): OrderSummary {
  const matchedItems = items.filter((item) => item.status === 'matched')
  const pendingItems = items.filter((item) => item.status !== 'matched')
  const totalKopecks = calculateTotalKopecks(items)

  return {
    matchedItems,
    pendingItems,
    processedCount: matchedItems.length,
    totalCount: items.length,
    totalKopecks,
    totalFormatted: formatWholeRubles(totalKopecks),
  }
}

export type StageState = 'done' | 'current' | 'future'

export interface ProcessingStage {
  id: 'received' | 'matching' | 'offer' | 'completed'
  title: string
  state: StageState
  stateLabel: string
  date: string | null
  detail: string | null
}

/** Четыре этапа обработки заявки для текущего состояния «Подбор товаров» (9 из 10). */
export function getProcessingStages(summary: OrderSummary): ProcessingStage[] {
  return [
    {
      id: 'received',
      title: 'Заявка получена',
      state: 'done',
      stateLabel: 'Пройден',
      date: DEMO_DATES.requestReceived,
      detail: null,
    },
    {
      id: 'matching',
      title: 'Подбор товаров',
      state: 'current',
      stateLabel: 'Текущий этап',
      date: DEMO_DATES.matching,
      detail: `${summary.processedCount} из ${summary.totalCount} позиций.`,
    },
    {
      id: 'offer',
      title: 'Предложение готово',
      state: 'future',
      stateLabel: 'Ожидается',
      date: null,
      detail: null,
    },
    {
      id: 'completed',
      title: 'Завершено',
      state: 'future',
      stateLabel: 'Ожидается',
      date: null,
      detail: null,
    },
  ]
}

export function demoStateLabel(
  processedCount: number,
  totalCount: number,
  status: DemoPaymentStatus,
): string {
  return `Подбор ${processedCount}/${totalCount} · ${PAYMENT_LABELS[status]}`
}

/** Ссылка на локальный PDF с учётом base URL Vite. */
export function resolveInvoiceHref(baseUrl: string, filename: string): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${base}${encodeURIComponent(filename)}`
}
