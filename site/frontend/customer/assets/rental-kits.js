const useAccessories = {
  人像: ['LIGHT'], 商业: ['LIGHT'], 婚礼: ['GIMBAL', 'AUDIO'],
  Vlog: ['GIMBAL', 'AUDIO'], 视频: ['GIMBAL', 'AUDIO'],
  采访: ['AUDIO', 'LIGHT'], 演唱会: ['AUDIO'], 活动: ['AUDIO'],
};

export const categoryNames = {
  BODY: '机身', LENS: '镜头', ADAPTER: '转接环', GIMBAL: '稳定器', LIGHT: '灯光', AUDIO: '收音',
};

function cameraPairs(rows, owned) {
  const bodies = owned?.categoryCode === 'BODY' ? [owned] : rows.filter(row => row.categoryCode === 'BODY');
  const lenses = owned?.categoryCode === 'LENS' ? [owned] : rows.filter(row => row.categoryCode === 'LENS');
  const pairs = [];
  for (const body of bodies) {
    for (const lens of lenses) {
      if (!body.mount || !lens.mount) continue;
      const adapter = body.mount !== lens.mount
        ? rows.find(row => row.categoryCode === 'ADAPTER' && row.mount === lens.mount + '→' + body.mount)
        : null;
      if (body.mount !== lens.mount && !adapter) continue;
      pairs.push({
        items: [body, lens, ...(adapter ? [adapter] : [])].filter(row => row.modelId),
        fit: adapter ? lens.mount + ' 镜头经 ' + adapter.modelCode + ' 转接至 ' + body.mount + ' 机身'
          : body.mount + ' 机身与镜头可直接安装',
      });
    }
  }
  return pairs;
}

export function buildKits(rows, quotes, { usage, budget, owned, allowed }) {
  const available = rows.filter(row => row.status === 'AVAILABLE' && row.available > 0 && quotes.has(row.modelId));
  const pairs = cameraPairs(available, owned);
  const accessories = (useAccessories[usage] ?? []).map(category => available
    .filter(row => row.categoryCode === category)
    .sort((a, b) => Number(quotes.get(a.modelId).rent) - Number(quotes.get(b.modelId).rent))[0])
    .filter(Boolean);
  const matchesUsage = row => row.reason?.startsWith('适合' + usage);
  const choices = [];
  const toCents = amount => Math.round(Number(amount ?? 0) * 100);

  for (const pair of pairs) {
    for (const extra of [[], ...accessories.map(row => [row]), ...(accessories.length > 1 ? [accessories] : [])]) {
      const items = [...pair.items, ...extra];
      if (allowed && !items.some(row => allowed.has(row.modelId))) continue;
      const prices = items.map(row => quotes.get(row.modelId));
      const sum = key => prices.reduce((total, price) => total + toCents(price[key]), 0) / 100;
      const rent = sum('rent');
      const optionFee = sum('optionFee');
      const deposit = sum('deposit');
      // The booking API charges the largest delivery fee once per order.
      const deliveryFee = Math.max(...prices.map(price => toCents(price.deliveryFee))) / 100;
      const subtotal = (toCents(rent) + toCents(optionFee) + toCents(deliveryFee)) / 100;
      const payable = (toCents(subtotal) + toCents(deposit)) / 100;
      choices.push({
        ...pair, items, extra, rent, optionFee, deposit, deliveryFee, subtotal, payable,
        id: items.map(row => row.modelId).join('-'),
        matched: pair.items.filter(matchesUsage).length,
        withinBudget: budget == null || subtotal <= budget,
      });
    }
  }
  const order = (a, b) => Number(b.withinBudget) - Number(a.withinBudget);
  const cheapest = [...choices].sort((a, b) => order(a, b) || a.subtotal - b.subtotal)[0];
  const bestFit = [...choices].sort((a, b) => order(a, b) || b.matched - a.matched || a.extra.length - b.extra.length || a.subtotal - b.subtotal)[0];
  const enhanced = choices.filter(kit => kit.extra.length && (kit.withinBudget || !bestFit?.withinBudget))
    .sort((a, b) => b.matched - a.matched || b.extra.length - a.extra.length || a.subtotal - b.subtotal)[0];

  const featured = new Map();
  for (const [kit, label] of [[bestFit, '用途推荐'], [cheapest, '费用优先'], [enhanced, '含场景配件']]) {
    if (kit) {
      featured.set(kit.id, featured.has(kit.id)
        ? { ...featured.get(kit.id), labels: [...featured.get(kit.id).labels, label] }
        : { ...kit, labels: [label] });
    }
  }
  for (const kit of choices.sort((a, b) => order(a, b) || b.matched - a.matched || a.subtotal - b.subtotal)) {
    if (featured.size >= 3) break;
    if (!featured.has(kit.id)) featured.set(kit.id, { ...kit, labels: [] });
  }
  return [...featured.values()];
}

export function bookingModelIds(query) {
  const ids = Array.isArray(query.modelIds) ? query.modelIds
    : query.modelIds != null ? [query.modelIds] : [query.modelId];
  return [...new Set(ids.filter(id => typeof id === 'string' && /^[1-9]\d{0,18}$/.test(id)))].slice(0, 20);
}
