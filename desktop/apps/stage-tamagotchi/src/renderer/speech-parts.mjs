// Retain trailing ambiguous punctuation until the next token (3.14, Sr. Pérez).
export function splitSpeech(input,final=false){
  const pieces=[]
  let rest=input
  if(/<think>|\x60\x60\x60/i.test(input)){
    if(!final)return {pieces,rest}
    rest=input.replace(/<think>[\s\S]*?(<\/think>|$)/gi,'').replace(/\x60\x60\x60[\s\S]*?(\x60\x60\x60|$)/g,'')
  }
  while(rest.length){
    const match=[...rest.matchAll(/[.!?…]+[»”"]?(?=\s)|[,;:](?=\s)/gu)].find(m=>{
      const prefix=rest.slice(0,m.index+m[0].length)
      return !/\b(sr|sra|dr|dra|ud|ej|etc)\.$/i.test(prefix) && (/[.!?…]/.test(m[0]) ? prefix.trim().length>=4 : prefix.length>=42)
    })
    const end=match?match.index+match[0].length:rest.length>125?rest.lastIndexOf(' ',120):-1
    if(end<1)break
    pieces.push(rest.slice(0,end).trim())
    rest=rest.slice(end).trimStart()
  }
  if(final&&rest.trim()){pieces.push(rest.trim());rest=''}
  return {pieces,rest}
}
