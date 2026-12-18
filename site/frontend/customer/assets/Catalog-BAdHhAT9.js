import {
  A as defineComponent, B as reactive, C as computed, F as resolveComponent,
  I as resolveDirective, L as watch, M as onMounted, V as ref, g as withScope,
  k as h, m as usages, n as api, o as useRoute, s as useRouter, z as withDirectives,
} from './index-Ba4sT9-a.js';

const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
function positionCamera(event) {
  const hero = event.currentTarget;
  if (!pointerMotion.matches || event.type === 'pointerleave') {
    hero.style.removeProperty('--tilt-x');
    hero.style.removeProperty('--tilt-y');
    return;
  }
  const box = hero.getBoundingClientRect();
  hero.style.setProperty('--tilt-x', (2 * (event.clientX - box.left) / box.width - 1).toFixed(3));
  hero.style.setProperty('--tilt-y', (2 * (event.clientY - box.top) / box.height - 1).toFixed(3));
}

const Catalog = defineComponent({
  name: 'Catalog',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const Select = resolveComponent('el-select');
    const Option = resolveComponent('el-option');
    const Input = resolveComponent('el-input');
    const Button = resolveComponent('el-button');
    const Empty = resolveComponent('crs-empty');
    const Gear = resolveComponent('crs-gear-image');
    const rate = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
    const loadingDirective = resolveDirective('loading');
    const categories = ref([]);
    const models = ref([]);
    const quotes = ref({});
    const loading = ref(false);
    const failed = ref(false);
    const search = ref();
    const filters = reactive({ category: route.query.category ?? '', usage: '', keyword: '', sort: 'default' });
    const photoMode = computed(() => route.query.view === 'photos' && !route.query.search);
    const visitedGallery = ref(photoMode.value);
    const galleryFailed = ref(false);
    let request = 0;

    async function fetchModels() {
      const id = ++request;
      loading.value = true;
      failed.value = false;
      try {
        const result = await api.catalog.models({
          category: filters.category || undefined,
          usage: filters.usage || undefined,
          keyword: filters.keyword || undefined,
        });
        if (id !== request) return;
        const prices = result.length ? await api.finance.currentQuotes(result.map(model => model.id)) : {};
        if (id !== request) return;
        models.value = result;
        quotes.value = prices;
      } catch {
        if (id === request) failed.value = true;
      } finally {
        if (id === request) loading.value = false;
      }
    }

    function changeMode(photos) {
      const query = { ...route.query };
      delete query.search;
      if (photos) query.view = 'photos';
      else delete query.view;
      return router.push({ path: '/catalog', query });
    }

    function clearFilters() {
      const reload = !filters.category && !filters.usage;
      Object.assign(filters, { category: '', usage: '', keyword: '', sort: 'default' });
      if (reload) fetchModels();
    }

    function dailyRate(id) {
      return quotes.value[id]?.dailyRent;
    }

    const sortedModels = computed(() => filters.sort === 'price'
      ? [...models.value].sort((a, b) => (dailyRate(a.id) ?? Infinity) - (dailyRate(b.id) ?? Infinity))
      : models.value);

    watch(() => [filters.category, filters.usage], fetchModels);
    watch(() => route.query.search, value => { if (value) search.value?.focus(); }, { flush: 'post' });
    watch(photoMode, visible => {
      if (!visible) return;
      visitedGallery.value = true;
      import('./gear-gallery.js').catch(() => { galleryFailed.value = true; });
    }, { immediate: true });
    onMounted(() => {
      if (route.query.search) search.value?.focus();
      api.catalog.categories().then(result => { categories.value = result; }).catch(() => {});
      fetchModels();
    });

    function select(key, width, options, props = {}) {
      return h(Select, {
        ...props, style: { width }, modelValue: filters[key],
        'onUpdate:modelValue': value => { filters[key] = value; },
      }, { default: () => options.map(([value, label]) => h(Option, { key: value, value, label })) });
    }

    function categoryButton(code, label) {
      const selected = filters.category === code;
      return h('button', {
        key: code, type: 'button', class: { on: selected }, 'aria-pressed': selected,
        onClick: () => { filters.category = code; },
      }, label);
    }

    function equipmentCard(model) {
      const rental = dailyRate(model.id);
      const url = '/models/' + model.id;
      return h('a', {
        class: 'crs-eq', key: model.id, href: router.resolve(url).href, 'data-model': model.modelCode,
        onClick(event) {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
          event.preventDefault();
          router.push(url);
        },
      }, [
        h('div', { class: 'stage' }, [
          h(Gear, { src: model.coverImage, alt: model.name }),
          h('span', { class: 'code' }, model.modelCode),
        ]),
        h('div', { class: 'body' }, [
          h('h3', null, model.name),
          h('span', { class: 'price num' }, rental == null ? '暂无报价' : [
            '¥' + rate.format(rental), h('small', null, ' / 天起'),
          ]),
          h('p', { class: 'tagline' }, model.tagline),
          h('p', { class: 'spec' }, model.sensor),
          h('div', { class: 'tags' }, (model.usageTags ?? '').split(',').filter(Boolean).slice(0, 3).map(tag => h('span', null, tag))),
          h('span', { class: 'detailhint', 'aria-hidden': 'true' }, '查看详情  ↗'),
        ]),
      ]);
    }

    function rentalPane() {
      return h('div', { class: 'studio-rental-list', hidden: photoMode.value }, [
        h('div', { class: 'filters' }, [
          h('div', { class: 'chips', role: 'group', 'aria-label': '可租器材分类' }, [
            categoryButton('', '全部'),
            ...categories.value.map(category => categoryButton(category.code, category.name)),
          ]),
          h('div', { class: 'flex gap-2 flex-wrap' }, [
            select('usage', '140px', usages.map(usage => [usage, usage]),
              { placeholder: '拍摄用途', 'aria-label': '拍摄用途', clearable: true }),
            h(Input, {
              ref: search, modelValue: filters.keyword,
              'onUpdate:modelValue': value => { filters.keyword = value; },
              placeholder: '输入型号，回车搜索', 'aria-label': '搜索可租器材',
              clearable: true, style: { width: '200px' }, onClear: fetchModels,
              onKeyup: event => { if (event.key === 'Enter') fetchModels(); },
            }),
            h(Button, { onClick: fetchModels }, { default: () => '搜索' }),
            select('sort', '146px', [['default', '默认排序'], ['price', '价格从低到高']], { 'aria-label': '排序' }),
          ]),
        ]),
        failed.value
          ? h(Empty, { title: '加载失败' }, {
            default: () => h(Button, { onClick: fetchModels }, { default: () => '重试' }),
          })
          : withDirectives(h('div', { class: 'gear-grid' }, sortedModels.value.map(equipmentCard)), [[loadingDirective, loading.value]]),
        !failed.value && !loading.value && !models.value.length
          ? h(Empty, { title: '没有符合条件的器材', description: '试试更换分类或用途' }, {
            default: () => h(Button, { onClick: clearFilters }, { default: () => '清空筛选' }),
          }) : null,
      ]);
    }

    return () => h('div', { class: 'studio-catalog optics-surface' }, [
      h('div', { class: 'container-x studio-catalog-inner' }, [
        h('header', { class: 'studio-catalog-title', onPointermove: positionCamera, onPointerleave: positionCamera }, [
          h('div', null, [
            h('div', { class: 'section-kicker', 'aria-hidden': 'true' }, 'LUMEN  /  EQUIPMENT'),
            h('h1', { class: 'section-title' }, '器材目录'),
            h('p', { class: 'section-sub' }, '查询可租器材与报价，或在实拍图鉴中细看不同型号的机身与镜头。'),
          ]),
          h('div', { class: 'studio-catalog-visual', 'aria-hidden': 'true' }, [
            h('img', { class: 'catalog-dial', src: '/images/lumen-dial.svg', alt: '', width: 506, height: 506 }),
            h('img', { class: 'catalog-camera', src: '/aperture-media/assets/reference/xt3-cutout.webp', alt: '', width: 1160, height: 773 }),
          ]),
        ]),
        h('div', { class: 'studio-catalog-modes', role: 'group', 'aria-label': '目录视图' }, [
          h('button', { type: 'button', 'aria-pressed': !photoMode.value, onClick: () => changeMode(false) }, '可租器材'),
          h('button', { type: 'button', 'aria-pressed': photoMode.value, onClick: () => changeMode(true) }, '器材实拍'),
        ]),
        rentalPane(),
        visitedGallery.value ? h('gear-gallery', { id: 'gear-photos', hidden: !photoMode.value }) : null,
        photoMode.value && galleryFailed.value ? h('p', { role: 'status' }, '器材实拍加载失败，请刷新页面重试。') : null,
      ]),
    ]);
  },
});

export default withScope(Catalog, [['__scopeId', 'data-v-6f2af522']]);
