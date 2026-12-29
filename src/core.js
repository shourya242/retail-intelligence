const MAX_ROWS=1000000, MAX_COLS=250;
function parseDelimited(source, delimiter=','){
  const text=source.replace(/^\uFEFF/,''); const data=[]; let row=[], value='', quoted=false, closed=false;
  const cell=()=>{row.push(value);value='';closed=false;if(row.length>MAX_COLS)throw Error('Maximum 250 columns supported.');};
  const line=()=>{cell();if(row.some(v=>v!==''))data.push(row);row=[];if(data.length>MAX_ROWS+1)throw Error('Maximum one million data rows supported.');};
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}else value+=c;continue;}
    if(c===delimiter){cell();continue;}
    if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;line();continue;}
    if(closed)throw Error('Unexpected text following a quoted cell.');
    if(c==='"'){if(value.length)throw Error('Unexpected quote inside an unquoted cell.');quoted=true;}else value+=c;
  }
  if(quoted)throw Error('Unclosed quoted cell. Check the file formatting.');
  if(row.length||value||closed)line();
  if(data.length<2)throw Error('The file needs a header and at least one data row.');
  const headers=data.shift().map(v=>v.trim());
  validateHeaders(headers);
  for(let i=0;i<data.length;i++){if(data[i].length!==headers.length)throw Error('Data row '+(i+1)+' has '+data[i].length+' fields; expected '+headers.length+'.');}
  return {headers,rows:data};
}
function validateHeaders(headers){if(!headers.length||headers.length>MAX_COLS||headers.some(v=>!v)||new Set(headers).size!==headers.length)throw Error('Column names must be nonempty and unique, with at most 250 columns.');}
function parseJSON(source){
  let raw;try{raw=JSON.parse(source.replace(/^\uFEFF/,''));}catch{throw Error('Invalid JSON file.');}
  if(!Array.isArray(raw)||!raw.length||raw.length>MAX_ROWS||raw.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('JSON must be a nonempty array of flat objects (maximum one million records).');
  const keys=new Set();for(const r of raw){for(const [k,v] of Object.entries(r)){if(v!==null&&typeof v==='object')throw Error('Nested JSON values are not supported. Flatten your records first.');keys.add(k);if(keys.size>MAX_COLS)throw Error('Maximum 250 columns supported.');}}
  const headers=[...keys];validateHeaders(headers);
  return {headers,rows:raw.map(r=>headers.map(k=>Object.hasOwn(r,k)&&r[k]!=null?String(r[k]):''))};
}
function num(v){const s=String(v??'').trim();if(!s)return null;const cleaned=/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)?s.replaceAll(',',''):s;if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(cleaned))return null;const n=Number(cleaned);return Number.isFinite(n)?n:null;}
function profile({headers,rows}){
  const p=headers.map(name=>({name,missing:0,numeric:0,nonempty:0,min:Infinity,max:-Infinity,sum:0,distinct:new Set()}));
  let missingCells=0;
  for(const row of rows)for(let i=0;i<headers.length;i++){const v=String(row[i]??'').trim(),s=p[i];if(!v){s.missing++;missingCells++;continue;}s.nonempty++;if(s.distinct.size<10001)s.distinct.add(v);const n=num(v);if(n!==null){s.numeric++;s.sum+=n;s.min=Math.min(s.min,n);s.max=Math.max(s.max,n);}}
  return {missingCells,columns:p.map(({distinct,...s})=>({...s,unique:distinct.size,uniqueCapped:distinct.size>10000,isNumeric:s.nonempty>0&&s.numeric/s.nonempty>=.9}))};
}
function monthKey(v){const m=String(v).trim().match(/^(\d{4})-(\d{2})(?:-(\d{2})(?:[ T].*)?)?$/);if(!m)return null;const y=+m[1],mo=+m[2],day=m[3]?+m[3]:1;if(mo<1||mo>12||day<1||day>new Date(Date.UTC(y,mo,0)).getUTCDate())return null;return m[1]+'-'+m[2];}
function aggregate({rows}, config){
  const {group,measure,operation,second=-1,month=false}=config;
  const groups=new Map();let total=0,used=0,skipped=0;
  for(const r of rows){
    let key=group<0?'All records':String(r[group]??'').trim()||'(Missing)';
    if(month&&group>=0){key=monthKey(key);if(key===null){skipped++;continue;}}
    let val=1;if(operation!=='count'){val=num(r[measure]);if(val===null){skipped++;continue;}if(operation==='product'){const n=num(r[second]);if(n===null){skipped++;continue;}val*=n;}if(!Number.isFinite(val)){skipped++;continue;}}
    if(!groups.has(key))groups.set(key,{label:key,sum:0,count:0});const g=groups.get(key);g.sum+=val;g.count++;total+=val;used++;
  }
  let list=[...groups.values()].map(g=>({label:g.label,value:operation==='average'?g.sum/g.count:g.sum,count:g.count}));
  if(month)list.sort((a,b)=>a.label.localeCompare(b.label));else list.sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label));
  return {groups:list,used,skipped,total:operation==='average'?(used?total/used:0):total};
}
function csvEscape(value){let str=String(value??'');if(typeof value==='string'&&/^[\s]*[=+@-]/.test(str))str="'"+str;return '"'+str.replaceAll('"','""')+'"';}
function makeCSV(rows){return rows.map(r=>r.map(csvEscape).join(',')).join('\r\n');}
if(typeof module!=='undefined')module.exports={parseDelimited,parseJSON,num,profile,monthKey,aggregate,makeCSV};
