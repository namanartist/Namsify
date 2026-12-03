const clean = value => String(value || '').trim().toLowerCase();
export function tasteProfile(liked, history, signals) {
  const artists = Object.create(null), genres = Object.create(null);
  function add(t, weight) {
    for (const [bucket, value] of [[artists,t.artist],[genres,t.genre]]) {
      const key=clean(value); if(key) bucket[key]=(bucket[key]||0)+weight;
    }
  }
  liked.forEach(t=>add(t,4));
  history.slice(0,50).forEach((t,i)=>{const s=signals[t.id]||{};const recency=Math.exp(-i/24);
    add(t,recency*(0.25+Math.min(4,s.completed||0)*1.5+Math.min(4,s.engaged||0)*.8-Math.min(5,s.skipped||0)*1.4));
  });
  return {artists,genres};
}
export function preferenceTerms(liked,history,signals) {
  const p=tasteProfile(liked,history,signals);
  const top=o=>Object.entries(o).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])[0]?.[0];
  return [...new Set([top(p.artists),top(p.genres)].filter(Boolean))];
}
export function recommend(pool,liked,history,signals,limit=18) {
  const p=tasteProfile(liked,history,signals);
  const scale=o=>Math.max(1,...Object.values(o).map(Math.abs));
  const sa=scale(p.artists),sg=scale(p.genres);
  const favorite=new Set(liked.map(t=>t.id)),recent=new Set(history.slice(0,8).map(t=>t.id));
  const all=[...new Map(pool.filter(t=>t?.id&&t.audio).map(t=>[t.id,t])).values()];
  const ranked=all.map((t,i)=>{
    const s=signals[t.id]||{};
    const score=.38*(p.artists[clean(t.artist)]||0)/sa+.32*(p.genres[clean(t.genre)]||0)/sg+.16*(1-i/Math.max(1,all.length))+.10*(favorite.has(t.id)?1:0)+.04*Math.min(1,(s.completed||0)/3)-.25*(recent.has(t.id)?1:0)-.25*Math.min(1,(s.skipped||0)/3);
    return {t,score};
  }).sort((a,b)=>b.score-a.score);
  const selected=[],counts=Object.create(null);
  for (const {t} of ranked) {const artist=clean(t.artist);if((counts[artist]||0)>=2)continue;selected.push(t);counts[artist]=(counts[artist]||0)+1;if(selected.length>=limit)break;}
  return selected;
}
