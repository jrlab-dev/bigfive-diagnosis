import {ids,tables,casts,brothers,wolfTable} from './routes.js';

export function ending(role,code) {
  if (!/^[1-5]{5}$/.test(code) || !tables[role]) return null;
  return lookup(tables[role],code);
}

function lookup(table,code) {
  // The classic story groups 1–2, 3, 4–5. Order: O, C, E, A, N.
  const index = [...code].reduce((n,v)=>3*n+(v<3?0:v>3?2:1),0);
  return ids[parseInt(table[index],16)];
}

export function scene(role,code,visiting=false) {
  const cast=(visiting?brothers:casts[role]).slice();
  cast[role]=code;
  return {role,code,cast,id:visiting?lookup(wolfTable,code):ending(role,code)};
}

export function guidedStory(code) {
  const first=scene(0,code);
  const other=experiment(0,code);
  return [first,scene(0,other.code),scene(3,code,first.id==='peace')];
}

export function experiment(role,code) {
  const current=ending(role,code);
  if (!current) return null;
  for (const factor of [3,1,0,2,4]) {
    for (const value of ['3','5','1']) {
      const next=code.slice(0,factor)+value+code.slice(factor+1);
      if (ending(role,next)!==current) return {code:next,factor,value};
    }
  }
}

export function ownResults() {
  try {
    const list=JSON.parse(localStorage.getItem('bigfive_my_results'));
    return list.filter(item=>item && /^[1-5]{5}$/.test(item.code) && ['10','30','120'].includes(String(item.version)) && !['shared','share','other'].includes(item.source));
  } catch { return []; }
}

export function ownCode(params, saved=ownResults) {
  const code=params.get('code') || params.get('type');
  const version=params.get('v') || '10';
  if (!/^[1-5]{5}$/.test(code) || !['10','30','120'].includes(version)) return null;
  if (['name','other_code','other_name','rel','idx','stored_my_code'].some(k=>params.has(k)) ||
      params.get('from')==='share' || params.get('ref')==='other') return null;
  if (params.get('saved')==='1' && !saved().some(r=>String(r.code)===code && String(r.version)===version)) return null;
  return code;
}
