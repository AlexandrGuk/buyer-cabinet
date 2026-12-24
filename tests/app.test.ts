import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App.vue'
import {
  DEMO_INVOICE_NOTE,
  DEMO_PAYMENT_NOTE,
  DEMO_PAYMENT_STATUS_NOTE,
  NBSP,
  PROTOTYPE_INVOICE_NOTE,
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

function processingButtons(wrapper: VueWrapper) {
  return wrapper.findAll('[data-demo-processing]')
}

function paymentButtons(wrapper: VueWrapper) {
  return wrapper.findAll('[data-demo-payment]')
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
    expect(text).toContain('Оплата в прототипе не проводится.')
    expect(text).toContain('Обработка заявки')
    expect(text).toContain('Подбор товаров')
    expect(text).toContain('9 из 10 позиций.')
    expect(cleanText(wrapper.get('.status-card').text())).toContain(
      'Действий от вас пока не требуется.',
    )
    expect(text).toContain('Итог по 9 подобранным позициям')
    expect(text).toContain('После обработки позиции 10 итог может измениться.')
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(`131${NBSP}786${NBSP}₽`)

    // Компоновка hero: слева заголовок → статусы → лента этапов → итог; справа CTA → оплата.
    const heroMain = wrapper.get('.order-hero__main')
    expect(Array.from(heroMain.element.children).map((el) => el.className)).toEqual([
      'order-title',
      'status-grid',
      'timeline-card',
      'total-block',
    ])
    const heroSide = wrapper.get('.order-hero__side')
    expect(Array.from(heroSide.element.children).map((el) => el.className)).toEqual([
      'order-hero__action',
      'card payment-card',
    ])
    expect(heroSide.get('.order-hero__action').findAll('a[download]')).toHaveLength(1)
    expect(heroSide.get('[data-testid="payment-block"]').element.tagName).toBe('ASIDE')
    expect(wrapper.findAll('.order-hero .timeline-card')).toHaveLength(1)
    expect(wrapper.findAll('.order-hero [data-testid="payment-block"]')).toHaveLength(1)

    // Шапка: только H1; панель состояний — в оранжевой плашке с тегом «Демо»;
    // в карточке заявки демо-блока и его кнопок нет.
    const header = wrapper.get('.site-header')
    expect(Array.from(header.get('.site-header__inner').element.children).map((el) => el.className)).toEqual([
      'site-title',
    ])
    const banner = wrapper.get('.demo-banner')
    expect(cleanText(banner.get('.demo-banner__badge').text())).toBe('Демо')
    expect(cleanText(banner.get('.demo-banner__line p').text())).toBe(
      'Учебные данные. Не для реальной оплаты.',
    )
    expect(header.findAll('.demo-toggle__btn')).toHaveLength(0)
    expect(banner.findAll('.demo-toggle__btn')).toHaveLength(6)
    expect(processingButtons(wrapper)).toHaveLength(4)
    expect(paymentButtons(wrapper)).toHaveLength(2)
    expect(banner.get('[role="group"][aria-labelledby="demo-processing-label"]').findAll('button')).toHaveLength(4)
    expect(banner.get('[role="group"][aria-labelledby="demo-payment-label"]').findAll('button')).toHaveLength(2)
    expect(wrapper.findAll('.order-hero .demo-panel')).toHaveLength(0)
    expect(wrapper.findAll('.order-hero .demo-toggle__btn')).toHaveLength(0)
    expect(wrapper.findAll('.order-hero [data-demo-processing], .order-hero [data-demo-payment]')).toHaveLength(0)

    const demoPanel = banner.get('.demo-panel')
    expect(demoPanel.element.tagName).toBe('DIV')
    expect(demoPanel.attributes('role')).toBe('group')
    expect(demoPanel.attributes('aria-labelledby')).toBe('demo-panel-title')
    const demoTitle = banner.get('#demo-panel-title')
    expect(demoTitle.element.tagName).toBe('P')
    expect(demoTitle.classes()).toContain('demo-panel__title')
    expect(cleanText(demoTitle.text())).toBe('Демо-состояния')
    expect(cleanText(banner.get('.demo-panel__text').text())).toBe(
      'Обработка и оплата переключаются независимо.',
    )
    // Вне оранжевой плашки слово «демо» не выводится.
    expect(cleanText(header.text()).toLowerCase()).not.toContain('демо')
    expect(cleanText(wrapper.get('main').text()).toLowerCase()).not.toContain('демо')

    // Порядок фокуса в DOM: skip-link → 4 этапа обработки → 2 статуса оплаты → CTA в hero.
    expect(wrapper.findAll('a[href], button').map((el) => cleanText(el.text()))).toEqual([
      'Перейти к содержимому',
      'Заявка получена · 0/10',
      'Подбор товаров · 9/10',
      'Предложение готово · 10/10',
      'Завершено · 10/10',
      'Не оплачено',
      'Оплачено',
      'Скачать счёт PDF',
    ])

    // CTA-карточка: заголовок h3#action-title — первый элемент, без надзаголовка-eyebrow.
    const action = wrapper.get('.order-hero__action')
    expect(action.attributes('aria-labelledby')).toBe('action-title')
    const actionTitle = action.get('#action-title')
    expect(actionTitle.element.tagName).toBe('H3')
    expect(action.element.firstElementChild).toBe(actionTitle.element)
    expect(action.find('.action-eyebrow').exists()).toBe(false)
    expect(cleanText(action.text())).not.toContain('Ваше следующее действие')
    // Состав CTA-карточки по порядку: заголовок → текст → кнопка → заметка → имя файла.
    expect(Array.from(action.element.children).map((el) => cleanText(el.textContent ?? ''))).toEqual([
      'Счёт DEMO-853933',
      'Счёт на 9 позиций. Позицию 10 добавим позже.',
      'Скачать счёт PDF',
      'Учебный счёт.',
      'invoice-demo.pdf',
    ])

    // Следующий шаг и действие покупателя показаны компактно в ленте этапов и карточке обработки;
    // отдельной секции «Что дальше» со списком шагов и прогресс-грида нет.
    expect(wrapper.find('section[aria-labelledby="next-title"]').exists()).toBe(false)
    expect(wrapper.find('#next-title').exists()).toBe(false)
    expect(wrapper.findAll('.steps-list, .step-card')).toHaveLength(0)
    expect(cleanText(wrapper.get('.timeline-card__next').text())).toBe(
      'Что дальше: после подбора позиции 10 появится итоговое предложение и счёт по всем позициям.',
    )
    expect(text).not.toContain('Ваше следующее действие')
    expect(text).not.toContain('Дождаться обработки позиции 10')
    expect(text).not.toContain('Счёт DEMO-853933 уже готов.')
    expect(wrapper.find('section[aria-labelledby="progress-title"]').exists()).toBe(false)
    expect(wrapper.find('#progress-title').exists()).toBe(false)
    expect(wrapper.find('.progress-grid').exists()).toBe(false)
    expect(text).not.toContain('Обработка и оплата идут отдельно.')

    // Порядок секций: заявка → товарные позиции → счёт → плательщик; H2 — ровно четыре.
    expect(wrapper.findAll('main > section').map((section) => section.attributes('aria-labelledby'))).toEqual([
      'order-title',
      'items-title',
      'invoice-title',
      'payer-title',
    ])
    expect(wrapper.findAll('h2').map((heading) => cleanText(heading.text()))).toEqual([
      'Заявка №853933',
      'Товарные позиции',
      'Счёт DEMO-853933',
      'Плательщик',
    ])

    // B3: в футере осталась только одна строка.
    expect(cleanText(wrapper.get('.site-footer').text())).toBe(
      'Кабинет покупателя · учебный прототип',
    )
    expect(text).not.toContain('Данные и документы вымышленные')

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
    expect(text).not.toContain('10 из 10')
  })

  it('содержит переключатели четырёх этапов обработки и двух статусов оплаты', () => {
    const wrapper = mountApp()
    const processing = processingButtons(wrapper)
    const payment = paymentButtons(wrapper)

    expect(processing).toHaveLength(4)
    expect(payment).toHaveLength(2)
    expect(processing.map((button) => cleanText(button.text()))).toEqual([
      'Заявка получена · 0/10',
      'Подбор товаров · 9/10',
      'Предложение готово · 10/10',
      'Завершено · 10/10',
    ])
    expect(payment.map((button) => cleanText(button.text()))).toEqual(['Не оплачено', 'Оплачено'])
    expect(processing.map((button) => button.attributes('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ])
    expect(payment.map((button) => button.attributes('aria-pressed'))).toEqual(['true', 'false'])
    expect(wrapper.findAll('.demo-banner .demo-toggle__btn')).toHaveLength(6)
    expect(wrapper.findAll('.site-header .demo-toggle__btn')).toHaveLength(0)
    expect(wrapper.findAll('.order-hero .demo-toggle__btn')).toHaveLength(0)
    expect(cleanText(wrapper.get('.demo-panel').text())).toContain('Демо-состояния')
    expect(cleanText(wrapper.get('.demo-panel').text())).toContain(
      'Обработка и оплата переключаются независимо.',
    )
    expect(cleanText(wrapper.get('.demo-panel').text())).toContain(
      'Показано состояние: Подбор товаров · 9/10 · Не оплачено',
    )
    // Строка «Показано состояние» скрыта визуально, но остаётся live-регионом для скринридеров.
    const current = wrapper.get('.demo-panel__current')
    expect(current.attributes('aria-live')).toBe('polite')
    expect(current.classes()).toContain('sr-only')
  })

  it('показывает единственную ссылку «Скачать счёт PDF» на локальный invoice-demo.pdf', () => {
    const wrapper = mountApp()
    const links = wrapper.findAll('a[download]')

    const expectedHref = `${import.meta.env.BASE_URL}invoice-demo.pdf`

    // B5: единственный CTA — в верхнем блоке заявки; в карточке счёта кнопки нет.
    expect(links).toHaveLength(1)
    const [link] = links
    expect(cleanText(link.text())).toBe('Скачать счёт PDF')
    expect(link.attributes('download')).toBe('invoice-demo.pdf')
    expect(link.attributes('href')).toBe(expectedHref)
    expect(link.attributes('href')).toMatch(/(^|\/)invoice-demo\.pdf$/)
    expect(link.attributes('href')).not.toContain('/materials/')
    expect(wrapper.get('.order-hero__action a[download]').attributes('href')).toBe(expectedHref)

    expect(wrapper.find('.invoice-card__action').exists()).toBe(false)
    expect(wrapper.find('[data-testid="invoice-card-note"]').exists()).toBe(false)
    expect(wrapper.findAll('.invoice-card a')).toHaveLength(0)
    expect(wrapper.findAll('.invoice-card button')).toHaveLength(0)
    expect(wrapper.findAll('button')).toHaveLength(6)

    // B4: короткая заметка у кнопки в unpaid-состоянии.
    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toBe(
      PROTOTYPE_INVOICE_NOTE,
    )
    expect(PROTOTYPE_INVOICE_NOTE).toBe('Учебный счёт.')
  })

  it('показывает карточку счёта с поставщиком, датой и учебными пометками', () => {
    const wrapper = mountApp()
    const text = cleanText(wrapper.text())
    const invoiceFields = definitionPairs(wrapper, '.invoice-meta .invoice-meta__item')

    expect(invoiceFields).toEqual([
      { term: 'Поставщик', value: 'ООО Учебный поставщик (вымышленная организация)' },
      { term: 'Дата счёта', value: '19.12.2026' },
      { term: 'Сумма счёта', value: '131 786 ₽' },
      { term: 'Состав счёта', value: '9 позиций из 10' },
    ])

    // B2: секция подписана H2-заголовком самой карточки, отдельного section-heading нет.
    const section = wrapper.get('section[aria-labelledby="invoice-title"]')
    const title = section.get('#invoice-title')
    expect(title.element.tagName).toBe('H2')
    expect(title.classes()).toContain('invoice-card__title')
    expect(cleanText(title.text())).toBe('Счёт DEMO-853933')
    expect(section.findAll('h2')).toHaveLength(1)
    expect(section.find('.section-heading').exists()).toBe(false)
    expect(section.findAll('h3')).toHaveLength(0)
    expect(text).not.toContain('Счёт и предложение')

    // B5: в карточке только сведения о счёте — без второго CTA и без заметок у кнопки.
    const invoiceText = cleanText(wrapper.get('.invoice-card').text())
    expect(invoiceText).toContain('Учебный документ')
    expect(invoiceText).toContain(
      'Счёт на 9 позиций уже действителен. Позицию 10 добавим после подбора.',
    )
    expect(invoiceText).not.toContain('Оплата в прототипе')
    expect(invoiceText).not.toContain('Скачать счёт PDF')
    expect(invoiceText).not.toContain('Учебный счёт.')
    expect(wrapper.find('.invoice-card a, .invoice-card button').exists()).toBe(false)
  })

  it('показывает 4 этапа обработки лентой внутри hero и отдельный блок оплаты под CTA', () => {
    const wrapper = mountApp()
    const stages = wrapper.findAll('.timeline__item')

    // Лента этапов — в левой колонке hero, между статус-карточками и итогом.
    const timeline = wrapper.get('.order-hero__main .timeline-card')
    expect(timeline.attributes('class')).toBe('timeline-card')
    expect(timeline.findAll('.timeline__item')).toHaveLength(4)
    expect(timeline.findAll('.timeline__item')).toHaveLength(stages.length)
    expect(cleanText(timeline.get('.timeline-card__next').text())).toContain('Что дальше:')
    expect(cleanText(timeline.get('.timeline-card__next').text())).toContain(
      'после подбора позиции 10 появится итоговое предложение и счёт по всем позициям.',
    )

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
    expect(cleanText(stages[0].text())).toContain('18.12.2026')
    expect(cleanText(stages[0].text())).not.toContain('демо')
    expect(cleanText(stages[1].text())).toContain('Текущий этап')
    expect(cleanText(stages[1].text())).toContain('9 из 10 позиций.')
    expect(cleanText(stages[1].text())).not.toContain('Подобрано 9 из 10')
    expect(cleanText(stages[1].text())).toContain('19.12.2026')
    expect(cleanText(stages[1].text())).not.toContain('демо')
    expect(stages[1].attributes('aria-current')).toBe('step')

    for (const future of stages.slice(2)) {
      expect(cleanText(future.text())).toContain('Ожидается')
      expect(future.text()).not.toMatch(/\d{2}\.\d{2}\.\d{4}/)
      expect(future.attributes('aria-current')).toBeUndefined()
    }

    // Блок оплаты — в правой колонке hero, под карточкой CTA.
    const heroSide = wrapper.get('.order-hero__side')
    expect(heroSide.findAll('.order-hero__action')).toHaveLength(1)
    expect(heroSide.findAll('[data-testid="payment-block"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-testid="payment-block"]')).toHaveLength(1)
    expect(wrapper.get('[data-testid="payment-block"]').classes()).toContain('payment-card')

    const payment = cleanText(wrapper.get('[data-testid="payment-block"]').text())
    expect(payment).toContain('Оплата')
    expect(payment).toContain('Не оплачено')
    expect(payment).toContain('Оплачено')
    expect(payment).not.toContain('Текущий статус')
    expect(payment).not.toContain('Ожидается')
    expect(payment).not.toContain('Пройден')
    expect(payment).toContain(PROTOTYPE_PAYMENT_NOTE)
    expect(payment).not.toContain('Отдельный от обработки процесс')
    expect(payment).not.toContain('Статус оплаты не меняет этап')

    // В блоке оплаты просто два состояния: активное выделено, подписи-этапы не выводятся.
    const paymentStates = wrapper.findAll('.payment-state')
    expect(paymentStates).toHaveLength(2)
    expect(paymentStates.map((state) => cleanText(state.text()))).toEqual([
      'Не оплачено',
      'Оплачено',
    ])
    expect(paymentStates[0].classes()).toContain('payment-state--unpaid')
    expect(paymentStates[1].classes()).toContain('payment-state--inactive')
    expect(paymentStates[0].attributes('aria-current')).toBe('true')
    expect(paymentStates[1].attributes('aria-current')).toBeUndefined()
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
        expect(rowText).toContain('Товар поставщика')
        expect(rowText).toContain('SKU')
        expect(rowText).not.toContain('Предложенный товар поставщика')
        expect(rowText).not.toContain('SKU поставщика')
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
    expect(pendingText).not.toContain('Не входит в итог.')
    expect(pendingText).not.toContain('Цена, сумма и срок')
    expect(pending.find('.item-row__pending-note').exists()).toBe(false)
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
      { term: 'Организация', value: 'ООО Учебный покупатель' },
      { term: 'ИНН', value: '0000000000' },
      { term: 'КПП', value: '000000000' },
      { term: 'Адрес', value: 'Учебный адрес, дом 0' },
      { term: 'Email', value: 'buyer@example.com' },
    ])
    expect(payerNote).toContain('Вымышленные учебные реквизиты.')
    expect(payerNote).not.toContain('Не для реальных платежей')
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
    const invoiceCardBefore = wrapper.get('.invoice-card').element.outerHTML
    const pdfLinksBefore = wrapper.findAll('a[download]').map((link) => link.attributes('href'))
    expect(pdfLinksBefore).toHaveLength(1)

    expect(processingBefore).toContain('Подбор товаров')
    expect(processingBefore).toContain('9 из 10 позиций.')
    expect(totalBefore).toBe(`131${NBSP}786${NBSP}₽`)

    await paymentButtons(wrapper)[1].trigger('click')

    const [unpaidButton, paidButton] = paymentButtons(wrapper)
    expect(unpaidButton.attributes('aria-pressed')).toBe('false')
    expect(paidButton.attributes('aria-pressed')).toBe('true')
    expect(cleanText(wrapper.get('.demo-panel').text())).toContain(
      'Показано состояние: Подбор товаров · 9/10 · Оплачено',
    )

    // Демо-панель остаётся в оранжевой плашке: H1, подписи и число кнопок не меняются.
    expect(cleanText(wrapper.get('.site-header .site-title').text())).toBe('Кабинет покупателя')
    expect(cleanText(wrapper.get('.demo-banner__badge').text())).toBe('Демо')
    expect(cleanText(wrapper.get('.demo-panel__title').text())).toBe('Демо-состояния')
    expect(cleanText(wrapper.get('.demo-panel__text').text())).toBe(
      'Обработка и оплата переключаются независимо.',
    )
    expect(wrapper.findAll('.demo-banner .demo-toggle__btn')).toHaveLength(6)
    expect(wrapper.findAll('.site-header .demo-toggle__btn')).toHaveLength(0)
    expect(wrapper.findAll('.order-hero .demo-toggle__btn')).toHaveLength(0)

    const paymentStatus = cleanText(wrapper.get('[data-testid="payment-status"]').text())
    expect(paymentStatus).toContain('Оплачено')
    expect(paymentStatus).toContain(DEMO_PAYMENT_STATUS_NOTE)
    expect(paymentStatus).not.toContain(DEMO_PAYMENT_NOTE)
    expect(paymentStatus).not.toContain('Не оплачено')
    expect(paymentStatus.toLowerCase()).not.toContain('демо')

    // Единственная кнопка (в hero) меняет заметку на демо-пояснение; карточка счёта не меняется.
    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toBe(
      DEMO_INVOICE_NOTE,
    )
    expect(wrapper.find('[data-testid="invoice-card-note"]').exists()).toBe(false)
    expect(wrapper.findAll('.invoice-card a')).toHaveLength(0)

    const paymentBlock = cleanText(wrapper.get('[data-testid="payment-block"]').text())
    expect(paymentBlock).toContain('Оплачено')
    expect(paymentBlock).not.toContain('Текущий статус')
    expect(paymentBlock).not.toContain('Ожидается')
    expect(paymentBlock).not.toContain('Пройден')
    expect(paymentBlock.toLowerCase()).not.toContain('демо')
    expect(cleanText(wrapper.get('[data-testid="payment-note"]').text())).toBe(DEMO_PAYMENT_NOTE)
    const paidStates = wrapper.findAll('.payment-state')
    expect(paidStates[0].classes()).toContain('payment-state--inactive')
    expect(paidStates[1].classes()).toContain('payment-state--paid')
    expect(paidStates[1].attributes('aria-current')).toBe('true')
    expect(paidStates[0].attributes('aria-current')).toBeUndefined()

    expect(wrapper.get('[data-testid="items-list"]').element.outerHTML).toBe(itemsBefore)
    expect(wrapper.get('.timeline-card').element.outerHTML).toBe(timelineBefore)
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(totalBefore)
    expect(wrapper.get('[data-testid="items-total"]').element.outerHTML).toBe(recapBefore)
    expect(wrapper.findAll('.status-card')[0].element.outerHTML).toBe(processingBefore)
    expect(wrapper.get('.invoice-card__info').element.outerHTML).toBe(invoiceMetaBefore)
    expect(wrapper.get('.invoice-card').element.outerHTML).toBe(invoiceCardBefore)
    expect(wrapper.findAll('a[download]').map((link) => link.attributes('href'))).toEqual(
      pdfLinksBefore,
    )
    expect(wrapper.findAll('a[download]')).toHaveLength(1)

    const paidText = wrapper.get('main').text()
    expect(paidText).not.toContain('10 из 10')
    expect(paidText).not.toMatch(/\b(matched|pending|unpaid)\b/)

    await paymentButtons(wrapper)[0].trigger('click')

    expect(paymentButtons(wrapper)[0].attributes('aria-pressed')).toBe('true')
    expect(paymentButtons(wrapper)[1].attributes('aria-pressed')).toBe('false')
    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toBe(
      PROTOTYPE_INVOICE_NOTE,
    )
    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toBe(
      'Учебный счёт.',
    )
    expect(cleanText(wrapper.get('[data-testid="payment-note"]').text())).toBe(
      PROTOTYPE_PAYMENT_NOTE,
    )
    expect(cleanText(wrapper.get('[data-testid="payment-status"]').text())).toContain('Не оплачено')
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(totalBefore)
    expect(wrapper.get('[data-testid="items-list"]').element.outerHTML).toBe(itemsBefore)
    expect(wrapper.get('.timeline-card').element.outerHTML).toBe(timelineBefore)
    expect(wrapper.get('.invoice-card').element.outerHTML).toBe(invoiceCardBefore)
  })
})

describe('App: переключение этапов обработки', () => {
  it('показывает состояния 0/10, 9/10, 10/10 и завершённое, не затрагивая оплату', async () => {
    const wrapper = mountApp()

    await paymentButtons(wrapper)[1].trigger('click')

    // 0/10 — заявка только получена
    await processingButtons(wrapper)[0].trigger('click')

    expect(processingButtons(wrapper).map((button) => button.attributes('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ])
    expect(paymentButtons(wrapper).map((button) => button.attributes('aria-pressed'))).toEqual([
      'false',
      'true',
    ])
    expect(cleanText(wrapper.get('[data-testid="processing-status"]').text())).toBe(
      'Заявка получена',
    )
    expect(cleanText(wrapper.get('.status-card').text())).toContain('0 из 10 позиций.')
    expect(cleanText(wrapper.get('.status-card__action').text())).toBe(
      'Действий от вас пока не требуется.',
    )
    expect(cleanText(wrapper.get('.timeline-card__next').text())).toBe(
      'Что дальше: после получения заявки начнётся подбор товаров поставщиков.',
    )
    const receivedStages = wrapper.findAll('.timeline__item')
    expect(receivedStages[0].classes()).toContain('timeline__item--current')
    expect(receivedStages[1].classes()).toContain('timeline__item--future')
    expect(cleanText(wrapper.get('.total-block__label').text())).toBe('Итог ещё не сформирован')
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe('—')
    expect(cleanText(wrapper.get('.total-block__note').text())).toBe(
      'Итог появится после подбора товаров.',
    )
    const receivedRows = wrapper.findAll('[data-testid="items-list"] > li')
    expect(receivedRows).toHaveLength(10)
    expect(receivedRows.every((row) => cleanText(row.text()).includes('Ожидает подбора'))).toBe(true)
    expect(receivedRows.every((row) => !cleanText(row.text()).includes('₽'))).toBe(true)
    expect(wrapper.findAll('a[download]')).toHaveLength(0)
    expect(cleanText(wrapper.get('.action-text').text())).toBe(
      'Счёт появится после подбора товаров.',
    )
    expect(cleanText(wrapper.get('.invoice-card').text())).toContain('0 позиций из 10')
    expect(cleanText(wrapper.get('[data-testid="payment-status"]').text())).toContain('Оплачено')
    expect(cleanText(wrapper.get('.demo-panel__current').text())).toBe(
      'Показано состояние: Заявка получена · 0/10 · Оплачено',
    )

    // 10/10 — предложение готово (позиция 10 и итог — явно демо)
    await processingButtons(wrapper)[2].trigger('click')

    expect(cleanText(wrapper.get('[data-testid="processing-status"]').text())).toBe(
      'Предложение готово',
    )
    expect(cleanText(wrapper.get('.status-card__action').text())).toBe(
      'Предложение готово — скачайте счёт PDF.',
    )
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(`136${NBSP}786${NBSP}₽`)
    expect(cleanText(wrapper.get('.total-block__label').text())).toBe(
      'Итог по 10 подобранным позициям',
    )
    expect(wrapper.findAll('a[download]')).toHaveLength(1)
    const offerRow10 = cleanText(wrapper.get('[data-item-id="10"]').text())
    expect(offerRow10).toContain('Подобран')
    expect(offerRow10).not.toContain('демо')
    expect(offerRow10).toContain('DEMO-010')
    expect(offerRow10).toContain('1 250,00 ₽')
    expect(offerRow10).toContain('5 000,00 ₽')
    expect(cleanText(wrapper.get('.invoice-card').text())).toContain('10 позиций из 10')
    expect(cleanText(wrapper.get('.invoice-card').text())).toContain(
      'Позиция 10 и итог — учебные данные.',
    )
    expect(cleanText(wrapper.get('[data-testid="invoice-action-note"]').text())).toContain(
      'Позиция 10 и итог — учебные данные.',
    )
    expect(cleanText(wrapper.get('main').text()).toLowerCase()).not.toContain('демо')
    const offerStages = wrapper.findAll('.timeline__item')
    expect(offerStages[0].classes()).toContain('timeline__item--done')
    expect(offerStages[1].classes()).toContain('timeline__item--done')
    expect(offerStages[2].classes()).toContain('timeline__item--current')
    expect(offerStages[3].classes()).toContain('timeline__item--future')
    expect(cleanText(wrapper.get('.timeline-card__next').text())).toBe(
      'Что дальше: проверьте предложение и скачайте счёт PDF; статус оплаты отмечается отдельно.',
    )
    expect(cleanText(wrapper.get('[data-testid="payment-status"]').text())).toContain('Оплачено')

    // Завершено — все четыре этапа пройдены
    await processingButtons(wrapper)[3].trigger('click')

    expect(cleanText(wrapper.get('[data-testid="processing-status"]').text())).toBe('Завершено')
    expect(cleanText(wrapper.get('.status-card__action').text())).toBe(
      'Заявка завершена. Действий не требуется.',
    )
    const completedStages = wrapper.findAll('.timeline__item')
    expect(completedStages.every((stage) => stage.classes().includes('timeline__item--done'))).toBe(
      true,
    )
    expect(cleanText(wrapper.get('.timeline-card__next').text())).toBe(
      'Что дальше: заявка завершена; счёт PDF доступен для скачивания, статус оплаты отмечается отдельно.',
    )
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(`136${NBSP}786${NBSP}₽`)
    expect(cleanText(wrapper.get('[data-testid="payment-status"]').text())).toContain('Оплачено')

    // Возврат к исходному состоянию 9/10 — данные позиции 10 снова без предложения
    await processingButtons(wrapper)[1].trigger('click')

    expect(cleanText(wrapper.get('[data-testid="processing-status"]').text())).toBe(
      'Подбор товаров',
    )
    expect(wrapper.get('[data-testid="order-total"]').text()).toBe(`131${NBSP}786${NBSP}₽`)
    expect(wrapper.findAll('a[download]')).toHaveLength(1)
    const matchingRow10 = cleanText(wrapper.get('[data-item-id="10"]').text())
    expect(matchingRow10).toContain('Ожидает подбора')
    expect(matchingRow10).not.toContain('демо')
    expect(matchingRow10).not.toContain('₽')
  })
})
