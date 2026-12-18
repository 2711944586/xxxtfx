(() => {
  const base = document.currentScript.dataset.base;
  const now = () => Date.now();
  const day = 24 * 60 * 60 * 1000;
  const staff = document.documentElement.dataset.brand === 'admin';
  const accounts = staff ? ['manager', 'operator', 'service'] : ['liming', 'zhangwei', 'wangfang'];
  const snapshots = new Map();

  function load(name) {
    if (!snapshots.has(name)) {
      const request = fetch(`${base}/demo/${name}.json`).then(response => {
        if (!response.ok) throw new Error(`无法加载演示数据 (${response.status})`);
        return response.json();
      });
      snapshots.set(name, request);
      request.catch(() => snapshots.delete(name));
    }
    return snapshots.get(name);
  }

  function assetUrls(value) {
    if (Array.isArray(value)) return value.map(assetUrls);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, assetUrls(item)]));
    }
    if (typeof value === 'string' && value.startsWith('/images/')) return base + value;
    return value;
  }

  function matching(row, filters) {
    return Object.entries(filters).every(([key, value]) => {
      if (value == null || value === '' || ['pageNo', 'pageSize', 'sort'].includes(key)) return true;
      if (key === 'keyword') {
        const needle = String(value).toLowerCase();
        return Object.values(row).some(item => typeof item === 'string' && item.toLowerCase().includes(needle));
      }
      return !(key in row) || String(row[key]) === String(value);
    });
  }

  function lookup(data, path, params) {
    if (!data) return undefined;
    const entries = Object.entries(data).filter(([key]) => key.split('?')[0] === path);
    const relevant = Object.fromEntries(Object.entries(params).filter(([, value]) => value != null && value !== ''));
    const exact = entries.find(([key]) => {
      const query = Object.fromEntries(new URLSearchParams(key.split('?')[1]));
      return Object.keys(query).length === Object.keys(relevant).length &&
        Object.entries(query).every(([key, value]) => value === String(relevant[key]));
    });
    if (exact) return exact[1];
    const unfiltered = entries.find(([key]) => !key.includes('?'));
    const template = unfiltered?.[1] ?? entries[0]?.[1];
    if (Array.isArray(template)) return template.filter(row => matching(row, relevant));
    if (Array.isArray(template?.list)) {
      const size = Number(params.pageSize) || template.pageSize || 10;
      const page = Number(params.pageNo) || 1;
      const rows = template.list.filter(row => matching(row, relevant));
      return { ...template, list: rows.slice((page - 1) * size, page * size), total: rows.length, pageNo: page, pageSize: size };
    }
    return template;
  }

  function priceFor(price, start, end, mode) {
    const days = Math.ceil((Date.parse(end) - Date.parse(start)) / day);
    if (!price || !Number.isFinite(days) || days < 1) return null;
    const rent = Number(price.dailyRent) * days;
    const deliveryFee = mode === 'PICKUP' || mode === 'SELF_PICKUP' ? 0 : Number(price.deliveryFee);
    return {
      ...price, days: String(days), rent: rent.toFixed(2), deliveryFee: deliveryFee.toFixed(2),
      total: (rent + deliveryFee + Number(price.deposit) + Number(price.optionFee || 0)).toFixed(2),
    };
  }

  function publicData(data, path, params) {
    const prices = data.get['/api/public/quotes/current'];
    const calendar = data.get[`/api/public/availability/calendar?modelId=${params.modelId}`];
    if (path === '/api/public/quotes/current') {
      const ids = String(params.modelIds || Object.keys(prices).join(',')).split(',');
      return Object.fromEntries(ids.filter(id => prices[id]).map(id => [id, prices[id]]));
    }
    if (path === '/api/public/quotes') {
      const price = prices[params.modelId];
      return priceFor(price && { ...price, quoteId: price.id }, params.start, params.end, params.deliveryMode);
    }
    if (path === '/api/public/availability/calendar') {
      return calendar?.slice(0, Number(params.days) || calendar.length).map((row, index) => {
        const date = new Date(now() + index * day);
        return { ...row, date: date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }) };
      }) ?? [];
    }
    if (path === '/api/public/availability') {
      const sample = calendar?.[1];
      return { modelId: params.modelId, start: params.start, end: params.end, available: sample?.available ?? 0, total: sample?.total ?? 0 };
    }
    return lookup(data.get, path, params);
  }

  function searchPlans(data, body) {
    const prices = data.get['/api/public/quotes/current'];
    const candidates = data.post['/api/public/rental-plans/search'][0].data;
    return candidates.filter(row => matching(row, { categoryCode: body.categoryCode, keyword: body.keyword }))
      .map(row => {
        const price = priceFor(prices[row.modelId], body.rentalStart, body.rentalEnd, body.deliveryMode);
        if (!price) return null;
        const subtotal = Number(price.rent) + Number(price.deliveryFee);
        return {
          ...row, days: price.days, rent: price.rent, deliveryFee: price.deliveryFee,
          totalWithoutDeposit: subtotal.toFixed(2), withinBudget: !body.budget || subtotal <= Number(body.budget),
        };
      }).filter(Boolean);
  }

  async function preview(data, body) {
    const template = (await load('liming')).post['/api/portal/bookings/preview'][0].data;
    const prices = data.get['/api/public/quotes/current'];
    const models = data.get['/api/public/models'];
    const lines = (body.lines ?? []).map(item => {
      const model = models.find(row => row.id === String(item.modelId));
      const price = priceFor(prices[item.modelId], body.rentalStart, body.rentalEnd, body.deliveryMode);
      if (!model || !price) return null;
      const { available } = publicData(data, '/api/public/availability', item);
      return {
        ...price, modelId: model.id, modelName: model.name, modelCode: model.modelCode,
        quoteVersionCode: price.versionCode, qty: item.qty, available,
        rent: (Number(price.rent) * item.qty).toFixed(2), deposit: (Number(price.deposit) * item.qty).toFixed(2),
      };
    }).filter(Boolean);
    const sum = key => lines.reduce((total, line) => total + Number(line[key] || 0), 0);
    const deliveryFee = Math.max(0, ...lines.map(line => Number(line.deliveryFee)));
    const rent = sum('rent'), deposit = sum('deposit'), options = sum('optionFee');
    return {
      ...template, lines, allAvailable: lines.length > 0 && lines.every(line => line.qty <= line.available),
      deliveryFee: deliveryFee.toFixed(2), rentTotal: rent.toFixed(2), depositTotal: deposit.toFixed(2),
      optionFee: options.toFixed(2), payable: (rent + deposit + deliveryFee + options).toFixed(2),
      paymentDeadline: new Date(now() + 30 * 60 * 1000).toISOString(),
    };
  }

  window.lumenDemoAdapter = async config => {
    const params = config.params ?? {};
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data ?? {};
    const path = config.url;
    const method = config.method.toUpperCase();
    const reply = (data, code = 'OK', message = '') => ({ status: 200, statusText: 'OK', config, headers: {}, data: { code, message, data: assetUrls(data) } });
    const deny = (message, code = 'DEMO_READ_ONLY') => reply(null, code, message);
    const token = config.headers.get('Authorization')?.replace('Bearer lumen-pages:', '');
    const account = accounts.includes(token) ? token : null;

    if (path === '/api/auth/login') {
      if (!accounts.includes(body.username) || body.password !== 'Demo@123') {
        return deny(`请使用演示账号 ${accounts.join('、')}，密码为 Demo@123。`, 'DEMO_LOGIN');
      }
      const profile = await load(body.username);
      return reply({ user: profile.user, accessToken: `lumen-pages:${body.username}`, refreshToken: '', expiresIn: 86400 });
    }
    if (path === '/api/auth/logout') return reply(null);
    if (path === '/api/auth/me' && account) return reply((await load(account)).user);
    if (path === '/api/admin/auth/menus' && account) return reply((await load(account)).menus);

    if (path.startsWith('/api/public/') && method === 'GET') {
      const result = publicData(await load('public'), path, params);
      if (result !== undefined) return reply(result);
    }
    if (path === '/api/public/rental-plans/search' && method === 'POST') return reply(searchPlans(await load('public'), body));
    if (path === '/api/portal/bookings/preview' && account) return reply(await preview(await load('public'), body));

    if (method === 'GET' && account) {
      const data = await load(staff ? 'manager' : account);
      const result = lookup(data.get, path, params);
      if (result !== undefined) return reply(result);
    }
    if (method !== 'GET') return deny('静态演示仅供浏览。提交、支付及数据修改请使用 Windows 本地系统。');
    return deny('该记录未包含在静态演示数据中。', 'DEMO_NO_DATA');
  };

  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'LUMEN 静态演示入口');
    nav.style.cssText = 'position:fixed;z-index:1000;bottom:12px;left:12px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:7px 12px;border:1px solid #616670;border-radius:6px;background:#171b22;color:white;font:13px/1.5 system-ui,sans-serif';
    const label = document.createElement('span');
    label.textContent = '静态演示';
    nav.append(label);
    for (const [text, route] of [['顾客端', 'catalog/'], ['管理端', 'admin/'], ['演示账号', 'demo/help.html']]) {
      const link = document.createElement('a');
      link.href = `${base}/${route}`;
      link.textContent = text;
      link.style.cssText = 'color:#d7e7ff;text-decoration:underline';
      nav.append(link);
    }
    document.body.append(nav);
  });
})();
