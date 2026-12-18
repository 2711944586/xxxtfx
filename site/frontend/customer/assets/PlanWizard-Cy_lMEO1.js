import {LensLab, PackCase, CompareSheet, kitPhoto, lensInfo} from './kit-studio.js';
import {
  A as defineComponent, B as reactive, C as computed, F as resolve, L as watch, M as onMounted,
  V as ref, d as dayjs, f as dateValue, k as h, m as usages, n as api, o as useRoute, p as money,
  r as visit, s as useRouter, t as useAccount, v as message,
} from './index-Ba4sT9-a.js';
import { scenePrints } from './shooting-scenes.js';
import { buildKits, categoryNames } from './rental-kits.js';

const steps = [
  ['填写需求', '选用途、租期和取还方式'],
  ['比较推荐', '核对整套器材与费用'],
  ['确认并付款', '复核档期，提交后暂留器材'],
];
const text = (tag, value, props = null) => h(tag, props, value);
const fees = [
  ['rent', '器材租金'], ['optionFee', '选配费'], ['deliveryFee', '配送费'],
  ['subtotal', '合计（不含押金）'], ['deposit', '可退押金'], ['payable', '预计应付'],
];

export default defineComponent({
  name: 'PlanWizard',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const account = useAccount();
    const Button = resolve('el-button');
    const DatePicker = resolve('el-date-picker');
    const Input = resolve('el-input');
    const NumberInput = resolve('el-input-number');
    const Form = resolve('el-form');
    const Item = resolve('el-form-item');
    const Select = resolve('el-select');
    const Option = resolve('el-option');
    const Gear = resolve('crs-gear-image');
    const Dialog = resolve('el-dialog');
    const focal = ref(null), packing = ref(null), inventory = ref([]), pricesForCase = ref(new Map());
    const Checkbox = resolve('el-checkbox');
    const initialKeyword = [route.query.keyword].flat().find(value => typeof value === 'string');
    const form = reactive({
      mode: 'kit', usage: usages.includes(route.query.usage) ? route.query.usage : '外拍',
      keyword: initialKeyword ?? '', categoryCode: '',
      budget: undefined, ownedKind: '', mount: 'LX', deliveryMode: 'DELIVERY', returnMode: 'PICKUP_DOOR',
      range: [2, 5].map(days => dateValue(dayjs.default().add(days, 'day').hour(10).minute(0).second(0).toDate())),
    });
    const candidates = ref([]);
    const kits = ref([]);
    const selected = ref([]);
    const busy = ref(false);
    const searched = ref(false);
    const failed = ref(false);
    const partialQuote = ref(false);
    const results = ref();
    let sequence = 0;

    watch(form, () => {
      sequence++;
      packing.value = null;
      candidates.value = [];
      kits.value = [];
      selected.value = [];
      busy.value = searched.value = failed.value = partialQuote.value = false;
    }, { flush: 'sync' });

    async function search(event) {
      event?.preventDefault();
      if (busy.value) return;
      const [rentalStart, rentalEnd] = form.range ?? [];
      if (!rentalStart || !rentalEnd || rentalEnd <= rentalStart) {
        message.warning('请选择有效的起租和归还时间');
        return;
      }
      const id = ++sequence;
      const params = { rentalStart, rentalEnd, deliveryMode: form.deliveryMode, usage: form.usage };
      const filters = { keyword: form.keyword.trim() || null, categoryCode: form.categoryCode || null };
      const hasFilters = Boolean(filters.keyword || filters.categoryCode);
      busy.value = true;
      failed.value = partialQuote.value = false;
      selected.value = [];
      try {
        if (form.mode === 'single') {
          candidates.value = await api.order.searchPlans({
            ...params, ...filters, budget: form.budget ?? null,
            ownGearMount: form.ownedKind ? form.mount : null,
          }).then(rows => id === sequence ? rows : candidates.value);
        } else {
          const [rows, filtered] = await Promise.all([
            api.order.searchPlans(params),
            hasFilters ? api.order.searchPlans({ ...params, ...filters }) : null,
          ]);
          if (id !== sequence) return;
          const prices = new Map();
          const available = rows.filter(row => row.status === 'AVAILABLE' && row.available > 0);
          const quotes = await Promise.allSettled(available.map(row => api.finance.quote({
            modelId: row.modelId, start: rentalStart, end: rentalEnd, deliveryMode: params.deliveryMode,
          })));
          if (id !== sequence) return;
          quotes.forEach((quote, index) => {
            if (quote.status === 'fulfilled' && quote.value) prices.set(available[index].modelId, quote.value);
          });
          if (available.length && !prices.size) throw new Error('缺少报价');
          partialQuote.value = prices.size !== available.length;
          inventory.value = available.filter(item => prices.has(item.modelId));
          pricesForCase.value = prices;
          kits.value = buildKits(rows, prices, {
            usage: form.usage, budget: form.budget,
            owned: form.ownedKind ? { categoryCode: form.ownedKind, mount: form.mount } : null,
            allowed: filtered ? new Set(filtered.map(row => row.modelId)) : null,
          });
          candidates.value = filtered || rows;
        }
        if (id === sequence) {
          searched.value = true;
          if (event) requestAnimationFrame(() => results.value?.scrollIntoView({
            block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          }));
        }
      } catch {
        if (id === sequence) {
          failed.value = true;
          searched.value = true;
        }
      } finally {
        if (id === sequence) busy.value = false;
      }
    }

    function book(items, kit = false) {
      const query = {
        start: form.range[0], end: form.range[1], deliveryMode: form.deliveryMode, returnMode: form.returnMode,
        visitId: visit.get() ?? undefined, demandId: route.query.demandId ?? undefined,
      };
      if (kit) query.modelIds = items.map(item => item.modelId);
      else query.modelId = items[0].modelId;
      return router.push({ path: '/booking/confirm', query });
    }

    async function registerDemand(row) {
      if (!account.isLogin) return router.push({ path: '/login', query: { redirect: route.fullPath } });
      const ticket = await api.order.demand({
        wantedModelId: row.modelId, wantedStart: form.range[0], wantedEnd: form.range[1],
        qty: 1, remark: '用途：' + form.usage,
      });
      message.success('已登记缺货需求 ' + ticket.demandNo);
      await router.replace({ query: { ...route.query, demandId: ticket.id } });
    }

    function field(label, control, props = {}) {
      return h(Item, { label, ...props }, { default: () => control });
    }
    function bind(key) {
      return { modelValue: form[key], 'onUpdate:modelValue': value => { form[key] = value; } };
    }
    function select(key, options, props = {}) {
      return h(Select, { ...bind(key), ...props }, {
        default: () => options.map(([value, label]) => h(Option, { key: value, value, label })),
      });
    }
    function compareCheck(id) {
      return h(Checkbox, {
        modelValue: selected.value.includes(id),
        'onUpdate:modelValue': checked => {
          selected.value = checked ? [...selected.value, id] : selected.value.filter(key => key !== id);
        },
      }, { default: () => '加入对比' });
    }

    function kitCard(kit, index) {
      return h('article', { key: kit.id, class: 'kit-card studio-enter', style: { '--studio-delay': index * 65 + 'ms' } }, [
        kitPhoto(kit,mm=>focal.value=mm),
        h('header', { class: 'kit-card-head' }, [
          text('h3', lensInfo(kit).title),
          h('div', { class: 'kit-labels' }, [
            ...kit.labels.map(label => text('span', label, { key: label })),
            kit.withinBudget ? null : text('span', '超出预算', { class: 'kit-over-budget' }),
          ]),
        ]),
        h('p', { class: 'kit-fit' }, [
          lensInfo(kit).note, text('small', kit.fit),
          kit.extra.length ? text('small', form.usage + '搭配：' + kit.extra.map(item => categoryNames[item.categoryCode]).join('、')) : null,
        ]),
        h('ul', { class: 'kit-parts' }, kit.items.map(item => h('li', { key: item.modelId }, [
          h(Gear, { src: item.coverImage, alt: item.modelName }),
          h('div', null, [
            text('small', categoryNames[item.categoryCode] ?? item.categoryCode),
            text('strong', item.modelName),
            text('small', '可租 ' + item.available + ' 件 · ' + item.quoteVersionCode),
          ]),
        ]))),
        h('dl', { class: 'kit-fees' }, fees.map(([key, label]) => h('div', { key }, [
          text('dt', label), text('dd', money(kit[key])),
        ]))),
        h('footer', { class: 'kit-actions' }, [
          compareCheck(kit.id),
          text('button','调整装箱',{class:'pack-edit',type:'button',onClick:()=>packing.value=kit}),
          h(Button, { class: 'studio-primary', onClick: () => book(kit.items, true) },
            { default: () => '预约整套' }),
        ]),
      ]);
    }

    function singleCard(row) {
      const available = row.status === 'AVAILABLE';
      return h('article', { key: row.modelId, class: 'kit-single' }, [
        h(Gear, { src: row.coverImage, alt: row.modelName }),
        h('div', { class: 'kit-single-copy' }, [
          text('h3', row.modelName),
          text('p', [row.reason, row.compatibility].filter(Boolean).join(' · ')),
          text('p', '租金 ' + money(row.rent) + ' · 配送 ' + money(row.deliveryFee) + ' · 可退押金 ' + money(row.deposit)),
        ]),
        h('div', { class: 'kit-single-actions' }, [
          text('strong', money(row.totalWithoutDeposit) + '（不含押金）'),
          available ? compareCheck(row.modelId) : text('span', '该时段缺货'),
          h(Button, { class: available ? 'studio-primary' : '', onClick: () => available ? book([row]) : registerDemand(row) },
            { default: () => available ? '选定并预约' : '登记缺货需求' }),
        ]),
      ]);
    }

    const comparison = computed(() => {
      const rows = form.mode === 'kit' ? kits.value : candidates.value;
      return rows.map((row, index) => ({ row, index }))
        .filter(({ row }) => selected.value.includes(row.id ?? row.modelId));
    });

    function comparisonTable() {
      return h(CompareSheet, {entries:comparison.value, kitMode:form.mode==='kit', fees});
    }

    onMounted(() => { if (route.query.usage || route.query.keyword) search(); });

    return () => h('div', { class: 'studio-plan optics-surface' }, [
      h('div', { class: 'container-x studio-plan-inner' }, [
        h('header', { class: 'studio-plan-heading studio-enter' }, [
          text('div', 'LUMEN  /  RENTAL PLAN', { class: 'section-kicker', 'aria-hidden': 'true' }),
          text('h1', '租赁方案', { class: 'studio-title' }),
          text('p', '选择拍摄用途、租期和预算，为你搭配机身、镜头和配件。'),
          scenePrints(form.usage),
          text('button','体验焦段与景深　↗',{type:'button',class:'open-lab',onClick:()=>focal.value=24}),
        ]),
        h(Dialog,{title:'焦段与景深',class:'lens-modal',width:'min(1020px, 94vw)',appendToBody:true,destroyOnClose:true,
          modelValue:focal.value!==null,'onUpdate:modelValue':v=>{if(!v)focal.value=null}},
          {default:()=>focal.value?h(LensLab,{initial:focal.value}):null}),
        h(Dialog,{title:'我的器材箱',class:'case-modal',width:'min(980px, 94vw)',appendToBody:true,destroyOnClose:true,
          modelValue:!!packing.value,'onUpdate:modelValue':v=>{if(!v)packing.value=null}},
          {default:()=>packing.value?h(PackCase,{kit:packing.value,available:inventory.value,prices:pricesForCase.value,budget:form.budget,
            owned:form.ownedKind?{categoryCode:form.ownedKind,mount:form.mount}:null,onBook:items=>book(items,true)}):null}),
        h('ol', { class: 'studio-plan-steps mb-6', 'aria-label': '预约步骤' }, steps.map(([label, detail], index) =>
          h('li', { key: label, 'aria-current': index === (searched.value && !failed.value ? 1 : 0) ? 'step' : null }, [
            text('span', String(index + 1), { 'aria-hidden': 'true' }),
            h('div', null, [text('strong', label), text('small', detail)]),
          ]))),
        h(Form, { class: 'studio-plan-form', labelPosition: 'top', onSubmit: search }, {
          default: () => [
            h('div', { class: 'kit-mode', role: 'group', 'aria-label': '租赁方案类型' },
              [['kit', '整套推荐'], ['single', '单件选租']].map(([mode, label]) =>
                text('button', label, { key: mode, type: 'button', 'aria-pressed': form.mode === mode,
                  onClick: () => { form.mode = mode; } }))),
            h('div', { class: 'kit-form-grid' }, [
              field('拍摄用途', select('usage', usages.map(usage => [usage, usage]))),
              field('租期', h(DatePicker, {
                ...bind('range'), type: 'datetimerange', popperClass: 'studio-plan-picker',
                valueFormat: 'YYYY-MM-DDTHH:mm:ss', format: 'MM-DD HH:mm', style: { width: '100%' },
              }), { class: 'kit-range' }),
              field('预算（不含押金）', h(NumberInput, {
                ...bind('budget'), min: 0, step: 50, placeholder: '不限', style: { width: '100%' },
              })),
              field('自带器材', select('ownedKind', [['', '无'], ['BODY', '自带机身'], ['LENS', '自带镜头']], { placeholder: '无' })),
              form.ownedKind ? field('自带器材卡口', select('mount', [['LX', 'LX'], ['EF', 'EF']])) : null,
              field('取机方式', select('deliveryMode', [['DELIVERY', '配送上门'], ['PICKUP', '到店自取']], {
                onChange: value => { form.returnMode = value === 'PICKUP' ? 'STORE' : 'PICKUP_DOOR'; },
              })),
              field('归还方式', select('returnMode', [['PICKUP_DOOR', '上门取回'], ['STORE', '到店归还']])),
              field('限定器材类别', select('categoryCode', Object.entries(categoryNames), { clearable: true, placeholder: '全部' })),
              field('型号关键字', h(Input, { ...bind('keyword'), clearable: true, placeholder: '例如 B30 或 24-70mm' })),
            ]),
            h('div', { class: 'studio-plan-actions' }, [
              h(Button, { class: 'studio-primary', nativeType: 'submit', size: 'large', loading: busy.value },
                { default: () => '生成方案' }),
              text('span', '先比较组合与费用，提交预约后才会暂留器材。', { class: 'plan-guide' }),
            ]),
          ],
        }),
        h('section', { ref: results, class: 'kit-results', 'aria-live': 'polite', 'aria-busy': busy.value }, [
          busy.value ? text('p', '正在核对档期与报价…', { class: 'kit-state', role: 'status' }) : null,
          !busy.value && searched.value ? (failed.value
            ? text('p', '暂时无法生成方案，请重新查询。', { class: 'kit-state' })
            : h('div', null, [
              text('h2', form.mode === 'kit' ? '整套器材推荐' : '单件选租结果', { class: 'kit-heading' }),
              form.mode === 'kit' ? text('p', '预算包含租金、选配费和配送费。押金单独列出，确认预约时会重新核对档期和费用。') : null,
              partialQuote.value ? text('p', '部分器材暂时无法报价，本次仅展示有报价的组合。') : null,
              comparison.value.length > 1 ? text('button', '查看对比（' + comparison.value.length + ' ' + (form.mode === 'kit' ? '套' : '件') + '）', {
                class: 'kit-compare-jump', type: 'button', 'aria-controls': 'kit-comparison',
                onClick: () => {const table=results.value?.querySelector('#kit-comparison');table?.focus({preventScroll:true}); table?.scrollIntoView({block:'start'});},
              }) : null,
              form.mode === 'kit' ? h('div', { class: 'kit-grid' }, kits.value.map(kitCard)) : null,
              form.mode === 'kit' && !kits.value.length
                ? text('p', '当前没有可租的适配组合。可调整租期、关键字或自带器材，也可切换到单件选租。', { class: 'kit-state' })
                : null,
              form.mode === 'kit' && !kits.value.length && candidates.value.some(row => row.status === 'SHORTAGE')
                ? h('div', { class: 'kit-single-list' }, candidates.value.filter(row => row.status === 'SHORTAGE').map(singleCard)) : null,
              form.mode === 'single' ? h('div', { class: 'kit-single-list' }, candidates.value.map(singleCard)) : null,
              form.mode === 'single' && !candidates.value.length ? text('p', '没有匹配器材，可调整条件后重试。', { class: 'kit-state' }) : null,
              comparison.value.length > 1 ? comparisonTable() : null,
            ])) : null,
        ]),
      ]),
    ]);
  },
});
