import { readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'

const words = line => new Set(line.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
  .match(/[a-z0-9]+/g)?.filter(w=>!['que','el','la','una','un','de','en','me','mi','es','por','a','y','te','se','los','con','del','aylin','tu','lo','para','ya','hay'].includes(w)))
export function indexExamples(data){
  const index=new Map(), exact=new Map()
  for(const line of data.split(/\r?\n/).slice(0,30000)){
    if(line.startsWith('#'))continue
    const [topic,user,reply,extra]=line.split('|').map(x=>x.trim())
    if(!user||!reply||extra!==undefined||line.length>220)continue
    const item={user,reply,keys:words(user),topic}
    exact.set(user.toLowerCase(),item)
    // Keep exact topic examples available, but avoid fuzzy retrieval of templated preference scripts.
    if(topic==='gustos')continue
    for(const key of item.keys){
      if(!index.has(key))index.set(key,[])
      index.get(key).push(item)
    }
  }
  return text=>{
    const hit=exact.get(text.trim().toLowerCase())
    if(hit)return JSON.stringify([hit.user,hit.reply])
    const query=words(text.slice(-700)), scores=new Map()
    for(const key of query){
      const rows=index.get(key)
      if(!rows||rows.length>500)continue
      for(const row of rows)scores.set(row,(scores.get(row)||0)+1)
    }
    let best, score=0
    for(const [row,n] of scores){
      if(row.keys.has('no')!==query.has('no'))continue
      const value=2*n/(query.size+row.keys.size)
      if(value>score && (n>=2||value>=.6)){score=value;best=row}
    }
    return best?JSON.stringify([best.user,best.reply]):''
  }
}
export function bank(file=join(dirname(process.execPath),'Dialogos-Aylin.txt')){
  let next=0, stamp, search
  return text=>{
    if(Date.now()>=next){
      next=Date.now()+5000
      try{
        const info=statSync(file)
        if(info.size>4_000_000)throw Error()
        if(stamp!==info.mtimeMs){
          search=indexExamples(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
          stamp=info.mtimeMs
        }
      }catch{search=stamp=undefined}
    }
    return search?.(text)||''
  }
}
