import {
  A as defineComponent, B as reactive, F as resolve, V as ref,
  j as onUnmounted, k as h, o as useRoute, s as useRouter, t as useAccount, v as message,
} from './index-Ba4sT9-a.js';

const fields = {
  username: { label: '账号', autocomplete: 'username' },
  password: { label: '密码', type: 'password' },
  realName: { label: '姓名', autocomplete: 'name' },
  phone: { label: '手机号（选填）', type: 'tel', autocomplete: 'tel' },
};

export default defineComponent({
  name: 'CustomerAuth',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const account = useAccount();
    const Input = resolve('el-input');
    const Button = resolve('el-button');
    const Brand = resolve('crs-brand');
    const Link = resolve('router-link');
    const registering = route.name === 'register';
    const form = reactive(registering
      ? { username: '', password: '', realName: '', phone: '' }
      : { username: '', password: '' });
    const pending = ref(false);
    const leaving = ref(false);
    let disposed = false;

    const requestedRedirect = route.query.redirect;
    const redirect = typeof requestedRedirect === 'string' && /^\/(?![/\\])/.test(requestedRedirect)
      && !requestedRedirect.includes('\\') ? requestedRedirect : undefined;
    const switchPath = { path: registering ? '/login' : '/register', query: redirect ? { redirect } : {} };

    onUnmounted(() => { disposed = true; });

    function follow(event) {
      if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      event.currentTarget.style.setProperty('--drift', `${Math.round(12*event.clientX/innerWidth-6)}px`);
    }

    async function switchMode(event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
      event.preventDefault();
      if (leaving.value || pending.value) return;
      leaving.value = true;
      if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
        await new Promise(resolve => setTimeout(resolve, 180));
      }
      if (!disposed) {
        await router.push(switchPath);
        leaving.value = false;
      }
    }

    async function submit(event) {
      event.preventDefault();
      if (pending.value || leaving.value) return;
      pending.value = true;
      try {
        if (registering) await account.register({ ...form });
        else await account.login(form.username, form.password);
        await router.replace(redirect || '/me');
      } catch (error) {
        if (error instanceof Error && !('code' in error)) message.error(error.message);
      } finally {
        pending.value = false;
      }
    }

    function field(key) {
      const { label, type, autocomplete } = fields[key];
      return h('div', { class: 'auth-field', key }, [
        h('label', { for: 'account-' + key }, label),
        h(Input, {
          id: 'account-' + key,
          name: key,
          type,
          size: 'large',
          modelValue: form[key],
          'onUpdate:modelValue': value => { form[key] = value; },
          autocomplete: key === 'password' ? (registering ? 'new-password' : 'current-password') : autocomplete,
          showPassword: key === 'password',
          required: key !== 'phone',
          minlength: registering ? ({ username: 4, password: 6 })[key] : undefined,
          maxlength: registering ? ({ username: 32, password: 64 })[key] : undefined,
          pattern: registering && key === 'username' ? '[A-Za-z0-9_]+' : undefined,
          placeholder: registering ? ({ username: '4–32 位字母、数字或下划线', password: '至少 6 位' })[key] : undefined,
        }),
      ]);
    }

    return () => h('div', { onPointermove: follow, class: ['auth-glass', { 'auth-exit': leaving.value }] }, [
      h('img', { class:'auth-camera', src:'/images/studio.webp', alt:'' }),
      h('header', { class: 'auth-nav' }, [
        h('a', { href: '/', class: 'auth-brand', 'aria-label': '光影租赁首页' }, [h(Brand)]),
        h(Link, { to: '/catalog', class: 'auth-back' }, { default: () => '← 器材目录' }),
      ]),
      h('div', { class: 'auth-content' }, [
        h('form', { class: 'auth-form', onSubmit: submit, 'aria-labelledby': 'auth-heading' }, [
          h('h1', { id: 'auth-heading' }, registering ? '创建账号' : '会员登录'),
          h('div', { class: 'auth-fields' }, Object.keys(form).map(field)),
          h(Button, { class: 'auth-submit', size: 'large', loading: pending.value, nativeType: 'submit' },
            { default: () => registering ? '注册并登录' : '登录' }),
          h('div', { class: 'auth-links' }, [
            registering ? null : h('button', {
              type: 'button',
              onClick: () => Object.assign(form, { username: 'liming', password: 'Demo@123' }),
            }, '填入演示账号'),
            h(Link, { to: switchPath, custom: true }, {
              default: ({ href }) => h('a', { href, onClick: switchMode },
                registering ? '已有账号 · 登录 →' : '创建账号 →'),
            }),
          ]),
        ]),
      ]),
    ]);
  },
});
