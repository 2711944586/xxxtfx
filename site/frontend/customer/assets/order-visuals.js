import { A as defineComponent, F as resolve, V as ref, k as h, p as money } from './index-Ba4sT9-a.js';
const text=(tag,content,cls)=>h(tag,{class:cls},content);
export function gearPath(item){
  const code=(item.modelCode||'').toLowerCase();
  return item.coverImage||(/^(b30|a20|l2470|l85|l70200|adef|g3|lt60|mic)$/.test(code)?`/images/models/${code}.svg`:null);
}
export function nextStep(order){
  const start=order.rentalStartPlan?.slice(5,16).replace('T',' '),end=order.rentalEndPlan?.slice(5,16).replace('T',' ');
  return ({PENDING_PAYMENT:'请在支付期限内完成付款，超时后预留将释放。',CONFIRMED_TO_PREPARE:`门店备货中 · 约定 ${start} 起租`,
    PENDING_DELIVERY:'等待交付，请在收到器材后逐件核对。',RENTING:`约定 ${end} 归还，请提前安排取还。`,
    PENDING_RETURN:'请按约定时间归还器材与随附配件。',PENDING_INSPECTION:'等待门店验机，验收结果将在订单中更新。',
    PENDING_SETTLEMENT:'请核对结算明细及押金处理情况。',COMPLETED:'租赁已完成，可查看费用记录或分享使用感受。'})[order.status]||'';
}
export const OrderProgress=defineComponent({name:'OrderProgress',props:['order','items'],setup(props){
  const Steps=resolve('crs-step-flow'),Gear=resolve('crs-gear-image'),Dialog=resolve('el-dialog'),Status=resolve('crs-status-tag');
  const ticket=ref(false);
  function receipt(){
    const {order,items}=props;
    const stamp=v=>v?.slice(0,16).replace('T',' ')||'—';
    return h('article',{class:'rental-ticket'},[
      h('header',null,[text('b','LUMEN　/　光影租赁'),h(Status,{value:order.status,domain:'ORDER'})]),
      text('h2','租赁凭证　'+order.orderNo),
      text('p',stamp(order.rentalStartPlan)+' — '+stamp(order.rentalEndPlan)),
      ...items.map(item=>h('div',{class:'ticket-product',key:item.id},[
        h(Gear,{src:gearPath(item),alt:item.modelName}),h('div',null,[text('strong',item.modelName),text('small',`实物编号 ${item.assignedUnitNo||item.reservedUnitNo||'待分配'}　·　${item.itemNo}`)])])),
      h('div',{class:'ticket-fee'},[text('span','订单金额（含押金）'),text('strong',money(order.payableTotal))]),
      h('div',{class:'ticket-fee'},[text('span','其中可退押金'),text('b',money(order.depositTotal))]),
      text('small','仅作订单信息留存，不是发票或取机码。最终费用与退款以结算记录为准。'),
      h('button',{type:'button',class:'lab-primary',onClick:()=>window.print()},'打印或另存 PDF'),
    ]);
  }
  return ()=>h('section',{class:'progress-card'},[
    h(Steps,{status:props.order.status}),
    h('div',{class:'progress-caption'},[
      h('div',{class:'gear-strip'},props.items.slice(0,4).map(item=>h(Gear,{src:gearPath(item),alt:item.modelName,key:item.id}))),
      h('div',null,[text('strong',props.items.map(item=>item.modelName).join(' · ')),text('p',nextStep(props.order))]),
      !['PENDING_PAYMENT','CLOSED','CANCELLED'].includes(props.order.status)?h('button',{type:'button',class:'print-link pack-edit',onClick:()=>ticket.value=true},'租赁凭证'):null,
    ]),
    h(Dialog,{modelValue:ticket.value,'onUpdate:modelValue':v=>ticket.value=v,class:'ticket-dialog',width:'min(535px,94vw)',appendToBody:true,destroyOnClose:true,'aria-label':'租赁凭证'},{default:receipt}),
  ]);
}});
export const BookingItem=defineComponent({name:'BookingItem',props:['models','line','lines','onChange','onRemove'],setup(props){
  const Gear=resolve('crs-gear-image'),Selector=resolve('el-select'),Option=resolve('el-option'),Quantity=resolve('el-input-number'),edit=ref(false);
  return ()=>{
    const line=props.line,model=props.models.find(m=>String(m.id)===String(line.modelId));
    return h('div',{class:'booking-item'},[
      h(Gear,{src:model?.coverImage,alt:model?.name??'器材'}),
      h('div',{class:'booking-name'},[
        edit.value?h(Selector,{modelValue:line.modelId,filterable:true,'aria-label':'更换器材型号',onChange:value=>{line.modelId=value;edit.value=false;props.onChange()}},
          {default:()=>props.models.map(m=>h(Option,{key:m.id,value:m.id,label:m.name,disabled:props.lines.some(other=>other!==line&&String(other.modelId)===String(m.id))}))}):text('strong',model?.name||'选择型号'),
        h('button',{type:'button',onClick:()=>edit.value=!edit.value},edit.value?'取消更换':'更换型号'),
      ]),
      h(Quantity,{modelValue:line.qty,min:1,max:20,'aria-label':(model?.name||'器材')+'数量','onUpdate:modelValue':v=>line.qty=v,onChange:props.onChange}),
      props.lines.length>1?h('button',{type:'button',class:'remove-gear',onClick:props.onRemove},'移除'):null,
    ]);
  };
}});
export const BookingReceipt=defineComponent({name:'BookingReceipt',props:['quote'],setup(props){
  const Fee=resolve('crs-fee-breakdown');
  return ()=>{
    const q=props.quote, cents=n=>Math.round(Number(n??0)*100);
    const lines=[...q.lines.map(x=>({label:`${x.modelName} × ${x.qty}`,amount:x.rent,basis:`${x.days} 天 × ${x.dailyRent} 元/天`,source:x.quoteVersionCode})),
      {label:'选配费',amount:q.optionFee},{label:'配送费',amount:q.deliveryFee},
      {label:'合计（不含押金）',amount:(cents(q.payable)-cents(q.depositTotal))/100,emphasis:true},
      {label:'可退押金',basis:'验收合格后原路退还',amount:q.depositTotal}];
    return h('div',{class:'booking-fees','aria-live':'polite'},[h(Fee,{lines,totalLabel:'本次应付',total:q.payable})]);
  };
}});
