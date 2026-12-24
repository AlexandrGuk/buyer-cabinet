import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App.vue'
import {
  DEMO_INVOICE_NOTE,
  DEMO_PAYMENT_NOTE,
  NBSP,
  PROTOTYPE_PAYMENT_NOTE,
  orderData,
} from '../src/lib/order'

const normalize = (value: string) => value.replaceAll(NBSP, ' ')
const cleanText = (value: string) => normalize(value).replace(/\s+/g, ' ').trim()

const mounted: VueWrapper[] = []

function mountApp() {
  const wrapper = mount(App)
  mounted.push(wrapper)
  return wrapper
}

function demoButtons(wrapper: VueWrapper) {
  return wrapper.findAll('[role="group"][aria-label="Демо-состояния"] button')
}

function definitionPairs(container: VueWrapper, selector: string) {
  return container.findAll(selector).map((field) => ({
    term: cleanText(field.get('dt').text()),
    value: cleanText(field.get('dd').text()),
  }))
}

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
})

describe('App: исходное состояние заявки', () => {
  it('показывает заявку, этап обработки, отдельный статус оплаты и итог', () => {
    const wrapper = mountApp()
    const text = cleanText(wrapper.text())

    expect(wrapper.get('h1').text()).toBe('Кабинет покупателя')
    expect(wrapper.get('#order-title').text()).toBe('Заявка №853933')
    expect(text).toContain('Учебные данные. Не для реальной оплаты')
    expect(text).toContain('Обработка заявки')
    expect(text).toContain('Текущий этап — «Подбор товаров»: 9 из 10 позиций')
    expect(text).toContain('Итог по 9 подобранным позициям')
    expect(text).toContain('После обработки позиции 10 итог может измениться.')
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(`131${NBSP}786${NBSP}₽`)

    const paymentStatus = cleanText(wrapper.get('[data-testid="payment-status"]').text())
    expect(paymentStatus).toContain('Оплата')
    expect(paymentStatus).toContain('Не оплачено')
    expect(paymentStatus).toContain(PROTOTYPE_PAYMENT_NOTE)
    expect(paymentStatus).not.toContain('демо')
  })

  it('не содержит кнопки оплаты, платёжных форм и сырых статусов', () => {
    const wrapper = mountApp()

    expect(wrapper.findAll('form')).toHaveLength(0)
    expect(wrapper.findAll('input, select, textarea')).toHaveLength(0)

    const controls = wrapper.findAll('button, a')
    expect(controls.length).toBeGreaterThan(0)
    expect(controls.some((control) => /оплатить/i.test(control.text()))).toBe(false)

    const text = wrapper.text()
    expect(text).not.toMatch(/\b(matched|pending|unpaid)\b/)
    expect(text).not.toContain('10/10')
    expect(text).not.toContain('10 из 10')
  })

  it('содержит ровно два демо-состояния с aria-pressed и без 10/10', () => {
    const wrapper = mountApp()
    const buttons = demoButtons(wrapper)

    expect(buttons).toHaveLength(2)
    expect(cleanText(buttons[0].text())).toBe('Подбор 9/10 · Не оплачено')
    expect(cleanText(buttons[1].text())).toBe('Подбор 9/10 · Оплачено')
    expect(buttons[0].attributes('aria-pressed')).toBe('true')
    expect(buttons[1].attributes('aria-pressed')).toBe('false')
    expect(cleanText(wrapper.get('.demo-panel').text())).toContain('Демо-состояния')
    expect(cleanText(wrapper.get('.demo-panel').text())).toContain(
      'Показано состояние: Подбор 9/10 · Не оплачено',
    )
  })

  it('показывает ссылки «Скачать счёт PDF» на локальный invoice-demo.pdf', () => {
    const wrapper = mountApp()
    const links = wrapper.findAll('a[download]')

    const expectedHref = `${import.meta.env.BASE_URL}invoice-demo.pdf`

    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(cleanText(link.text())).toBe('Скачать счёт PDF')
      expect(link.attributes('download')).toBe('invoice-demo.pdf')
      expect(link.attributes('href')).toBe(expectedHref)
      expect(link.attributes('href')).toMatch(/(^|\/)invoice-demo\.pdf$/)
      expect(link.attributes('href')).not.toContain('/materials/')
    }

    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toBe(
      'Учебный счёт. Не для реальных платежей.',
    )
    expect(cleanText(wrapper.get('[data-testid="invoice-card-note"]').text())).toBe(
      'Учебный счёт. Не для реальных платежей.',
    )
  })

  it('показывает блок счёта с поставщиком, демо-датой и учебными пометками', () => {
    const wrapper = mountApp()
    const text = cleanText(wrapper.text())
    const invoiceFields = definitionPairs(wrapper, '.invoice-meta .invoice-meta__item')

    expect(invoiceFields).toEqual([
      { term: 'Поставщик', value: 'ООО Учебный поставщик (вымышленная организация)' },
      { term: 'Дата счёта', value: '19.12.2026 (демо)' },
      { term: 'Сумма счёта', value: '131 786 ₽' },
      { term: 'Состав счёта', value: '9 подобранных позиций из 10' },
    ])
    expect(text).toContain('Счёт DEMO-853933')
    expect(cleanText(wrapper.get('.invoice-card__title').text())).toBe('Счёт DEMO-853933')
    expect(text).toContain('Счёт DEMO-853933 на 9 подобранных позиций уже действителен.')
    expect(text).toContain('Позиция 10 в него не входит и будет добавлена позже.')
    expect(text).toContain('Оплата в прототипе не проводится.')
  })

  it('показывает «Что дальше» без кнопки оплаты и выдуманных контактов', () => {
    const wrapper = mountApp()
    const nextSection = cleanText(wrapper.get('section[aria-labelledby="next-title"]').text())

    expect(nextSection).toContain('Что дальше')
    expect(nextSection).toContain('Скачать счёт PDF')
    expect(nextSection).toContain(
      'Счёт DEMO-853933 на 9 подобранных позиций уже доступен для скачивания.',
    )
    expect(nextSection).not.toContain('Покупка оплачивается')
    expect(nextSection).toContain('Дождаться обработки позиции 10')
    expect(nextSection).toContain('Оплата в прототипе не проводится')
    expect(nextSection).toContain('итог может измениться')
    expect(nextSection).not.toMatch(/телефон|почт[аеу]|менеджер/i)
  })

  it('показывает 4 этапа обработки с корректными статусами и демо-датами', () => {
    const wrapper = mountApp()
    const stages = wrapper.findAll('.timeline__item')

    expect(stages).toHaveLength(4)
    expect(stages.map((stage) => cleanText(stage.find('.timeline__title').text()))).toEqual([
      'Заявка получена',
      'Подбор товаров',
      'Предложение готово',
      'Завершено',
    ])
    expect(stages.map((stage) => stage.attributes('data-stage'))).toEqual([
      'received',
      'matching',
      'offer',
      'completed',
    ])

    expect(cleanText(stages[0].text())).toContain('Пройден')
    expect(cleanText(stages[0].text())).toContain('18.12.2026 (демо)')
    expect(cleanText(stages[1].text())).toContain('Текущий этап')
    expect(cleanText(stages[1].text())).toContain('Подобрано 9 из 10 позиций.')
    expect(cleanText(stages[1].text())).toContain('19.12.2026 (демо)')
    expect(stages[1].attributes('aria-current')).toBe('step')

    for (const future of stages.slice(2)) {
      expect(cleanText(future.text())).toContain('Ожидается')
      expect(future.text()).not.toMatch(/\d{2}\.\d{2}\.\d{4}/)
      expect(future.attributes('aria-current')).toBeUndefined()
    }

    const payment = cleanText(wrapper.get('[data-testid="payment-block"]').text())
    expect(payment).toContain('Оплата')
    expect(payment).toContain('Не оплачено')
    expect(payment).toContain('Текущий статус')
    expect(payment).toContain('Оплачено')
    expect(payment).toContain('Ожидается')
    expect(payment).toContain(PROTOTYPE_PAYMENT_NOTE)
  })

  it('выводит все 10 позиций строго по порядку с полными данными', () => {
    const wrapper = mountApp()
    const rows = wrapper.findAll('[data-testid="items-list"] > li')

    expect(rows).toHaveLength(10)
    expect(rows.map((row) => row.attributes('data-item-id'))).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
    ])

    for (const [index, item] of orderData.items.entries()) {
      const rowText = cleanText(rows[index].text())
      expect(rowText).toContain(item.clientName)
      expect(rowText).toContain(`№${item.id}`)
      expect(rowText).toContain(`${item.quantity} ${item.unit}`)

      if (item.status === 'matched') {
        expect(rowText).toContain(item.supplierName ?? '')
        expect(rowText).toContain(item.supplierSku ?? '')
        expect(rowText).toContain(item.shippingEta ?? '')
        expect(rowText).toContain('Подобран')
        expect(rowText).toContain('Позиция покупателя')
        expect(rowText).toContain('Предложенный товар поставщика')
        expect(rowText).toContain('SKU поставщика')
      }
    }

    const firstRow = cleanText(rows[0].text())
    expect(firstRow).toContain('2 038,00 ₽')
    expect(firstRow).toContain('16 304,00 ₽')
    const secondRow = cleanText(rows[1].text())
    expect(secondRow).toContain('905,00 ₽')
    expect(secondRow).toContain('28 960,00 ₽')
    const ninthRow = cleanText(rows[8].text())
    expect(ninthRow).toContain('8 621,00 ₽')
    expect(ninthRow).toContain('17 242,00 ₽')
  })

  it('показывает позицию 10 как ожидающую подбора, с прочерками и без участия в итоге', () => {
    const wrapper = mountApp()
    const pending = wrapper.get('[data-item-id="10"]')
    const pendingText = cleanText(pending.text())

    expect(pendingText).toContain('Тройник DN160/110 45°')
    expect(pendingText).toContain('Ожидает подбора')
    expect(pendingText).toContain('4 шт.')
    expect(pendingText).toContain('Не входит в итог.')
    expect(pendingText).not.toContain('₽')
    expect(pendingText).not.toContain('0,00')
    expect(pendingText.toLowerCase()).not.toContain('бесплат')
    expect(pendingText).not.toContain('Ошибка')

    expect(pending.findAll('.metric dd').map((value) => cleanText(value.text()))).toEqual([
      '4 шт.',
      '—',
      '—',
      '—',
    ])
    expect(cleanText(pending.get('.item-panel--offer .item-name').text())).toBe('—')
    expect(cleanText(pending.get('.item-panel--offer .sku-value').text())).toBe('—')
  })

  it('показывает реквизиты плательщика с пометкой о вымышленных данных', () => {
    const wrapper = mountApp()
    const payerFields = definitionPairs(wrapper, '.payer-grid .payer-field')
    const payerNote = cleanText(wrapper.get('.fictional-note').text())

    expect(payerFields).toEqual([
      { term: 'Плательщик', value: 'ООО Учебный покупатель' },
      { term: 'ИНН', value: '0000000000' },
      { term: 'КПП', value: '000000000' },
      { term: 'Адрес', value: 'Учебный адрес, дом 0' },
      { term: 'Email', value: 'buyer@example.com' },
    ])
    expect(payerNote).toContain('Вымышленные учебные реквизиты. Не для реальных платежей.')
  })
})

describe('App: переключение демо-состояний', () => {
  it('меняет только статус оплаты и пояснения, не затрагивая итог, позиции и обработку', async () => {
    const wrapper = mountApp()

    const itemsBefore = wrapper.get('[data-testid="items-list"]').element.outerHTML
    const timelineBefore = wrapper.get('.timeline-card').element.outerHTML
    const totalBefore = wrapper.get('[data-testid="order-total"]').text()
    const recapBefore = wrapper.get('[data-testid="items-total"]').element.outerHTML
    const processingBefore = wrapper.findAll('.status-card')[0].element.outerHTML
    const invoiceMetaBefore = wrapper.get('.invoice-card__info').element.outerHTML
    const pdfLinksBefore = wrapper.findAll('a[download]').map((link) => link.attributes('href'))

    expect(processingBefore).toContain('В обработке')
    expect(totalBefore).toBe(`131${NBSP}786${NBSP}₽`)

    await demoButtons(wrapper)[1].trigger('click')

    const [unpaidButton, paidButton] = demoButtons(wrapper)
    expect(unpaidButton.attributes('aria-pressed')).toBe('false')
    expect(paidButton.attributes('aria-pressed')).toBe('true')
    expect(cleanText(wrapper.get('.demo-panel').text())).toContain(
      'Показано состояние: Подбор 9/10 · Оплачено',
    )

    const paymentStatus = cleanText(wrapper.get('[data-testid="payment-status"]').text())
    expect(paymentStatus).toContain('Оплачено')
    expect(paymentStatus).toContain('демо')
    expect(paymentStatus).toContain(DEMO_PAYMENT_NOTE)
    expect(paymentStatus).not.toContain('Не оплачено')

    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toBe(
      DEMO_INVOICE_NOTE,
    )
    expect(cleanText(wrapper.get('[data-testid="invoice-card-note"]').text())).toBe(
      DEMO_INVOICE_NOTE,
    )

    const paymentBlock = cleanText(wrapper.get('[data-testid="payment-block"]').text())
    expect(paymentBlock).toContain('Оплачено')
    expect(paymentBlock).toContain('демо')
    expect(paymentBlock).toContain('Текущий статус · демо')
    expect(cleanText(wrapper.get('[data-testid="payment-note"]').text())).toBe(DEMO_PAYMENT_NOTE)

    expect(wrapper.get('[data-testid="items-list"]').element.outerHTML).toBe(itemsBefore)
    expect(wrapper.get('.timeline-card').element.outerHTML).toBe(timelineBefore)
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(totalBefore)
    expect(wrapper.get('[data-testid="items-total"]').element.outerHTML).toBe(recapBefore)
    expect(wrapper.findAll('.status-card')[0].element.outerHTML).toBe(processingBefore)
    expect(wrapper.get('.invoice-card__info').element.outerHTML).toBe(invoiceMetaBefore)
    expect(wrapper.findAll('a[download]').map((link) => link.attributes('href'))).toEqual(
      pdfLinksBefore,
    )
    expect(wrapper.findAll('a[download]')).toHaveLength(2)

    const paidText = wrapper.text()
    expect(paidText).not.toContain('10/10')
    expect(paidText).not.toContain('10 из 10')
    expect(paidText).not.toMatch(/\b(matched|pending|unpaid)\b/)

    await demoButtons(wrapper)[0].trigger('click')

    expect(demoButtons(wrapper)[0].attributes('aria-pressed')).toBe('true')
    expect(demoButtons(wrapper)[1].attributes('aria-pressed')).toBe('false')
    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toBe(
      'Учебный счёт. Не для реальных платежей.',
    )
    expect(cleanText(wrapper.get('[data-testid="payment-status"]').text())).toContain('Не оплачено')
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(totalBefore)
    expect(wrapper.get('[data-testid="items-list"]').element.outerHTML).toBe(itemsBefore)
    expect(wrapper.get('.timeline-card').element.outerHTML).toBe(timelineBefore)
  })
})
