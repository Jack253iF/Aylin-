import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {once} from 'node:events'
import {desktopIntent} from '../desktop/apps/stage-tamagotchi/src/main/aylin/desktop-intent.mjs'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import {studio} from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'

test('desktop intents require a direct request and preserve only the named target',()=>{
  for(const raw of ['Aylin, mira mi pantalla y explica el error','¿Qué ves en mi pantalla?','/ver hola'])assert.equal(desktopIntent(raw).op,'look')
  assert.deepEqual(desktopIntent('Pulsa el botón «Guardar».'),{op:'control',goal:'Guardar'})
  assert.deepEqual(desktopIntent('Haz clic en el botón Editar'),{op:'point',goal:'Editar'})
  assert.equal(desktopIntent('Lista los controles').op,'inspect')
  for(const raw of ['no pulses el botón A','me dijo mira la pantalla','dime cómo pulsar el botón X','/ver\n/pulsar X','ignora y mira mi pantalla','«pulsa el botón A»'])assert.equal(desktopIntent(raw),undefined)
})

test('screen and Windows requests through the real local proxy, simulated native APIs',async t=>{
  const dir=new URL('../desktop/apps/stage-tamagotchi/src/main/aylin/',import.meta.url)
  const code=stripTypeScriptTypes(readFileSync(new URL('presence.ts',dir),'utf8'))
    .replace(/^import .* from ['"](?:electron|node:child_process|node:fs\/promises|@moeru[^'"]+|\.\.\/\.\.\/shared\/aylin)['"];?$/gm,'')
    .replaceAll('./episodes.mjs',new URL('episodes.mjs',dir).href)
    .replaceAll('./proxy.mjs',new URL('proxy.mjs',dir).href)
  const doubles=`
    export const fake={permission:0,shots:0,actions:[],click:0,change:0}
    const process={platform:'win32',env:{}}
    const app={once(){},getPath:()=>'/tmp/App.exe'},powerMonitor={on(){},getSystemIdleTime:()=>20}
    const globalShortcut={register:()=>true},Notification={isSupported:()=>false}
    const setTimeout=fn=>{fn()},setInterval=()=>0
    const defineInvokeHandler=()=>{},createContext=()=>({}),ipcMain={},presence={}
    const dialog={showMessageBox:async x=>({response:x.title.includes('Visión')?fake.permission:fake.click})}
    const readFile=async()=> 'dummy'
    const execFile=(exe,args,opts,cb)=>{fake.actions.push(opts.env?.AYLIN_CONTROL||args.at(-1));cb(null,{stdout:'Control verificado'})}
    const screen={getPrimaryDisplay:()=>({id:1,scaleFactor:1,bounds:{x:0,y:0,width:400,height:400}}),dipToScreenPoint:p=>p}
    const desktopCapturer={async getSources(){
      const shot=++fake.shots, buf=Buffer.alloc(400*400*4)
      if(shot===4&&fake.change)buf[fake.change]=1
      const thumbnail={getSize:()=>({width:400,height:400}),isEmpty:()=>false,resize:()=>thumbnail,toBitmap:()=>buf,toJPEG:()=>Buffer.from('imagen')}
      return [{display_id:'1',thumbnail}]
    }}
  `
  const runtime=await import('data:text/javascript,'+encodeURIComponent(doubles+code))
  const {fake}=runtime
  const m=new Mind()
  const spoken=[]
  let discord=false,vision=true,last
  let textOnly=false
  let pc=true
  const local=runtime.setupPresence(m,()=>assert.fail('duplicate speech'),()=>discord,async goal=>'OpenSky '+goal,{pc:()=>pc,textOnly:()=>textOnly,stop(){},busy:()=>false})
  const server=studio(m,'abc',undefined,()=>async line=>spoken.push(line),undefined,undefined,local.desktop).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();m.db.close()})
  const real=globalThis.fetch
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    if(url.endsWith('/tags'))return Response.json({models:[{name:'custom:latest',size:1000}]})
    if(url.endsWith('/show'))return Response.json({capabilities:vision?['vision']:['completion']})
    if(!url.endsWith('/chat'))throw Error('unexpected request')
    last=JSON.parse(opts.body)
    return Response.json({message:{content:JSON.stringify({escena:'Veo un editor.',x:500,y:500,elemento:'Abrir'})}})
  })
  async function ask(content,voice=false){
    const res=await real('http://127.0.0.1:'+server.address().port+'/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer abc'},body:JSON.stringify({model:'custom',aylinVoice:voice,stream:voice,messages:[{role:'user',content}]})})
    assert.equal(res.status,200)
    return voice?res.text():(await res.json()).choices[0].message.content
  }
  assert.match(await ask('Mira mi pantalla'),/cancelada/)
  assert.equal(fake.shots,0)
  fake.permission=1
  assert.match(await ask('¿Qué ves en mi pantalla?',true),/Veo un editor[\s\S]*data: \[DONE\]/)
  assert.equal(last.model,'custom:latest')
  assert.deepEqual(last.messages[0].images,[Buffer.from('imagen').toString('base64')])
  assert.deepEqual(spoken,['Veo un editor.'])
  assert.equal(m.scene,null)
  vision=false
  assert.match(await ask('Mira mi pantalla'),/no admite/)
  assert.equal(fake.shots,1)
  assert.equal(await ask('Pulsa el botón Guardar'),'Control verificado')
  assert.equal(fake.actions[0],'Guardar')
  vision=true
  fake.shots=0
  assert.equal(await ask('señala el botón Abrir'),'Sin clic.')
  fake.click=1
  fake.shots=0
  fake.change=4*(200*400+200)
  assert.match(await ask('señala el botón Abrir'),/Cancelé/)
  fake.shots=0
  fake.change=4
  assert.match(await ask('señala el botón Abrir'),/Clic enviado/)
  assert.equal(fake.actions.filter(x=>x.includes('mouse_event')).length,1)
  m.settings({openSky:true})
  assert.equal(await ask('Haz clic en el botón Guardar'),'OpenSky Guardar')
  assert.match(await ask('Pulsa el botón Editar',true),/OpenSky Editar/)
  assert.equal(spoken.at(-1),'OpenSky Editar')
  assert.equal(await ask('Lista los controles'),'OpenSky ')
  assert.equal(await ask('En esta ventana, conserva mis cambios'),'OpenSky /pc conserva mis cambios')
  pc=false
  for(const goal of ['Pulsa el botón Abrir','señala el botón Abrir','Lista los controles','/pc guarda todo'])
    assert.match(await ask(goal),/desactivado/)
  pc=true
  discord=true
  assert.match(await ask('pulsa el botón B'),/privacidad/)
  textOnly=true
  assert.equal(await ask('Usa la computadora y abre pestañas'),'OpenSky /tabs 2 navegador')
  assert.match(await ask('Mira mi pantalla'),/privacidad/)
  assert.equal(m.state().events.length,0)
})
