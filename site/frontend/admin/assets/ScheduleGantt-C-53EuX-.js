import {B as resolve, I as mounted, M as component, Y as ref, J as reactive, d as dayjs,
  f as date, i as useRouter, r as useRoute, j as h, n as api, t as useAuth, w as computed} from './index-BCa-hqxj.js';
import {t as OrderDrawer} from './OrderDetailDrawer-ANeopCkj.js';
import {scheduleRows, shortDate, segmentName, stamp} from './schedule-tools.js';
const day = dayjs.default;
const btn = (title,onClick,props={}) => h('button',{type:'button',onClick,...props},title);
const choices = [['BODY','机身'],['LENS','镜头'],['ADAPTER','转接环'],['GIMBAL','稳定器'],['LIGHT','灯光'],['AUDIO','收音']];
const filters = [['all','全部'],['free','无占用'],['busy','有占用'],['overlap','时段重叠']];
const colors = [['CONFIRMED','已确认'],['IN_USE','占用中'],['HOLD','临时预留'],['ENDED','已结束'],['MAINTENANCE','维修封锁']];
const pct = n=>`${n*100}%`;
export default component({name:'ScheduleGantt', setup(){
  const router=useRouter(),route=useRoute(),auth=useAuth(),models=ref([]),result=ref(null),busy=ref(false),error=ref('');
  const form=reactive({model:'',category:'',range:[]}),filter=ref('all'),selected=ref(null),drawer=ref(false),orderId=ref(null);
  const select=resolve('el-select'),option=resolve('el-option'),picker=resolve('el-date-picker'),panel=resolve('el-drawer');
  const canConflicts=()=>router.getRoutes().some(route=>route.path==='/schedule/conflicts'&&(!route.meta.perm||auth.has(route.meta.perm)));
  let request=0;
  function range(n){const from=day().startOf('day').subtract(n===7?1:3,'day');form.range=[from.toDate(),from.add(n-1,'day').toDate()]}
  async function load(){
    if(!form.range?.[1]){error.value='请选择起止日期';return}
    const [a,b]=form.range.map(v=>day(v).startOf('day'));
    const rev=++request; busy.value=true;error.value='';selected.value=null;
    try{
      const data=await api.schedule.gantt({modelId:form.model||undefined,categoryCode:form.category||undefined,from:date(a.toDate()),to:date(b.add(1,'day').toDate())});
      if(rev===request){result.value=data;filter.value='all'}
    }catch{if(rev===request){result.value=null;error.value='档期加载失败，请重新查询。'}}finally{if(rev===request)busy.value=false}
  }
  const focusUnit=ref(String(route.query.unit??''));
  range(14);mounted(()=>{api.catalog.models().then(v=>models.value=v).catch(()=>{models.value=[]});load()});
  const rows=computed(()=>scheduleRows(result.value));
  const matches=(r,k)=>k==='all'||(k==='free'&&!r.segments.length)||(k==='busy'&&r.segments.length)||(k==='overlap'&&r.conflict);
  function field(key,options,label){return h(select,{modelValue:form[key],'onUpdate:modelValue':v=>form[key]=v,clearable:true,placeholder:label,'aria-label':label},{default:()=>options.map(([value,name])=>h(option,{key:value,value,label:name}))})}
  function bar(row,s){
    const tone=s.kind==='MAINTENANCE'?'MAINTENANCE':s.status;
    const caption=segmentName(s);const hint=`${row.unitNo} · ${caption} · ${shortDate(s.planStart)} 至 ${shortDate(s.planEnd)}`;
    return btn([h('span',{class:'occ-fill',style:{left:pct(s.rentLeft),width:pct(s.rentWidth)}}),h('strong',null,caption)],()=>{selected.value={row,s}},
      {key:s.id,class:['occ-bar',tone,{'marked':s.overlaps.length}],title:hint,'aria-label':hint,style:{left:pct(s.left),width:pct(s.width),top:(s.lane*35+8)+'px'}});
  }
  function timeline(){
    const all=rows.value, shown=all.filter(r=>matches(r,filter.value)&&(!focusUnit.value||r.unitNo===focusUnit.value));
    const start=day(result.value.from), total=Math.max(1,day(result.value.to).diff(start,'day'));
    const step=Math.max(1,Math.ceil(total/40));const days=Array.from({length:Math.ceil(total/step)},(_,i)=>start.add(i*step,'day'));
    const current=day().startOf('day').diff(start,'day');
    const now=current>=0&&current<total? h('div',{class:'date-marker',style:{left:pct(current/total)},'aria-hidden':'true'}):null;
    return h('section',{class:'sheet time-sheet'},[
      h('div',{class:'lane-tools'},[
        h('div',{class:'segmented'},filters.map(([k,name])=>btn(`${name} ${all.filter(r=>matches(r,k)).length}`,()=>{filter.value=k;focusUnit.value=''},{'aria-pressed':filter.value===k}))),
        h('div',{class:'lane-key'},colors.map(([k,name])=>h('span',{class:k},name))),
      ]),
      h('div',{class:'lane-legend'},[h('span',null,`实物 ${all.length} 件　·　占用 ${all.reduce((sum,r)=>sum+r.segments.length,0)} 段`),h('span',null,'浅色为备货及验机缓冲，条纹为维修。点击色条查看详情。')]),
      focusUnit.value?btn(`已定位 ${focusUnit.value} · 显示全部`,()=>focusUnit.value='',{class:'ops-link',style:{marginBottom:'12px'}}):null,
      !shown.length?h('p',{class:'time-empty'},'当前筛选下没有匹配的器材。'):h('div',{class:'lane-scroll',tabindex:0,'aria-label':'器材占用时间轴'},[
        h('div',{class:'lane-matrix',style:{'--ticks':days.length,'--span':total,'--interval':pct(step/total),'--sheet-width':(166+days.length*56)+'px'}},[
          h('div',{class:'lane-line lane-days'},[h('div',{class:'lane-name'},`实物  /  ${start.format('YYYY.MM')}`),h('div',{class:'lane-track'},days.map((d,i)=>h('div',{class:{today:d.isSame(day(),'day')},style:{left:pct(i*step/total),width:pct(Math.min(step,total-i*step)/total)}},[h('b',null,d.format('M/D')),h('small',null,d.isSame(day(),'day')?'今天':'周'+'日一二三四五六'[d.day()])])))]),
          ...shown.map(row=>h('div',{key:row.unitId,class:['lane-line',{'has-overlap':row.conflict}]},[
            h('div',{class:'lane-name',title:row.modelName},[h('strong',null,row.unitNo),h('small',null,row.modelCode),row.conflict?btn('重叠',()=>selected.value={row,s:row.segments.find(t=>t.overlaps.length)},{class:'collision'}):null]),
            h('div',{class:'lane-track',style:{height:(Math.max(1,row.lanes)*35+8)+'px'}},[now,...row.segments.map(s=>bar(row,s))]),
          ])),
        ]),
      ]),
    ]);
  }
  function details(){const {s,row}=selected.value;return h('div',{class:'occupancy-details'},[
    h('h2',null,row.unitNo+' · '+row.modelCode),h('p',null,row.modelName),
    s.overlaps.length?h('p',{class:'overlap-callout'},'存在时间重叠，请核对下方记录。'):null,
    ...[s,...s.overlaps].map(entry=>h('section',{key:entry.id},[
      h('h3',null,segmentName(entry)+'  ·  '+entry.occNo),
      h('small',null,entry.kind==='MAINTENANCE'?'维修封锁':'计划占用（含缓冲）'),h('p',null,stamp(entry.planStart)+' — '+stamp(entry.planEnd)),
      entry.kind!=='MAINTENANCE'&&entry.rentalStart?h('div',null,[h('small',null,'约定租期'),h('p',null,stamp(entry.rentalStart)+' — '+stamp(entry.rentalEnd))]):null,
      entry.actualHours!=null?h('p',null,`实际占用 ${entry.actualHours} 小时`):null,
      entry.orderId&&auth.has('order:order:list')?btn('查看订单 '+entry.orderNo,()=>{orderId.value=entry.orderId;selected.value=null;drawer.value=true},{class:'ops-link'}):null,
    ])),
    canConflicts()?btn('查看该实物的冲突记录',()=>router.push({path:'/schedule/conflicts',query:{keyword:row.unitNo}}),{class:'ops-main'}):null,
  ])}
  return ()=>h('div',{class:'schedule-room'},[
    h('div',{class:'ops-head'},[h('div',null,[h('h2',null,'档期甘特图'),h('p',null,'按实物查看租期、物流缓冲与维修占用')]),h('div',{class:'segmented'},[7,14,30].map(n=>btn(n+' 天',()=>{range(n);load()},{'aria-pressed':form.range?.length===2&&day(form.range[1]).diff(day(form.range[0]),'day')===n-1})))]),
    h('div',{class:'sheet schedule-filters'},[field('model',models.value.map(m=>[m.id,m.modelCode+' '+m.name]),'全部型号'),field('category',choices,'全部分类'),h(picker,{modelValue:form.range,'onUpdate:modelValue':v=>form.range=v,type:'daterange','start-placeholder':'开始日期','end-placeholder':'结束日期'}),btn(busy.value?'查询中…':'查询',load,{class:'ops-main',disabled:busy.value})]),
    error.value?h('p',{role:'alert'},error.value):null,
    busy.value?h('div',{class:'sheet ops-skeleton',role:'status'},'正在读取档期…'):result.value?timeline():null,
    h(panel,{modelValue:!!selected.value,'onUpdate:modelValue':v=>{if(!v)selected.value=null},title:'占用详情',size:'min(460px, 95vw)',appendToBody:true},{default:()=>selected.value?details():null}),
    h(OrderDrawer,{modelValue:drawer.value,'onUpdate:modelValue':v=>drawer.value=v,orderId:orderId.value}),
  ]);
}});


