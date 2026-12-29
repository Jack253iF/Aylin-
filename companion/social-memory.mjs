import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'

// A participant can save a public preference and two other explicit public notes.
// Desktop history and voice transcripts never enter this database.
export class PublicNotes {
  constructor(path=':memory:') {
    this.db=new DatabaseSync(path)
    this.db.exec('PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS notes(scope TEXT PRIMARY KEY, note TEXT, expires INTEGER)')
  }
  scope(bot,channel,user){
    if(![bot,channel,user].every(x=>typeof x==='string'&&/^\d+$/.test(x))) throw Error('Identidad no disponible')
    return createHash('sha256').update([bot,channel,user].join('/')).digest('hex')
  }
  slot(scope,kind) {
    if(!['preferencia','broma','plan'].includes(kind))throw Error('Tipo inválido')
    return kind==='preferencia'?scope:scope+'-'+kind
  }
  profile(scope,now=Date.now()){
    const profile={}
    for(const k of ['preferencia','broma','plan']){
      const value=this.get(this.slot(scope,k),now)
      if(value)profile[k]=value
    }
    return profile
  }
  set(scope,text,now=Date.now()){
    const note=text.normalize('NFC').trim()
    if(!note||note.length>140||/[\p{Cc}\p{Cf}@<>]|https?:|contraseña|clave|token|\d{6}/iu.test(note)) return false
    this.db.prepare('INSERT OR REPLACE INTO notes VALUES (?,?,?)').run(scope,note,now+30*86400000)
    this.db.exec('DELETE FROM notes WHERE scope IN (SELECT scope FROM notes ORDER BY expires DESC LIMIT -1 OFFSET 300)')
    return true
  }
  get(scope,now=Date.now()){
    this.db.prepare('DELETE FROM notes WHERE expires<=?').run(now)
    return this.db.prepare('SELECT note FROM notes WHERE scope=?').get(scope)?.note
  }
  forget(scope){
    this.db.prepare('DELETE FROM notes WHERE scope IN (?,?,?)').run(scope,this.slot(scope,'broma'),this.slot(scope,'plan'))
  }
  close(){this.db.close()}
}

// Explicitly enabled, per-channel aggregates. Never store transcripts here.
export class FriendProfiles {
  constructor(db){
    this.db=db
    db.exec('CREATE TABLE IF NOT EXISTS friends(scope TEXT PRIMARY KEY,expires INTEGER,data TEXT)')
  }
  read(scope,now=Date.now()){
    this.db.prepare('DELETE FROM friends WHERE expires<=?').run(now)
    const row=this.db.prepare('SELECT data FROM friends WHERE scope=?').get(scope)
    return row?JSON.parse(row.data):null
  }
  update(scope,text='',enable=false,now=Date.now()){
    let f=this.read(scope,now)
    if(!f&&!enable)return null
    f??={turns:0,play:0,brief:0,style:'natural'}
    if(text){
      f.turns=Math.min(999,f.turns+1)
      f.play=Math.min(10,Math.max(0,f.play+(/jaja|xd\b|🤣|😂|bromea/i.test(text)?2:-.2)))
      f.brief=Math.max(-6,Math.min(6,f.brief+(text.length<48?1:-1)))
      if(/sin bromas|habla en serio|no bromees/i.test(text))f.style='serio'
      else if(/puedes bromear|hazme reír/i.test(text))f.style='juguetón'
      else if(/habla normal/i.test(text))f.style='natural'
    }
    this.db.prepare('INSERT OR REPLACE INTO friends VALUES(?,?,?)').run(scope,now+30*86400000,JSON.stringify(f))
    this.db.exec('DELETE FROM friends WHERE scope IN (SELECT scope FROM friends ORDER BY expires DESC LIMIT -1 OFFSET 500)')
    return f
  }
  forget(scope){this.db.prepare('DELETE FROM friends WHERE scope=?').run(scope)}
}
