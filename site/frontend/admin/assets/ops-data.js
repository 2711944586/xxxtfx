export function kpiDelta(item, previous){
  const last=previous?.find(x=>x.key===item.key)?.value;
  if(last==null)return '暂无上期数据';
  if(Number(last)===0)return '上期为 0 · 本期 '+Number(item.value)+item.unit;
  const diff=(Number(item.value)-Number(last))/Math.abs(Number(last))*100;
  return `较上期 ${diff>0?'+':''}${diff.toFixed(1)}%`;
}
// Keep missing observations null. Never interpolate a missing day or a partial week.
export function trendRows(rows,from,to,weekly){
  const source=new Map(rows.map(r=>[r.date.slice(0,10),r])),groups=[];
  for(let date=from;date.isBefore(to);date=date.add(1,'day')){
    const key=date.format('YYYY-MM-DD');
    if(!weekly||!groups.length||date.day()===1)groups.push([]);
    groups.at(-1).push(source.get(key)??{date:key,orders:null,income:null});
  }
  return groups.map(days=>{
    const sum=k=>days.some(d=>d[k]==null)?null:days.reduce((n,d)=>n+Math.round(Number(d[k])*100),0)/100;
    const label=days[0].date.slice(5)+(days.length>1?' 至 '+days.at(-1).date.slice(5):'');
    return {label,orders:sum('orders'),income:sum('income'),days};
  });
}
export function trendOptions(points,wall){
  const ink=wall?'#bfd1e3':'#485e78',line=wall?'#30435a':'#e2e9f1';
  const axis={type:'value',nameTextStyle:{color:ink},axisLabel:{color:ink},splitLine:{lineStyle:{color:line}}};
  return {
    color:wall?['#72a4ff','#4bd4c5']:['#3f69bc','#087d79'],tooltip:{trigger:'axis',confine:true,axisPointer:{type:'shadow'}},
    legend:{top:2,textStyle:{color:ink},itemGap:18,itemWidth:14,itemHeight:8},
    grid:{left:40,right:58,bottom:30,top:53},
    xAxis:{type:'category',data:points.map(p=>p.label),axisTick:{show:false},axisLabel:{color:ink,hideOverlap:true,formatter:value=>value.split(' 至 ')[0]},axisLine:{lineStyle:{color:line}}},
    yAxis:[{...axis,name:'单',minInterval:1},{...axis,name:'元',splitLine:{show:false}}],
    series:[{name:'确认订单',type:'bar',data:points.map(p=>p.orders),barMaxWidth:18,itemStyle:{borderRadius:[3,3,0,0]}},
      {name:'租金与配送',type:'line',yAxisIndex:1,data:points.map(p=>p.income),smooth:false,connectNulls:false,symbol:'circle',symbolSize:5,lineStyle:{width:2}}],
  };
}
