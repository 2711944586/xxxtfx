import { A as defineComponent, F as resolve, V as ref, k as h, p as money, d as dayjs } from './index-Ba4sT9-a.js';
import { sceneImage } from './shooting-scenes.js';

// Only use the actual SKU artwork. Photos are labelled illustrations, not manufacturer samples.
export const ProductViewer = defineComponent({
  name: 'ProductViewer', props: ['model'],
  setup(props) {
    const Gear = resolve('crs-gear-image');
    const view = ref(0);
    return () => {
      const model = props.model;
      const scene = model.usageTags?.split(',')[0] || '外拍';
      const caption = ['外观示意图', '局部放大 · 外观示意图', `${scene} · 拍摄场景示意`][view.value];
      const closeup = view.value === 1 && model.coverImage?.endsWith('.svg');
      const illustration = closeup
        ? h('img', { class: 'product-closeup', src: model.coverImage, alt: `${model.name} 局部示意图` })
        : h(Gear, { src: model.coverImage, alt: model.name });
      return h('section', { class: 'product-viewer', 'aria-label': '器材展示' }, [
        h('div', { class: ['product-frame', { 'close-view': view.value === 1 }] }, [
          view.value === 2 ? sceneImage(scene) : illustration,
          h('span', { class: 'model-id' }, model.modelCode),
          h('small', { class: 'photo-label', 'aria-live': 'polite' }, caption),
        ]),
        h('div', { class: 'view-switch', role: 'group', 'aria-label': '切换器材视图' },
          ['器材外观', '局部放大', '拍摄场景'].map((name, index) => h('button', {
            type: 'button', key: name, 'aria-pressed': view.value === index,
            onClick: () => { view.value = index; },
          }, name))),
      ]);
    };
  },
});

export const QuoteReceipt = defineComponent({
  name: 'QuoteReceipt', props: ['quote'],
  setup(props) {
    function row(label, value, style = '') {
      return h('div', { class: style }, [h('span', null, label), h('b', null, money(value))]);
    }
    return () => {
      const q = props.quote;
      // Display-only subtotal. Never replace the amount quoted by the server.
      const subtotal = (Math.round(Number(q.rent) * 100) + Math.round(Number(q.deliveryFee) * 100)) / 100;
      return h('div', { class: 'receipt', 'aria-live': 'polite' }, [
        row(`租金（${q.days} 天）`, q.rent), row('配送费', q.deliveryFee),
        row('租金与配送小计', subtotal, 'receipt-subtotal'), row('押金（可退）', q.deposit),
        row('预计应付', q.total, 'receipt-total'),
      ]);
    };
  },
});

export const RentalCalendar = defineComponent({
  name: 'RentalCalendar', props: ['days', 'range'],
  setup(props) {
    return () => {
      const [start, end] = (props.range || []).map(value => value.slice(0, 10));
      return h('div', { class: 'rental-schedule' }, [
        h('p', { class: 'cal-hint' }, '每日可租数 / 总数 · 蓝框标记所选租期，实际库存以时段核对为准。'),
        h('div', { class: 'schedule-grid' }, props.days.map(day => {
          const d = dayjs.default(day.date);
          const chosen = Boolean(start && end && day.date >= start && day.date <= end);
          const level = !day.available ? 'unavailable' : day.available === 1 ? 'limited' : 'ready';
          const count = !day.available ? '已租完' : `${day.available}/${day.total}`;
          const label = day.date === start && day.date === end ? '当日' : day.date === start ? '起租' : day.date === end ? '归还' : '';
          return h('div', { class: ['date-cell', level, { chosen }], key: day.date,
            'aria-label': `${day.date}，${chosen ? '已选，' : ''}${label}，可租 ${day.available} 件，共 ${day.total} 件` }, [
            h('small', null, label || '日一二三四五六'[d.day()]), h('b', null, d.format('M/D')),
            h('span', null, count),
          ]);
        })),
      ]);
    };
  },
});
