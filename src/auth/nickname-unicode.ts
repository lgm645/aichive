import generated from './unicode-nickname-data.json';

// Nickname-specific Unicode 16 authority. Runtime/locale normalize(), lowercase
// and Unicode property regex versions do not participate in the security key.
const data = generated as unknown as {
  decomposition: Record<string,string>; classes: Record<string,number>;
  composition: Record<string,string>; fold: Record<string,string>;
  allowedRanges: [number,number][];
};
const combiningClass = (c: string) => data.classes[c] ?? 0;
export function nicknameNfkc(value: string): string {
  const points: string[] = [];
  for (const c of value) {
    const cp=c.codePointAt(0)!;
    if (cp>=0xac00 && cp<=0xd7a3) {
      const s=cp-0xac00, tail=s%28;
      points.push(String.fromCodePoint(0x1100+Math.floor(s/588)),String.fromCodePoint(0x1161+Math.floor(s%588/28)));
      if(tail) points.push(String.fromCodePoint(0x11a7+tail));
    } else points.push(...(data.decomposition[c]??c));
  }
  for(let i=1;i<points.length;i++) {
    const c=points[i], cls=combiningClass(c); let j=i;
    if(cls) {
      while(j>0 && combiningClass(points[j-1])>cls) { points[j]=points[j-1];j--; }
      points[j]=c;
    }
  }
  if(!points.length) return '';
  const output=[points[0]]; let starter=0,lastClass=combiningClass(points[0]);
  for(const c of points.slice(1)) {
    const cls=combiningClass(c),first=output[starter].codePointAt(0)!,cp=c.codePointAt(0)!;
    let compound=data.composition[output[starter]+c];
    if(first>=0x1100 && first<=0x1112 && cp>=0x1161 && cp<=0x1175) compound=String.fromCodePoint(0xac00+(first-0x1100)*588+(cp-0x1161)*28);
    else if(first>=0xac00 && first<=0xd7a3 && (first-0xac00)%28===0 && cp>0x11a7 && cp<=0x11c2) compound=String.fromCodePoint(first+cp-0x11a7);
    if(compound && (lastClass===0 || lastClass<cls)) output[starter]=compound;
    else {if(cls===0) starter=output.length;output.push(c);lastClass=cls;}
  }
  return output.join('');
}

export function nicknameComparisonKey(value: string): string {
  return nicknameNfkc([...nicknameNfkc(value)].map(c=>data.fold[c]??c).join(''));
}

export function nicknameCharactersAllowed(value: string): boolean {
  return [...value].every(c=>{
    if(c==='_'||c==='-') return true;
    const cp=c.codePointAt(0)!;let lo=0,hi=data.allowedRanges.length-1;
    while(lo<=hi){const mid=Math.floor((lo+hi)/2),[first,last]=data.allowedRanges[mid];if(cp<first)hi=mid-1;else if(cp>last)lo=mid+1;else return true;}
    return false;
  });
}
