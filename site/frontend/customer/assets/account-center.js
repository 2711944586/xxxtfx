import {
  A as defineComponent, V as ref, L as watch, F as resolveComponent, k as h, o as useRoute, s as useRouter, t as useAccount,
} from './index-Ba4sT9-a.js';

const sections = [
  ['订单与服务', [
    ['/me/orders', '我的订单', 'box'],
    ['/me/plans', '异常方案确认', 'sliders'],
    ['/me/reviews', '租后评价', 'star'],
    ['/me/demands', '缺货登记', 'bookmark'],
    ['/me/authorizations', '代办授权', 'key'],
  ]],
  ['账户与消息', [
    ['/me/notifications', '消息中心', 'bell'],
    ['/me/profile', '个人资料', 'user'],
  ]],
];
const icons = {
  box: ['M4 7l8-4 8 4v10l-8 4-8-4z', 'M4 7l8 4 8-4M12 11v10'],
  sliders: ['M4 7h16M4 17h16', 'M8 4v6M16 14v6'],
  star: ['m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'],
  bookmark: ['M6 4h12v16l-6-4-6 4z', 'M12 7v5m-2.5-2.5h5'],
  key: ['M14 4a5 5 0 1 1-3.5 8.5L5 18H3v-3l5.5-5.5A5 5 0 0 1 14 4z', 'M16 8h.01'],
  bell: ['M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z', 'M10 20h4'],
  user: ['M7 8a5 5 0 1 0 10 0A5 5 0 0 0 7 8z', 'M4 21c1.4-6 14.6-6 16 0'],
  exit: ['M11 5H5v14h6', 'M10 12h11m-4-4 4 4-4 4'],
};

function icon(name) {
  return h('svg', {
    viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  }, icons[name].map(d => h('path', { key: d, d })));
}

export default defineComponent({
  name: 'AccountCenter',
  setup() {
    const RouterLink = resolveComponent('router-link');
    const RouterView = resolveComponent('router-view');
    const account = useAccount();
    const route = useRoute();
    const router = useRouter();

    const more=ref(false);
    watch(()=>route.path,()=>{more.value=false});
    async function signOut() {
      try {
        await account.logout();
      } finally {
        await router.replace('/catalog');
      }
    }

    return () => {
      const name = account.user?.realName || account.user?.username || '';
      return h('div', { class: 'studio-account optics-surface' }, [
        h('div', { class: 'container-x studio-account-inner' }, [
          h('header', { class: 'studio-account-heading studio-enter' }, [
            h('div', { class: 'studio-avatar', 'aria-hidden': 'true' }, name ? Array.from(name)[0] : icon('user')),
            h('div', null, [
              h('h1', { class: 'studio-title' }, '个人中心'),
              name ? h('p', null, name) : null,
            ]),
          ]),
          h('div', { class: 'studio-account-layout' }, [
            h('button',{class:'services-toggle',type:'button','aria-expanded':more.value,'aria-controls':'account-functions',onClick:()=>more.value=!more.value},more.value?'收起服务':'更多服务'),
            h('nav', { id:'account-functions',class: ['studio-account-nav',{'services-open':more.value}], 'aria-label': '个人功能' }, [
              ...sections.map(([group, links]) => h('div', { class: 'studio-account-group', key: group }, [
                h('h2', null, group),
                ...links.map(([to, label, symbol]) => {
                  const active = route.path === to || route.path.startsWith(to + '/');
                  return h(RouterLink, { key: to, to, class: { 'studio-account-current': active },
                    'aria-current': active ? 'page' : undefined,
                  }, { default: () => [h('span', { class: 'studio-account-icon' }, [icon(symbol)]), label] });
                }),
              ])),
              h('button', { class: 'studio-logout', type: 'button', onClick: signOut }, [icon('exit'), '退出登录']),
            ]),
            h('div', { class: 'studio-account-body studio-enter', key: route.path }, [h(RouterView)]),
          ]),
        ]),
      ]);
    };
  },
});
