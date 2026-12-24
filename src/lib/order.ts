import rawOrder from '../data/order.json'

export type DemoPaymentStatus = 'unpaid' | 'paid'
export type DemoProcessingState = 'received' | 'matching' | 'offer' | 'completed'
export type OrderItemStatus = 'matched' | 'pending'

export const DEMO_PROCESSING_STATES: readonly DemoProcessingState[] = [
  'received',
  'matching',
  'offer',
  'completed',
]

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
  /** Пометка демо-данных (используется только для позиции 10 в демо-состояниях 10/10). */
  isDemo?: boolean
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
  offer: '19.12.2026',
  completed: '19.12.2026',
} as const

export const INVOICE_SUPPLIER = 'ООО Учебный поставщик (вымышленная организация)'

export const PAYMENT_LABELS: Record<DemoPaymentStatus, string> = {
  unpaid: 'Не оплачено',
  paid: 'Оплачено',
}

/** Понятные названия этапов обработки для карточки статуса. */
export const PROCESSING_LABELS: Record<DemoProcessingState, string> = {
  received: 'Заявка получена',
  matching: 'Подбор товаров',
  offer: 'Предложение готово',
  completed: 'Завершено',
}

/** Подписи кнопок переключателя этапов обработки в демо-панели. */
export const DEMO_PROCESSING_LABELS: Record<DemoProcessingState, string> = {
  received: 'Заявка получена · 0/10',
  matching: 'Подбор товаров · 9/10',
  offer: 'Предложение готово · 10/10',
  completed: 'Завершено · 10/10',
}

/**
 * Явно демонстрационные данные позиции 10 для состояний 10/10.
 * В исходном order.json этих данных нет; они не используются в состоянии 9/10
 * и всегда сопровождаются пометкой «демо».
 */
export const DEMO_ITEM_10 = {
  supplierName: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 125_000,
  lineTotalKopecks: 500_000,
  shippingEta: '2-3 рабочих дня после оплаты',
} as const

export const DEMO_ITEM_NOTE = 'Позиция 10 и итог — учебные данные.'

export const PROTOTYPE_PAYMENT_NOTE = 'Оплата в прототипе не проводится.'

/** Статус оплаты в верхнем блоке заявки (paid). */
export const DEMO_PAYMENT_STATUS_NOTE = 'Оплата не проводилась.'

/** Примечание в блоке оплаты (paid). */
export const DEMO_PAYMENT_NOTE = 'Оплата не проводилась. Статус изменён только в интерфейсе.'

/** Заметка у кнопки скачивания в состоянии «Не оплачено». */
export const PROTOTYPE_INVOICE_NOTE = 'Учебный счёт.'

/** Заметка у кнопки скачивания в верхнем блоке (paid). */
export const DEMO_INVOICE_NOTE =
  'Оплата не проводилась. Скачиваемый PDF — исходный учебный счёт со статусом «не оплачено».'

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

/** Позиции заявки для выбранного демо-этапа обработки. */
export function getDemoItems(
  processing: DemoProcessingState,
  sourceItems: readonly OrderItem[] = orderData.items,
): OrderItem[] {
  if (processing === 'matching') {
    return sourceItems.map((item) => ({ ...item }))
  }

  if (processing === 'offer' || processing === 'completed') {
    return sourceItems.map((item) =>
      item.id === 10
        ? { ...item, ...DEMO_ITEM_10, status: 'matched', isDemo: true }
        : { ...item },
    )
  }

  return sourceItems.map((item) => ({
    id: item.id,
    clientName: item.clientName,
    supplierName: null,
    supplierSku: null,
    quantity: item.quantity,
    unit: item.unit,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'pending',
  }))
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

const STAGE_IDS = ['received', 'matching', 'offer', 'completed'] as const
const STAGE_TITLES = ['Заявка получена', 'Подбор товаров', 'Предложение готово', 'Завершено'] as const
const STAGE_INDEX: Record<DemoProcessingState, number> = {
  received: 0,
  matching: 1,
  offer: 2,
  completed: 3,
}

/** Четыре этапа обработки заявки для выбранного демо-этапа. */
export function getProcessingStages(
  summary: OrderSummary,
  processing: DemoProcessingState = 'matching',
): ProcessingStage[] {
  const activeIndex = STAGE_INDEX[processing]
  const allDone = processing === 'completed'

  return STAGE_IDS.map((id, index) => {
    const state: StageState =
      allDone || index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'future'
    const stateLabel =
      state === 'done' ? 'Пройден' : state === 'current' ? 'Текущий этап' : 'Ожидается'
    const dateKey = id === 'received' ? 'requestReceived' : id

    return {
      id,
      title: STAGE_TITLES[index],
      state,
      stateLabel,
      date: state === 'future' ? null : DEMO_DATES[dateKey],
      detail:
        id === 'matching' && state !== 'future'
          ? `${summary.processedCount} из ${summary.totalCount} позиций.`
          : null,
    }
  })
}

export interface DemoProcessingContent {
  statusDetail: string
  actionText: string
  nextNote: string
  totalLabel: string
  totalValue: string
  totalNote: string
  itemsRecapNote: string
  invoiceActionText: string
  invoiceCardNote: string
  invoiceDate: string | null
  invoiceAmount: string
  invoiceComposition: string
  canDownloadInvoice: boolean
}

/** Тексты и доступность счёта для выбранного демо-этапа обработки. */
export function getDemoProcessingContent(
  processing: DemoProcessingState,
  summary: OrderSummary,
): DemoProcessingContent {
  const pendingId = orderData.items.find((item) => item.status === 'pending')?.id ?? 10
  const processedId = summary.processedCount
  const totalCount = summary.totalCount

  if (processing === 'received') {
    return {
      statusDetail: `${processedId} из ${totalCount} позиций.`,
      actionText: 'Действий от вас пока не требуется.',
      nextNote: 'после получения заявки начнётся подбор товаров поставщиков.',
      totalLabel: 'Итог ещё не сформирован',
      totalValue: '—',
      totalNote: 'Итог появится после подбора товаров.',
      itemsRecapNote: `Позиции 1–${totalCount} ожидают подбора и не входят в итог.`,
      invoiceActionText: 'Счёт появится после подбора товаров.',
      invoiceCardNote: 'Счёт появится после подбора товаров.',
      invoiceDate: null,
      invoiceAmount: '—',
      invoiceComposition: `${processedId} позиций из ${totalCount}`,
      canDownloadInvoice: false,
    }
  }

  if (processing === 'matching') {
    return {
      statusDetail: `${processedId} из ${totalCount} позиций.`,
      actionText: 'Действий от вас пока не требуется.',
      nextNote: `после подбора позиции ${pendingId} появится итоговое предложение и счёт по всем позициям.`,
      totalLabel: `Итог по ${processedId} подобранным позициям`,
      totalValue: summary.totalFormatted,
      totalNote: `После обработки позиции ${pendingId} итог может измениться.`,
      itemsRecapNote: `Позиция ${pendingId} не входит в итог. После её обработки итог может измениться.`,
      invoiceActionText: `Счёт на ${processedId} позиций. Позицию ${pendingId} добавим позже.`,
      invoiceCardNote: `Счёт на ${processedId} позиций уже действителен. Позицию ${pendingId} добавим после подбора.`,
      invoiceDate: DEMO_DATES.invoice,
      invoiceAmount: summary.totalFormatted,
      invoiceComposition: `${processedId} позиций из ${totalCount}`,
      canDownloadInvoice: true,
    }
  }

  const isOffer = processing === 'offer'

  return {
    statusDetail: `${processedId} из ${totalCount} позиций.`,
    actionText: isOffer
      ? 'Предложение готово — скачайте счёт PDF.'
      : 'Заявка завершена. Действий не требуется.',
    nextNote: isOffer
      ? 'проверьте предложение и скачайте счёт PDF; статус оплаты отмечается отдельно.'
      : 'заявка завершена; счёт PDF доступен для скачивания, статус оплаты отмечается отдельно.',
    totalLabel: `Итог по ${processedId} подобранным позициям`,
    totalValue: summary.totalFormatted,
    totalNote: 'Включает учебные данные позиции 10.',
    itemsRecapNote: 'Все 10 позиций подобраны; позиция 10 и итог — учебные данные.',
    invoiceActionText: `Счёт на ${processedId} позиций. Все позиции подобраны.`,
    invoiceCardNote: `Счёт на ${processedId} позиций сформирован. Позиция 10 и итог — учебные данные.`,
    invoiceDate: DEMO_DATES.invoice,
    invoiceAmount: summary.totalFormatted,
    invoiceComposition: `${processedId} позиций из ${totalCount}`,
    canDownloadInvoice: true,
  }
}

export function demoStateLabel(
  processing: DemoProcessingState,
  payment: DemoPaymentStatus,
): string {
  return `${DEMO_PROCESSING_LABELS[processing]} · ${PAYMENT_LABELS[payment]}`
}

/** Ссылка на локальный PDF с учётом base URL Vite. */
export function resolveInvoiceHref(baseUrl: string, filename: string): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${base}${encodeURIComponent(filename)}`
}
