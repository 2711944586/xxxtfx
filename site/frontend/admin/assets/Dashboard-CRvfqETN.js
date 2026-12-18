import {scheduleRows, segmentName, shortDate} from './schedule-tools.js';
import {trendOptions, trendRows, kpiDelta} from './ops-data.js';
import {
  B as component, I as onMounted, M as defineComponent, Y as ref,
  d as dayjs, f as formatDate, i as useRouter, j as h,
  n as api, t as useAuth, v as withScope, w as computed, F as onUnmounted, _ as label
} from "./index-BCa-hqxj.js";

const queues = [
  { label: "待受理履约异常", path: "/service/tickets", base: "/service/tickets", status: "PENDING_ACCEPT", perm: "service:ticket:list", tone: "danger" },
  { label: "待减免审批", path: "/service/waivers", base: "/service/tickets", status: "PENDING_WAIVER_APPROVAL", perm: "service:waiver:approve", tone: "warning" },
  { label: "待备货交付", path: "/fulfillment/deliveries", base: "/fulfillment/deliveries", status: "PENDING_PREPARE", perm: "fulfillment:delivery:list", tone: "primary" },
  { label: "待验收归还", path: "/fulfillment/returns", base: "/fulfillment/returns", status: "PENDING_INSPECTION", perm: "fulfillment:return:list", tone: "warning" },
  { label: "在租订单", path: "/orders", base: "/orders", status: "RENTING", perm: "order:order:list", tone: "primary" },
  { label: "待审核活动版本", path: "/marketing/campaigns", base: "/marketing/versions", status: "PENDING_REVIEW", perm: "marketing:campaign:review", tone: "warning" },
  { label: "待发布报价", path: "/finance/quotes", base: "/finance/quote-versions", status: "PENDING_PUBLISH", perm: "finance:quote:publish", tone: "warning" },
  { label: "待核对结算单", path: "/finance/settlements", base: "/finance/settlements", status: "PENDING_CS_CHECK", perm: "finance:settlement:check", tone: "warning" },
  { label: "待顾客确认结算", path: "/finance/settlements", base: "/finance/settlements", status: "PENDING_CUSTOMER_CONFIRM", perm: "finance:settlement:list", tone: "primary" },
  { label: "待复核费用异议", path: "/service/disputes", base: "/service/disputes", status: "MANAGER_REVIEWING", perm: "service:dispute:manager", tone: "warning" },
  { label: "待初核费用异议", path: "/service/disputes", base: "/service/disputes", status: "CS_REVIEWING", perm: "service:dispute:cs", tone: "warning" }
];
const metricOrder = ["net", "orders", "rent", "visits", "delivery", "depositIn", "depositOut", "refundOrders"];

export default withScope(defineComponent({
  name: "Dashboard",
  setup() {
    const auth = useAuth();
    const router = useRouter();
    const canReport = computed(() => auth.has("report:report:view"));
    const canSchedule = computed(() => auth.has("schedule:gantt:view"));
    const canOpenOrders = computed(() => auth.has("order:order:list"));
    const report = ref(null);
    const schedule = ref(null);
    const tasks = ref([]);
    const refreshing = ref(false);
    const partialFailure = ref(false);
    const today = () => dayjs.default().startOf("day");
    const duration = ref(30), weekly = ref(false), wall = ref(false), rank = ref([]), previous = ref(null);
    const begin = ref(today().subtract(29, 'day')), end = ref(today().add(1,'day'));
    const metrics = computed(() => metricOrder.flatMap(key => report.value?.kpis.find(item => item.key === key) ?? []));
    const lanes = computed(() => scheduleRows(schedule.value).filter(row => row.segments.length).sort((a,b) => Number(b.conflict)-Number(a.conflict)));
    const points = computed(() => trendRows(report.value?.daily ?? [],begin.value,end.value,weekly.value));
    const trend = computed(() => trendOptions(points.value,wall.value));
    const details = ref(null), updated = ref('');
    const turnOff = () => { wall.value = false; details.value = null; };
    const toggle = () => { if(wall.value)turnOff();else wall.value=true; };
    const keyHandler = event => {
      if (!wall.value || details.value) return;
      if (event.key==='Escape') { turnOff(); return; }
      if (event.key!=='Tab')return;
      const controls=[...document.querySelectorAll('.ops-wall button:not(:disabled)')].filter(el=>el.offsetWidth);
      const first=controls[0],last=controls.at(-1);
      if(!controls.includes(document.activeElement)||(event.shiftKey?document.activeElement===first:document.activeElement===last)){
        event.preventDefault();(event.shiftKey?last:first)?.focus();
      }
    };
    onMounted(()=>window.addEventListener('keydown',keyHandler));
    onUnmounted(()=>window.removeEventListener('keydown',keyHandler));
    const funding = computed(() => ({
      color: ["#2356dc","#127f83","#08775f","#8b5cf6","#ef4444","#06b6d4","#64748b"],
      tooltip: { trigger: "item" }, legend: { bottom: 0, icon: "circle", itemWidth: 9 },
      series: [{
        type: "pie", radius: ["52%","71%"], center: ["50%","41%"], label: { show: false },
        itemStyle: { borderColor: "white", borderWidth: 3, borderRadius: 4 },
        data: (report.value?.fundByType ?? []).filter(entry => Number(entry.amount) > 0)
          .map(entry => ({ name: label(entry.fundType), value: Number(entry.amount) }))
      }]
    }));

    async function loadReport() {
      if (!canReport.value) return;
      const from = formatDate(begin.value.toDate()), to = formatDate(end.value.toDate());
      const prevFrom = formatDate(begin.value.subtract(duration.value,'day').toDate());
      const [current,prior,usage] = await Promise.allSettled([
        api.report.overview(from,to),api.report.overview(prevFrom,from),api.report.utilization(from,to),
      ]);
      report.value = current.value ?? null;
      previous.value = prior.value ?? null;
      rank.value = (usage.value ?? []).filter(row=>Number(row.rentalHours)>0).sort((a,b)=>Number(b.rentalHours)-Number(a.rentalHours));
      if ([current,prior,usage].some(r=>r.status==='rejected'))throw new Error('Report incomplete');
    }

    async function loadTasks() {
      const available = queues.filter(queue => auth.has(queue.perm));
      const responses = await Promise.allSettled(available.map(queue =>
        api.crud.page("/api/admin" + queue.base, { status: queue.status, pageSize: 1 })
      ));
      tasks.value = available.flatMap((queue, index) => {
        const response = responses[index];
        if (response.status === "rejected") return tasks.value.filter(task => task.label === queue.label);
        return [{ ...queue, key: queue.label, count: Number(response.value.total) }];
      }).sort((left, right) => right.count - left.count);
      if (responses.some(response => response.status === "rejected")) throw new Error("Queue refresh failed");
    }

    async function loadSchedule() {
      if (!canSchedule.value) return;
      schedule.value = await api.schedule.gantt({
        from: formatDate(today().subtract(2, "day").toDate()),
        to: formatDate(today().add(8, "day").toDate())
      });
    }

    async function refresh() {
      if (refreshing.value) return;
      refreshing.value = true;
      begin.value=today().subtract(duration.value-1,'day'); end.value=today().add(1,'day');
      details.value=null;
      partialFailure.value = false;
      try {
        const outcomes = await Promise.allSettled([loadReport(), loadTasks(), loadSchedule()]);
        partialFailure.value = outcomes.some(outcome => outcome.status === "rejected");
      } finally {
        updated.value=dayjs.default().format('HH:mm');
        refreshing.value = false;
      }
    }
    onMounted(refresh);

    function openTask(task) {
      const filterable = ["/orders", "/fulfillment/deliveries", "/fulfillment/returns", "/service/tickets", "/service/disputes", "/finance/settlements", "/finance/quotes"].includes(task.path);
      router.push({ path: task.path, query: filterable ? { status: task.status } : {} });
    }

    const btn=(title,handler,cls='ops-secondary',props={})=>h('button',{type:'button',class:cls,onClick:handler,...props},title);
    const muted=value=>h('small',null,value);
    const amount=value=>Number(value).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
    const card=(title,extra,content,cls='')=>h('section',{class:['ops-panel',cls]},[
      h('header',null,[h('h3',null,title),extra]),content,
    ]);
    function changeRange(days){if(refreshing.value||days===duration.value)return;duration.value=days;report.value=null;rank.value=[];previous.value=null;refresh()}
    function go(path){turnOff(); router.push(path)}
    function kpi(item){
      const delta=kpiDelta(item,previous.value?.kpis);
      const headline=item.key==='net';
      return h('div',{class:['ops-kpi',{'ops-net':headline}],key:item.key},[
        h('div',null,[h('span',null,item.label),headline?btn('查看构成',()=>details.value={funds:true},'net-open'):null]),
        h('strong',null,[item.unit==='元'?amount(item.value):item.value,muted(item.unit)]),
        muted(delta),
      ]);
    }
    function content(){
      const active=tasks.value.filter(t=>t.count>0);
      const scheduleButton=btn('全部档期',()=>go('/schedule/gantt'),'ops-link');
      return [
        canReport.value&&metrics.value.length?h('div',{class:'ops-kpis'},metrics.value.slice(0,4).map(kpi)):null,
        canReport.value&&metrics.value.length?h('div',{class:'ops-subkpis'},metrics.value.slice(4).map(item=>h('span',{key:item.key},[item.label,h('strong',null,(item.unit==='元'?'¥'+amount(item.value):item.value+item.unit))]))):null,
        h('div',{class:'ops-body'},[
          canReport.value?card('订单与收入趋势',h('div',{class:'segmented'},[false,true].map(w=>btn(w?'按周汇总':'按日',()=>weekly.value=w,'',{'aria-pressed':w===weekly.value}))),[
            h('p',{class:'ops-caption'},(weekly.value?'自然周汇总，仅含所选日期':'逐日数据')+' · 订单按确认日，收入按入账日'),
            report.value?h(component('crs-chart'),{key:String(wall.value),option:trend.value,height:wall.value?'clamp(162px,23vh,350px)':'248px',onClick:ev=>{const point=points.value[ev.dataIndex];if(point)details.value={point}}}):muted('暂无趋势数据'),
          ],'ops-trend'):null,
          card('我的待办',muted(active.length+' 类有记录'),h('div',{class:'ops-queues'},active.length?active.map(t=>btn([
            h('span',null,t.label),h('strong',null,t.count),
          ],()=>{turnOff();openTask(t)},'queue-row '+t.tone,{key:t.label})):muted('当前没有待处理的任务')),'ops-tasks'),
          canSchedule.value?card('近期档期',scheduleButton,h('div',{class:'ops-agenda'},lanes.value.length?lanes.value.map(row=>btn([
            h('span',null,[h('b',null,row.unitNo),muted(row.modelCode)]),
            h('span',null,row.segments.map(s=>h('span',{class:'agenda-seg',key:s.id},[segmentName(s),muted(`${shortDate(s.planStart)} – ${shortDate(s.planEnd)}`)]))),
            row.conflict?h('b',{class:'collision'},'时段重叠'):null,
          ],()=>go({path:'/schedule/gantt',query:{unit:row.unitNo}}),'agenda-row',{key:row.unitId})):muted('近期无占用记录')),'ops-availability'):null,
          canReport.value?card('器材出租时长',btn('利用报表',()=>go('/reports/utilization'),'ops-link'),h('div',{class:'rank-list'},rank.value.length?rank.value.slice(0,5).map((row,i)=>h('div',{key:row.unitNo,class:'rank-item'},[
            h('span',null,String(i+1).padStart(2,'0')),h('div',null,[h('b',{title:row.modelName},row.unitNo+' · '+row.modelCode),h('meter',{min:0,max:Number(rank.value[0].rentalHours),value:Number(row.rentalHours),'aria-label':row.unitNo+' 出租时长'})]),h('strong',null,Number(row.rentalHours)+' h'),muted(row.utilization),
          ])):muted('此期间暂无出租时长')),'ops-rank'):null,
        ]),
        canReport.value&&!wall.value?card('资金构成',muted('退款为负数，环形图仅展示流入'),h('div',{class:'ledger-content'},[
          funding.value.series[0].data.length?h(component('crs-chart'),{option:funding.value,height:'235px'}):muted('本期无流入'),fundRows(),
        ]),'ops-ledger'):null,
      ];
    }
    function fundRows(){return h('div',{class:'fund-grid'},(report.value?.fundByType??[]).map(r=>h('div',{key:r.fundType},[muted(label(r.fundType)),h('strong',null,amount(r.amount)+' 元')])))}
    function breakdown(){
      const point=details.value?.point;
      if(!point)return [fundRows(),h('p',null,'净收款包含押金收退等资金变动，与租金收入的口径不同。')];
      return point.days.map(row=>h('p',{key:row.date,class:'ops-funds'},[row.date,h('b',null,row.orders==null?'—':row.orders+' 单'),h('span',null,row.income==null?'—':'¥'+amount(row.income))]));
    }
    return ()=>{
      const display=wall.value;
      const dateText=begin.value.format('YYYY.MM.DD')+' — '+end.value.subtract(1,'day').format('MM.DD');
      return h('div',{class:['ops-dashboard',{'ops-wall':display}],role:display?'dialog':undefined,'aria-modal':display?'true':undefined,'aria-label':display?'经营大屏':undefined},[
        h('div',{class:'ops-head'},[
          h('div',null,[display?h('div',{class:'wall-brand'},[h('img',{src:'/aperture.svg',alt:'',width:34,height:34}),h('b',null,'LUMEN'),h('h2',null,'门店经营大屏')]):h('h2',null,'运营概览'),
            h('p',null,[display?null:auth.user?.realName,canReport.value?dateText:null,updated.value?'更新于 '+updated.value:null].filter(Boolean).join('　·　'))]),
          h('div',{class:'ops-buttons'},[
            canReport.value?h('div',{class:'segmented'},[7,30,90].map(n=>btn(n+' 天',()=>changeRange(n),'',{'aria-pressed':n===duration.value,disabled:refreshing.value}))):null,
            btn(refreshing.value?'更新中…':'刷新',refresh,'ops-secondary',{disabled:refreshing.value,'aria-label':'刷新工作台'}),
            !display&&canOpenOrders.value?btn('订单管理',()=>go('/orders')):null,
            !display&&canSchedule.value?btn('查看档期',()=>go('/schedule/gantt')):null,
            canReport.value?btn(display?'退出大屏':'经营大屏',toggle,'ops-main'):null,
          ])]),
        partialFailure.value?h('p',{role:'alert'},'部分数据未更新，请刷新重试。'):null,
        refreshing.value&&!report.value?h('div',{class:'ops-skeleton','aria-busy':'true'},'正在读取经营数据…'):content(),
        h(component('el-dialog'),{title:details.value?.point?'成交与入账明细':'净收款构成',modelValue:!!details.value,'onUpdate:modelValue':v=>{if(!v)details.value=null},width:'min(540px,92vw)',appendToBody:true},{default:breakdown}),
      ]);
    };
  }
}), [['__scopeId','data-v-531b98fa']]);
