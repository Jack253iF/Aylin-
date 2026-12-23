import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'

// A participant can deliberately save one public preference in the current channel.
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
  forget(scope){this.db.prepare('DELETE FROM notes WHERE scope=?').run(scope)}
  close(){this.db.close()}
}
