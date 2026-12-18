import { A as defineComponent, V as ref, k as h, p as money, F as resolve } from './index-Ba4sT9-a.js';
import { categoryNames } from './rental-kits.js';

const text=(tag,label,cls)=>h(tag,{class:cls},label);
const button=(label,click,attrs={})=>h('button',{type:'button',onClick:click,...attrs},label);
const lenses={
  L2470:{title:'旅行全能',range:'24–70 mm',focus:35,image:'/aperture-media/assets/p1-original.webp',note:'街景与合影，兼顾广角和日常特写。'},
  L85:{title:'人像特写',range:'85 mm',focus:85,image:'/aperture-media/assets/p2-original.webp',note:'突出人物，适合半身像和细节。'},
  L70200:{title:'远景捕捉',range:'70–200 mm',focus:135,image:'/images/field.webp',note:'收紧取景范围，适合远处的主体。'},
};
export function lensInfo(kit){
  const lens=kit.items.find(x=>x.categoryCode==='LENS');
  const info=lenses[lens?.modelCode]??{title:lens?.modelName??'自带镜头',range:lens?.modelCode??'自备',focus:50,image:'/images/studio.webp',note:kit.fit};
  const extra=kit.extra?.map(item=>categoryNames[item.categoryCode]).join(' + ');
  return {...info,title:info.title+(extra?' · '+extra:'')};
}
export function kitPhoto(kit,open){
  const info=lensInfo(kit);
  return button([h('img',{src:info.image,alt:'',class:'lens-'+info.focus}),text('span',info.range),text('small','取景示意　↗')],()=>open(info.focus),{class:'kit-photograph','aria-label':`体验 ${info.range} 取景`});
}
const scenes=[['山地','/images/field.webp','75% 42%'],['街景','/aperture-media/assets/p1-original.webp','30% 46%'],['人像','/aperture-media/assets/p2-original.webp','39% 29%']];
export const LensLab=defineComponent({name:'LensLab',props:['initial'],setup(props){
  const focus=ref(props.initial||35),scene=ref(focus.value===85?2:focus.value===35?1:0),stop=ref(2),stops=[1.4,2,2.8,4,5.6,8,11,16];
  return ()=>{
    const [name,src,pos]=scenes[scene.value],f=focus.value,aperture=stops[stop.value];
    const frame=sample=>h('img',{src,alt:sample?'':name+'取景示意',style:{objectPosition:pos,transformOrigin:pos,transform:`scale(${f/24})`}});
    return h('div',{class:'lens-lab'},[
      h('div',{class:'lens-screen',style:{'--blur':(7-stop.value)*.88+'px','--point':pos}},[
        frame(false),h('div',{class:'lens-in-focus'},[frame(true)]),
        h('div',{class:'lens-readout'},[text('strong',`${f} mm`),text('span','ƒ / '+aperture),text('span',`水平视角 ${ (360/Math.PI*Math.atan(18/f)).toFixed(1) }°`)]),
      ]),
      h('div',{class:'lens-knobs'},[
        h('div',{class:'lab-picks'},scenes.map(([title],i)=>button(title,()=>scene.value=i,{'aria-pressed':scene.value===i}))),
        h('label',null,['焦距',text('output',f+' mm'),h('input',{type:'range',min:24,max:200,step:1,value:f,'aria-label':'焦距','aria-valuetext':f+' 毫米',onInput:e=>focus.value=Number(e.target.value)})]),
        h('div',{class:'focus-presets'},[24,35,50,85,135,200].map(n=>button(String(n),()=>focus.value=n,{'aria-pressed':f===n}))),
        h('label',null,['光圈',text('output','ƒ / '+aperture),h('input',{type:'range',min:0,max:7,step:1,value:stop.value,'aria-label':'光圈','aria-valuetext':'F '+aperture,onInput:e=>stop.value=Number(e.target.value)})]),
        h('div',{class:'focus-presets'},[text('span','浅景深'),text('span','深景深')]),
        text('p',f<35?'广角 · 容纳更多环境与建筑':f<70?'标准 · 适合街景与日常记录':f<110?'中长焦 · 突出人物和局部':'长焦 · 拉近远处的主体','lens-use'),
      ]),
      text('p','以全画幅 36 mm 宽度估算水平视角。画面采用同图裁切和局部虚化，仅用于比较取景和景深变化，参数范围不代表单支镜头的规格。','lab-note'),
    ]);
  };
}});

// The packing list is a draft. Booking still goes through the existing preview API.
export const PackCase=defineComponent({name:'PackCase',props:['kit','available','prices','onBook','owned','budget'],setup(props){
  const Gear=resolve('crs-gear-image'),ids=ref(props.kit.items.map(x=>x.modelId));
  return ()=>{
    const picks=props.available.filter(x=>ids.value.includes(x.modelId)).sort((a,b)=>Object.keys(categoryNames).indexOf(a.categoryCode)-Object.keys(categoryNames).indexOf(b.categoryCode));
    const get=type=>picks.find(x=>x.categoryCode===type);
    const mount=kind=>props.owned?.categoryCode===kind?props.owned.mount:get(kind)?.mount;
    const lens=mount('LENS'),body=mount('BODY');
    const compatible=lens&&body&&(lens===body||get('ADAPTER')?.mount===lens+'→'+body);
    const warning=!body||!lens?'请补齐机身和镜头。':!compatible?`需要 ${lens}→${body} 转接环。`:'';
    const cents=n=>Math.round(Number(n??0)*100);
    const prices=picks.map(x=>props.prices.get(x.modelId));
    const total=k=>prices.reduce((n,q)=>n+cents(q[k]),0);
    const sub=total('rent')+total('optionFee')+Math.max(0,...prices.map(q=>cents(q.deliveryFee)));
    const over=props.budget!=null&&sub>cents(props.budget);
    const add=item=>{ids.value=[...picks.filter(x=>x.categoryCode!==item.categoryCode).map(x=>x.modelId),item.modelId]};
    const remove=item=>{ids.value=ids.value.filter(id=>id!==item.modelId)};
    return h('div',{class:'pack-flow'},[
      h('section',{class:'pack-box'},[
        h('header',null,[text('strong','LUMEN　/　KIT'),text('small',`已装入 ${picks.length} 件`)]),
        h('div',{class:'pack-grid'},Object.entries(categoryNames).map(([kind,label])=>{
          const item=get(kind),own=props.owned?.categoryCode===kind;
          return h('div',{class:['pack-slot',{filled:item,owned:own}],key:kind},[
            item?button([h(Gear,{key:item.modelId,src:item.coverImage,alt:item.modelName}),text('span',item.modelCode),text('small','移除')],()=>remove(item),{'aria-label':'移除 '+item.modelName}):text('span',own?`自带${label} · ${props.owned.mount}`:label),
          ]);
        })),
        text('small','同类器材可替换，点选已装入的器材可移除。'),
      ]),
      h('section',{class:'pack-options'},[text('h3','可选器材'),...props.available.filter(x=>x.categoryCode!==props.owned?.categoryCode).map(item=>{
        const packed=ids.value.includes(item.modelId);
        return button([text('span',item.modelName),text('small',packed?'已装入':get(item.categoryCode)?'替换':'装入')],()=>packed?remove(item):add(item),{'aria-pressed':packed,key:item.modelId});
      })]),
      h('footer',{class:'pack-footer'},[h('div',{'aria-live':'polite'},[
        text('strong','租金及费用 '+money(sub/100)),text('span','可退押金 '+money(total('deposit')/100)),
        text('small',warning||(over?'超出预算 '+money((sub-cents(props.budget))/100)+'（不含押金）':'卡口适配，提交前按实际档期和报价复核。'),warning||over?'pack-warning':''),
      ]),button('确认清单　'+money((sub+total('deposit'))/100),()=>props.onBook(picks),{class:'lab-primary',disabled:!!warning||!picks.length})]),
    ]);
  };
}});

export const CompareSheet=defineComponent({name:'CompareSheet',props:['entries','kitMode','fees'],setup(props){
  const diff=ref(false),second=ref(1),narrow=matchMedia('(max-width: 720px)'),compact=ref(narrow.matches);
  const resized=()=>compact.value=narrow.matches;
  return ()=>{
    const kits=props.kitMode,all=props.entries,idx=second.value<all.length?second.value:1;
    const columns=compact.value?[all[0],all[idx]]:all;
    const sub=r=>Number(kits?r.subtotal:r.totalWithoutDeposit);
    const title=entry=>kits?`${entry.index+1} · ${lensInfo(entry.row).title}`:entry.row.modelName;
    const low=Math.min(...all.map(e=>sub(e.row)));
    const lines=kits?[
      ['镜头',r=>lensInfo(r).range],['器材',r=>r.items.map(x=>x.modelCode).join(' + ')],['卡口适配',r=>r.fit],
      ...props.fees.map(([k,name])=>[name,r=>money(r[k])]),
    ]:[['型号',r=>r.modelCode],['租金',r=>money(r.rent)],['配送费',r=>money(r.deliveryFee)],['可退押金',r=>money(r.deposit)],['合计（不含押金）',r=>money(sub(r))],['卡口适配',r=>r.compatibility||'—']];
    const gap=r=>Math.round((sub(r)-sub(columns[0].row))*100)/100;
    function difference(value){return value===0?'相同':(value<0?'少 ':'多 ')+money(Math.abs(value)/100)}
    const comparisonNotes=columns.slice(1).map(({row,index})=>{
      const depositChange=Math.round((Number(row.deposit)-Number(columns[0].row.deposit))*100);
      const netChange=Math.round(gap(row)*100);
      return text('p',`${kits?'方案 '+(index+1):row.modelCode}：不含押金费用${difference(netChange)}，押金${difference(depositChange)}，本次应付${difference(netChange+depositChange)}。`,'compare-note');
    });
    const rows=lines.filter(([,format])=>!diff.value||new Set(columns.map(e=>format(e.row))).size>1);
    return h('section',{class:'kit-compare',id:'kit-comparison',tabindex:-1,onVnodeMounted:()=>narrow.addEventListener('change',resized),onVnodeUnmounted:()=>narrow.removeEventListener('change',resized)},[
      h('header',{class:'compare-top'},[text('h3','方案对比'),button('只看差异',()=>diff.value=!diff.value,{'aria-pressed':diff.value})]),
      compact.value&&all.length>2?h('label',{class:'versus'},['对照第一项',h('select',{value:idx,onChange:e=>second.value=Number(e.target.value)},all.slice(1).map((entry,i)=>h('option',{value:i+1},title(entry))))]):null,
      h('div',{class:'kit-table-scroll',tabindex:0,'aria-label':'费用对比表'},[
        h('table',null,[h('thead',null,[h('tr',null,[text('th','对比项目'),...columns.map(e=>h('th',{scope:'col'},[title(e),text('small',(e===columns[0]?'基准':gap(e.row)===0?'费用相同':(gap(e.row)>0?'多 ':'省 ')+money(Math.abs(gap(e.row))))+(sub(e.row)===low?' · 最低':''))]))])]),
          h('tbody',null,rows.map(([name,format])=>h('tr',{key:name},[h('th',{scope:'row'},name),...columns.map(e=>h('td',{class:{'price-best':name.startsWith('合计')&&sub(e.row)===low}},format(e.row)))]))),
        ]),
      ]),
      ...comparisonNotes,
      text('p',!rows.length?'所选项目当前没有差异。':'差价以第一项为基准，不含可退押金。最低费用仅比较已勾选项。','compare-note'),
    ]);
  };
}});
