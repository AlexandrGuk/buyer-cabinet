import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DEMO_DATES,
  DEMO_INVOICE_NOTE,
  DEMO_ITEM_10,
  DEMO_ITEM_NOTE,
  DEMO_PAYMENT_NOTE,
  DEMO_PAYMENT_STATUS_NOTE,
  DEMO_PROCESSING_LABELS,
  INVOICE_SUPPLIER,
  NBSP,
  PAYMENT_LABELS,
  PROTOTYPE_INVOICE_NOTE,
  PROTOTYPE_PAYMENT_NOTE,
  calculateTotalKopecks,
  demoStateLabel,
  formatKopecks,
  formatWholeRubles,
  getDemoItems,
  getDemoProcessingContent,
  getProcessingStages,
  orderData,
  resolveInvoiceHref,
  summarizeOrder,
} from '../src/lib/order'

const normalize = (value: string) => value.replaceAll(NBSP, ' ')

describe('исходные данные заявки', () => {
  it('содержит заявку 853933 с 9 подобранными позициями из 10', () => {
    const summary = summarizeOrder(orderData.items)

    expect(orderData.number).toBe('853933')
    expect(orderData.processedCount).toBe(9)
    expect(orderData.totalCount).toBe(10)
    expect(summary.processedCount).toBe(9)
    expect(summary.totalCount).toBe(10)
    expect(summary.matchedItems).toHaveLength(9)
    expect(summary.pendingItems).toHaveLength(1)
    expect(summary.pendingItems[0].id).toBe(10)
    expect(orderData.items.map((item) => item.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('по умолчанию находится в состоянии «Не оплачено»', () => {
    expect(orderData.paymentStatus).toBe('unpaid')
    expect(PAYMENT_LABELS.unpaid).toBe('Не оплачено')
    expect(PAYMENT_LABELS.paid).toBe('Оплачено')
  })

  it('хранит позицию 10 без предложения, цены и срока', () => {
    const pending = orderData.items.find((item) => item.id === 10)

    expect(pending?.status).toBe('pending')
    expect(pending?.clientName).toBe('Тройник DN160/110 45°')
    expect(pending?.quantity).toBe(4)
    expect(pending?.unit).toBe('шт.')
    expect(pending?.supplierName).toBeNull()
    expect(pending?.supplierSku).toBeNull()
    expect(pending?.unitPriceKopecks).toBeNull()
    expect(pending?.lineTotalKopecks).toBeNull()
    expect(pending?.shippingEta).toBeNull()
  })

  it('содержит учебные реквизиты, счёт и пометки', () => {
    expect(orderData.invoice.number).toBe('DEMO-853933')
    expect(orderData.invoice.filename).toBe('invoice-demo.pdf')
    expect(orderData.invoice.note).toBe('Учебный счёт. Не для реальных платежей.')
    expect(orderData.payer.name).toBe('ООО Учебный покупатель')
    expect(orderData.payer.note).toBe('Вымышленные учебные реквизиты. Не для реальных платежей.')
    expect(orderData.payer.isFictional).toBe(true)
    expect(INVOICE_SUPPLIER).toBe('ООО Учебный поставщик (вымышленная организация)')
  })
})

describe('итог по подобранным позициям', () => {
  it('равен 13 178 600 копеек и складывается только из 9 matched-позиций', () => {
    const summary = summarizeOrder(orderData.items)
    const manualTotal = orderData.items
      .filter((item) => item.status === 'matched')
      .reduce((total, item) => total + (item.lineTotalKopecks ?? 0), 0)

    expect(summary.totalKopecks).toBe(13_178_600)
    expect(summary.totalKopecks).toBe(orderData.totalKopecks)
    expect(summary.totalKopecks).toBe(manualTotal)
    expect(calculateTotalKopecks(orderData.items)).toBe(13_178_600)
    expect(summary.totalFormatted).toBe(`131${NBSP}786${NBSP}₽`)
    expect(normalize(summary.totalFormatted)).toBe('131 786 ₽')
  })

  it('не учитывает ожидающую позицию, даже если бы у неё появилась сумма', () => {
    const itemsWithPendingPrice = orderData.items.map((item) =>
      item.id === 10
        ? {
            ...item,
            supplierName: 'Условный товар',
            supplierSku: 'DEMO-010',
            unitPriceKopecks: 999_999,
            lineTotalKopecks: 999_999,
            shippingEta: '1 день',
            status: 'pending' as const,
          }
        : item,
    )

    expect(calculateTotalKopecks(itemsWithPendingPrice)).toBe(13_178_600)
    expect(summarizeOrder(itemsWithPendingPrice).processedCount).toBe(9)
    expect(summarizeOrder(itemsWithPendingPrice).totalKopecks).toBe(13_178_600)
  })
})

describe('форматирование сумм', () => {
  it('форматирует цены и суммы строк с двумя знаками и русскими разделителями', () => {
    expect(formatKopecks(203_800)).toBe(`2${NBSP}038,00${NBSP}₽`)
    expect(formatKopecks(1_630_400)).toBe(`16${NBSP}304,00${NBSP}₽`)
    expect(formatKopecks(41_000)).toBe(`410,00${NBSP}₽`)
    expect(formatKopecks(9_050_000)).toBe(`90${NBSP}500,00${NBSP}₽`)
    expect(formatKopecks(123_456_789)).toBe(`1${NBSP}234${NBSP}567,89${NBSP}₽`)
    expect(normalize(formatKopecks(1_630_400))).toBe('16 304,00 ₽')
  })

  it('форматирует итог в целых рублях', () => {
    expect(formatWholeRubles(13_178_600)).toBe(`131${NBSP}786${NBSP}₽`)
    expect(normalize(formatWholeRubles(13_178_600))).toBe('131 786 ₽')
    expect(formatWholeRubles(100_000_000)).toBe(`1${NBSP}000${NBSP}000${NBSP}₽`)
  })

  it('везде использует неразрывные пробелы', () => {
    const formatted = formatKopecks(1_630_400)

    expect(formatted).not.toMatch(/ /)
    expect(formatted).toContain(NBSP)
  })
})

describe('статусная модель и подписи', () => {
  it('строит 4 этапа обработки с текущим этапом «Подбор товаров»', () => {
    const stages = getProcessingStages(summarizeOrder(orderData.items))

    expect(stages.map((stage) => stage.title)).toEqual([
      'Заявка получена',
      'Подбор товаров',
      'Предложение готово',
      'Завершено',
    ])
    expect(stages.map((stage) => stage.state)).toEqual(['done', 'current', 'future', 'future'])
    expect(stages.map((stage) => stage.stateLabel)).toEqual([
      'Пройден',
      'Текущий этап',
      'Ожидается',
      'Ожидается',
    ])
    expect(stages[0].date).toBe('18.12.2026')
    expect(stages[1].date).toBe('19.12.2026')
    expect(stages[2].date).toBeNull()
    expect(stages[3].date).toBeNull()
    expect(stages[1].detail).toBe('9 из 10 позиций.')
    expect(DEMO_DATES.invoice).toBe('19.12.2026')
  })

  it('формирует точные названия этапов обработки и демо-состояний', () => {
    expect(DEMO_PROCESSING_LABELS.received).toBe('Заявка получена · 0/10')
    expect(DEMO_PROCESSING_LABELS.matching).toBe('Подбор товаров · 9/10')
    expect(DEMO_PROCESSING_LABELS.offer).toBe('Предложение готово · 10/10')
    expect(DEMO_PROCESSING_LABELS.completed).toBe('Завершено · 10/10')
    expect(demoStateLabel('received', 'unpaid')).toBe('Заявка получена · 0/10 · Не оплачено')
    expect(demoStateLabel('matching', 'unpaid')).toBe('Подбор товаров · 9/10 · Не оплачено')
    expect(demoStateLabel('matching', 'paid')).toBe('Подбор товаров · 9/10 · Оплачено')
    expect(demoStateLabel('offer', 'unpaid')).toBe('Предложение готово · 10/10 · Не оплачено')
    expect(demoStateLabel('completed', 'paid')).toBe('Завершено · 10/10 · Оплачено')
  })

  it('содержит обязательные учебные пояснения про оплату и PDF', () => {
    expect(PROTOTYPE_PAYMENT_NOTE).toBe('Оплата в прототипе не проводится.')
    expect(DEMO_PAYMENT_STATUS_NOTE).toBe('Оплата не проводилась.')
    expect(DEMO_PAYMENT_NOTE).toBe('Оплата не проводилась. Статус изменён только в интерфейсе.')
    expect(DEMO_INVOICE_NOTE).toBe(
      'Демо: оплата не проводилась. Скачиваемый PDF — исходный учебный счёт со статусом «не оплачено».',
    )
    expect(PROTOTYPE_INVOICE_NOTE).toBe('Учебный счёт.')
    // Короткая учебная заметка не дублирует дисклеймер об оплате — он остаётся в баннере и блоках оплаты.
    expect(PROTOTYPE_INVOICE_NOTE).not.toContain('Не для реальных платежей')
    expect(orderData.invoice.note).toBe('Учебный счёт. Не для реальных платежей.')
  })
})

describe('демо-этапы обработки', () => {
  it('строит позиции и итог для состояний 0/10, 9/10 и 10/10', () => {
    const receivedItems = getDemoItems('received')
    const received = summarizeOrder(receivedItems)
    expect(received.processedCount).toBe(0)
    expect(received.pendingItems).toHaveLength(10)
    expect(received.totalKopecks).toBe(0)
    expect(receivedItems.every((item) => item.status === 'pending' && item.unitPriceKopecks === null)).toBe(true)

    const matchingItems = getDemoItems('matching')
    const matching = summarizeOrder(matchingItems)
    expect(matching.processedCount).toBe(9)
    expect(matching.totalKopecks).toBe(13_178_600)
    expect(matching.totalFormatted).toBe(`131${NBSP}786${NBSP}₽`)
    expect(matchingItems[9].unitPriceKopecks).toBeNull()
    expect(matchingItems[9].isDemo).toBeUndefined()

    const offerItems = getDemoItems('offer')
    const offer = summarizeOrder(offerItems)
    expect(offer.processedCount).toBe(10)
    expect(offer.pendingItems).toHaveLength(0)
    expect(offer.totalKopecks).toBe(13_678_600)
    expect(offer.totalFormatted).toBe(`136${NBSP}786${NBSP}₽`)
    const demoItem = offerItems.find((item) => item.id === 10)
    expect(demoItem).toMatchObject({ ...DEMO_ITEM_10, status: 'matched', isDemo: true })
    expect(demoItem?.unitPriceKopecks).toBe(125_000)
    expect(demoItem?.lineTotalKopecks).toBe(
      (demoItem?.quantity ?? 0) * (demoItem?.unitPriceKopecks ?? 0),
    )
    expect(getDemoItems('completed')).toEqual(offerItems)
  })

  it('строит этапы и тексты для каждого демо-этапа обработки', () => {
    const receivedSummary = summarizeOrder(getDemoItems('received'))
    const offerSummary = summarizeOrder(getDemoItems('offer'))

    const receivedStages = getProcessingStages(receivedSummary, 'received')
    expect(receivedStages.map((stage) => stage.state)).toEqual([
      'current',
      'future',
      'future',
      'future',
    ])
    expect(receivedStages[0].date).toBe('18.12.2026')

    const offerStages = getProcessingStages(offerSummary, 'offer')
    expect(offerStages.map((stage) => stage.state)).toEqual(['done', 'done', 'current', 'future'])
    expect(offerStages[1].detail).toBe('10 из 10 позиций.')
    expect(offerStages[2].date).toBe('19.12.2026')

    const completedStages = getProcessingStages(offerSummary, 'completed')
    expect(completedStages.map((stage) => stage.state)).toEqual(['done', 'done', 'done', 'done'])
    expect(completedStages.map((stage) => stage.stateLabel)).toEqual([
      'Пройден',
      'Пройден',
      'Пройден',
      'Пройден',
    ])

    const receivedContent = getDemoProcessingContent('received', receivedSummary)
    expect(receivedContent.canDownloadInvoice).toBe(false)
    expect(receivedContent.totalLabel).toBe('Итог ещё не сформирован')
    expect(receivedContent.totalValue).toBe('—')
    expect(receivedContent.invoiceAmount).toBe('—')
    expect(receivedContent.invoiceDate).toBeNull()

    const matchingContent = getDemoProcessingContent(
      'matching',
      summarizeOrder(getDemoItems('matching')),
    )
    expect(matchingContent).toMatchObject({
      canDownloadInvoice: true,
      totalValue: `131${NBSP}786${NBSP}₽`,
      actionText: 'Действий от вас пока не требуется.',
    })

    const offerContent = getDemoProcessingContent('offer', offerSummary)
    expect(offerContent.actionText).toBe('Предложение готово — скачайте счёт PDF.')
    expect(offerContent.totalValue).toBe(`136${NBSP}786${NBSP}₽`)
    expect(offerContent.totalNote).toBe('Включает демо-данные позиции 10.')
    expect(getDemoProcessingContent('completed', offerSummary).actionText).toBe(
      'Заявка завершена. Действий не требуется.',
    )
    expect(DEMO_ITEM_NOTE).toBe('Позиция 10 и итог — демо-данные.')
  })
})

describe('ссылка на PDF, реквизиты и статические ассеты', () => {
  it('указывает на invoice-demo.pdf с учётом base URL Vite', () => {
    expect(resolveInvoiceHref('/', 'invoice-demo.pdf')).toBe('/invoice-demo.pdf')
    expect(resolveInvoiceHref('./', 'invoice-demo.pdf')).toBe('./invoice-demo.pdf')
    expect(resolveInvoiceHref('/buyer/', 'invoice-demo.pdf')).toBe('/buyer/invoice-demo.pdf')
    expect(resolveInvoiceHref('/buyer', 'invoice-demo.pdf')).toBe('/buyer/invoice-demo.pdf')
    expect(resolveInvoiceHref('./', orderData.invoice.filename)).toBe('./invoice-demo.pdf')
    expect(resolveInvoiceHref('./', orderData.invoice.filename)).not.toContain('/materials/')
  })

  it('исходный invoice-demo.pdf скопирован байт-в-байт', () => {
    const pdf = readFileSync(resolve(process.cwd(), 'public/invoice-demo.pdf'))
    const hash = createHash('sha256').update(pdf).digest('hex').toUpperCase()

    expect(hash).toBe('2EF1A0789DF8505BD1E3615409A79B0AF3F1978F07BA7931021730A383D8C7FD')
  })

  it('подключает favicon.svg в index.html, а файл иконки существует', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')
    const svg = readFileSync(resolve(process.cwd(), 'public/favicon.svg'), 'utf8')

    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />')
    expect(svg).toContain('<svg')
    expect(svg).toContain('viewBox="0 0 64 64"')
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('<image')
  })
})
