export const REGIONS=[
 {id:'punjabi',label:'Punjabi',native:'ਪੰਜਾਬੀ',terms:['punjabi','panjabi','punjab','ਪੰਜਾਬੀ','ਪੰਜਾਬ','पंजाबी','bhangra'],artists:['Diljit Dosanjh','Karan Aujla','Sidhu Moose Wala','AP Dhillon']},
 {id:'haryanvi',label:'Haryanvi',native:'हरियाणवी',terms:['haryanvi','haryanavi','hariyanvi','harayanvi','haryana','हरियाणवी','हरयाणवी','हरियाणा'],artists:['Masoom Sharma','Gulzaar Chhaniwala','Khasa Aala Chahar','Sapna Choudhary']},
 {id:'hindi',label:'Hindi',native:'हिन्दी',terms:['hindi','हिंदी','हिन्दी','bollywood'],artists:['Arijit Singh','Shreya Ghoshal','Sonu Nigam']}
];
export const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const generic=new Set(['music','song','songs','hits','playlist','latest','new','गाने','गीत','ਸੰਗੀਤ','ਗੀਤ']);
export function queryPlan(q){
 const tokens=normalize(q).split(' ').filter(Boolean),region=REGIONS.find(r=>r.terms.some(t=>tokens.includes(normalize(t))));
 if(!region)return {region:null,terms:[String(q).trim().slice(0,160)],tokens:tokens.filter(t=>!generic.has(t))};
 const remaining=tokens.filter(t=>!region.terms.map(normalize).includes(t)&&!generic.has(t)),broad=!remaining.length,suffix=remaining.join(' ');
 return {region,broad,terms:[...new Set((broad?[region.label,region.terms[1],region.native]:[q,suffix,region.label+' '+suffix]).map(x=>String(x).trim()).filter(Boolean))].slice(0,3),tokens:remaining};
}
export function matchTrack(t,q){
 const plan=queryPlan(q),text=normalize([t.title,t.artist,t.genre,t.description,t.language,t.collectionTitle].filter(Boolean).join(' ')),tokens=text.split(' ');
 if(plan.region&&plan.broad)return plan.region.terms.some(s=>tokens.includes(normalize(s)))||plan.region.artists.some(a=>text.includes(normalize(a)));
 return plan.tokens.length>0&&plan.tokens.every(w=>tokens.includes(w)||text.includes(w));
}
