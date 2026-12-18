import { k as h } from './index-Ba4sT9-a.js';

// These photos illustrate a use case, never an example taken with a specific rental body.
const prints = {
  '旅行': ['TRAVEL', 'travel'], '风光': ['LANDSCAPE', 'landscape'],
  '婚礼': ['WEDDING', 'wedding'], '演唱会': ['LIVE', 'live'],
  '外拍': ['OUTDOORS', 'field'], '商业': ['STUDIO', 'studio'],
  '人像': ['PORTRAIT', 'portrait'], '活动': ['EVENT', 'live'],
  'Vlog': ['VLOG', 'street'], '视频': ['VIDEO', 'studio'],
  '体育': ['SPORT', 'sport'], '采访': ['INTERVIEW', 'interview'],
};
const backgrounds = {
  field: '/images/field.webp', studio: '/images/studio.webp',
  street: '/aperture-media/assets/p1-original.webp', portrait: '/aperture-media/assets/p2-original.webp',
  sport: '/images/scene-sport.webp', interview: '/images/scene-interview.webp',
};
export function sceneImage(usage) {
  const [, name] = prints[usage] ?? prints['外拍'];
  return h('div', { class: ['scene-image', `scene-${name}`, { 'scene-tile': !backgrounds[name] }] }, [
    h('img', { src: backgrounds[name] ?? '/images/scenes.webp', alt: '', decoding: 'async' }),
  ]);
}
export function scenePrints(usage) {
  const [label] = prints[usage] ?? prints['外拍'];
  const caption = ({ 外拍: '户外拍摄', Vlog: 'Vlog 拍摄', 视频: '视频摄制', 采访: '现场采访' })[usage] ?? usage + '摄影';
  return h('div', { class: 'scene-prints', 'aria-hidden': 'true' }, [
    h('figure', { class: 'print-back' }, [sceneImage(usage === '外拍' ? '风光' : '外拍')]),
    h('figure', { class: 'print-front', key: usage }, [
      sceneImage(usage),
      h('figcaption', null, [h('span', null, caption), h('span', null, label + '  /  LUMEN')]),
    ]),
  ]);
}
