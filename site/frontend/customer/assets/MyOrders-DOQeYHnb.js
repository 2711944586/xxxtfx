import { A as defineComponent, F as resolve, M as mounted, V as ref, L as watch,
  k as h, n as api, h as label, s as useRouter, p as money, j as unmounted } from './index-Ba4sT9-a.js';
import {nextStep, gearPath} from './order-visuals.js';

const groups=[['','全部'],['PENDING_PAYMENT','待支付'],['CONFIRMED_TO_PREPARE','待备货'],['PENDING_DELIVERY','待交付'],['RENTING','租用中'],['PENDING_INSPECTION','待验收'],['PENDING_SETTLEMENT','待结算'],['COMPLETED','已完成']];
const closed = status=>['COMPLETED','CANCELLED','CLOSED'].includes(status);
const dateTime = date => date?.slice(0,16).replace('T',' ')||'—';
const text = (tag,content,cls)=>h(tag,{class:cls},content);
export default defineComponent({name:'MyOrders',setup(){
  const router=useRouter(),tab=ref(''),busy=ref(false),failed=ref(false),orders=ref([]),summaries=ref(new Map());
  const Tabs=resolve('el-tabs'),Pane=resolve('el-tab-pane'),Status=resolve('crs-status-tag'),Gear=resolve('crs-gear-image'),Empty=resolve('crs-empty');
  let version=0;
  const loading=new Map();
  // The list response has no items. Hydrate only visible cards and share pending requests across tab changes.
  const observer=new IntersectionObserver(entries=>{
    for(const {isIntersecting,target} of entries){
      if(!isIntersecting)continue;
      observer.unobserve(target);
      const id=target.dataset.order;
      if(summaries.value.has(id)||loading.has(id))continue;
      const pending=api.order.myOrder(id).then(order=>summaries.value.set(id,order.items??[])).catch(()=>summaries.value.set(id,[])).finally(()=>loading.delete(id));
      loading.set(id,pending);
    }
  },{rootMargin:'120px'});
  unmounted(()=>{observer.disconnect();version++});
  async function load(){
    const rev=++version;
    busy.value=true;failed.value=false;
    try{const page=await api.order.myOrders(tab.value||undefined);
      if(rev===version)orders.value=[...page.list].sort((a,b)=>Number(closed(a.status))-Number(closed(b.status)));
    }catch{if(rev===version)failed.value=true}finally{if(rev===version)busy.value=false}
  }
  watch(tab,load);mounted(load);
  function orderCard(row){
    const items=summaries.value.get(String(row.id)), item=items?.[0],name=item?item.modelName+(items.length>1?' 等 '+items.length+' 件':''):items?'查看器材清单':'正在读取器材…';
    const live=!closed(row.status),url='/me/orders/'+row.id;
    return h('a',{key:row.id,class:['rental-card',{live}],href:url,'data-order':row.id,
      onVnodeMounted:vnode=>observer.observe(vnode.el),onVnodeBeforeUnmount:vnode=>observer.unobserve(vnode.el),
      onClick:event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();router.push(url)}},[
      item?h(Gear,{src:gearPath(item),alt:item.modelName}):h('img',{class:'item-fallback',src:'/aperture.svg',alt:''}),
      h('div',{class:'rental-main'},[
        h('div',{class:'rental-meta'},[text('span',row.orderNo),h(Status,{value:row.status,domain:'ORDER'}),row.campaignName?text('small','来自「'+row.campaignName+'」'):null]),
        text('strong',name),text('div',dateTime(row.rentalStartPlan)+' — '+dateTime(row.rentalEndPlan),'rental-dates'),
        text('small',label(row.deliveryMode)+' / '+label(row.returnMode)),
        live?text('p',nextStep(row),'order-guide'):null,
      ]),h('div',{class:'rental-value'},[text('small','订单金额'),text('b',money(row.payableTotal)),text('span','查看详情　↗')]),
    ]);
  }
  return ()=>h('div',{class:'container-x rental-orders'},[
    text('h1','我的订单','section-title'),
    h(Tabs,{modelValue:tab.value,'onUpdate:modelValue':key=>tab.value=key,class:'mt-4'}, {default:()=>groups.map(([name,caption])=>h(Pane,{key:name,name,label:caption}))}),
    busy.value?h(resolve('el-skeleton'),{animated:true,rows:6}):failed.value?h('button',{type:'button',onClick:load,class:'pack-edit'},'订单加载失败，重新加载'):
      orders.value.length?h('div',{class:'rental-list'},orders.value.map(orderCard)):
        h(Empty,{title:'暂无订单',description:'去挑选一台心仪的器材吧'},{default:()=>h('button',{class:'lab-primary',onClick:()=>router.push('/catalog')},'去选租')}),
  ]);
}});
