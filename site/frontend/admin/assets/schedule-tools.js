const ms = time => new Date(time).valueOf();
const clamp = n => Math.max(0,Math.min(1,n));
export const stamp = time => time?.slice(0,16).replace('T',' ') ?? '—';
export const shortDate = time => stamp(time).slice(5);
export function segmentName(s){
  if(s.kind==='MAINTENANCE')return '维修封锁';
  const label={HOLD:'临时预留',IN_USE:'占用中',CONFIRMED:'已确认',CLOSED:'已结束',ENDED:'已结束',RELEASED:'已释放'}[s.status]||s.status;
  return [s.orderNo,label].filter(Boolean).join(' · ');
}
// Half-open, clipped planned intervals. Touching endpoints never count as an overlap.
export function scheduleRows(data){
  if(!data?.rows)return [];
  const from=ms(data.from),to=ms(data.to),duration=to-from;
  return data.rows.map(row=>{
    const ends=[],segments=[];
    for(const item of [...row.segments].sort((a,b)=>ms(a.planStart)-ms(b.planStart))){
      const a=Math.max(from,ms(item.planStart)),b=Math.min(to,ms(item.planEnd));
      if(!(a<b))continue;
      let lane=ends.findIndex(end=>end<=a);
      if(lane<0)lane=ends.length;
      ends[lane]=b;
      const rentLeft=item.rentalStart?clamp((ms(item.rentalStart)-a)/(b-a)):0;
      const rentRight=item.rentalEnd?clamp((ms(item.rentalEnd)-a)/(b-a)):1;
      const seg={...item,lane,left:(a-from)/duration,width:(b-a)/duration,rentLeft,rentWidth:Math.max(0,rentRight-rentLeft),overlaps:[]};
      for(const previous of segments){
        if(ms(previous.planEnd)<=a)continue;
        previous.overlaps.push(item);
        seg.overlaps.push(previous);
      }
      segments.push(seg);
    }
    return {...row,segments,lanes:ends.length,conflict:ends.length>1};
  });
}

