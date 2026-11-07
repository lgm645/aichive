export interface FieldValue {
  value:string;type?:string;required?:boolean;minLength?:number;maxLength?:number;
  validity?:Partial<Pick<ValidityState,"valueMissing"|"typeMismatch"|"tooShort"|"tooLong"|"patternMismatch"|"rangeUnderflow"|"rangeOverflow"|"stepMismatch"|"badInput">>;
  files?:ArrayLike<{name:string;type:string;size:number}>|null;accept?:string;maxBytes?:number;
}
export function fieldProblem(field:FieldValue):string {
  const v=field.validity??{}, file=field.files?.[0];
  if(v.valueMissing||(field.required&&field.type!=="password"&&field.type!=="file"&&!field.value.trim())||(field.required&&field.type==="file"&&!file))return "필수 항목입니다. 값을 입력하거나 선택해 주세요.";
  if(v.typeMismatch)return field.type==="email"?"이메일 주소 형식으로 입력해 주세요. 예: name@example.com":"올바른 주소 형식으로 입력해 주세요.";
  if(v.tooShort||(field.minLength!==undefined&&field.minLength>0&&field.value.length>0&&field.value.length<field.minLength))return `최소 ${field.minLength}자 이상 입력해 주세요.`;
  if(v.tooLong||(field.maxLength!==undefined&&field.maxLength>=0&&field.value.length>field.maxLength))return `최대 ${field.maxLength}자까지 입력할 수 있습니다.`;
  if(v.patternMismatch)return "안내된 입력 형식에 맞게 수정해 주세요.";
  if(v.rangeUnderflow||v.rangeOverflow||v.stepMismatch||v.badInput)return "허용된 범위의 값을 입력해 주세요.";
  if(field.type==="file"&&file){
    if(file.size===0)return "비어 있는 파일입니다. 내용이 있는 파일로 바꿔 주세요.";
    if(field.maxBytes&&file.size>field.maxBytes)return `최대 ${Math.round(field.maxBytes/1024/1024)} MiB 이하 파일을 선택해 주세요.`;
    const accepted=(field.accept??"").split(",").map(item=>item.trim()).filter(Boolean);
    if(accepted.length&&!accepted.some(item=>item.startsWith(".")?file.name.toLowerCase().endsWith(item.toLowerCase()):item.endsWith("/*")?file.type.startsWith(item.slice(0,-1)):file.type===item))return "허용된 파일 형식으로 바꿔 주세요. 입력칸의 파일 형식 안내를 확인할 수 있습니다.";
  }
  return "";
}
export function serverField(code:string,names:string[]):string|undefined {
  const name=code==="nickname_taken"?"nickname":code==="invalid_evidence"?"evidence":undefined;
  return name&&names.includes(name)?name:undefined;
}
