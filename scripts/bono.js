const fs=require('fs'),path=require('path'),os=require('os')
const [input='latest',mode='',out,requested]=process.argv.slice(2)
const dir=process.env.BONO_TELEMETRY || path.join(os.homedir(),'Documents','iRacing','telemetry')
const recent=()=>fs.readdirSync(dir).filter(x=>/\.ibt$/i.test(x)).map(x=>path.join(dir,x)).sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs)
if(input==='list'){console.log(recent().slice(0,20).join('\n'));process.exit()}
const file=input==='latest'?recent()[0]:input
if(!file||!file.endsWith('.ibt'))throw Error('Indique um arquivo .ibt')

function identity(m){
 const val=(src,k)=>src?.split('\n').map(x=>x.trim()).find(x=>x.startsWith(k+':'))?.slice(k.length+1).trim().replace(/^"|"$/g,'')
 const idx=val(m,'DriverCarIdx'),driver=m.split('Drivers:').pop().split(/\n\s*- CarIdx: /).slice(1).find(x=>x.split('\n')[0].trim()===idx)
 const carro=val(driver,'CarPath'),id=val(driver,'CarID'),track=val(m,'TrackID'),nome=val(m,'TrackName'),user=val(driver,'UserID')
 return {carro,carID:id,trackID:track,circuito:val(m,'TrackDisplayName'),tracado:val(m,'TrackConfigName'),nome,key:[carro,id,track,nome,user].every(Boolean)&&user!=='-1'?[carro,id,track,nome,user].join('|'):null}
}
function header(f){
 const fd=fs.openSync(f,'r')
 try{let h=Buffer.alloc(24);if(fs.readSync(fd,h,0,24,0)!==24)throw Error()
 let n=h.readInt32LE(16),p=h.readInt32LE(20);if(n<=0||n>16000000||p<0)throw Error()
 let buf=Buffer.alloc(n);if(fs.readSync(fd,buf,0,n,p)!==n)throw Error()
 return identity(buf.toString('utf8'))}finally{fs.closeSync(fd)}
}
function history(file){
 const {key,...context}=header(file)
 if(!key)throw Error('Não foi possível confirmar piloto, carro e traçado.')
 let entries=[],ignored=0,base=path.dirname(file)
 for(let name of fs.readdirSync(base).filter(x=>/\.ibt$/i.test(x))){
  let f=path.join(base,name)
  try{if(header(f).key!==key)continue
   let {best,summary}=require('./stint').scan(f,identity)
   if(best)entries.push({arquivo:name,volta:best.n,tempo:+best.time.toFixed(4),setup:summary.setup,litros:best.litros,pistaC:best.temp})
  }catch{ignored++}
 }
 entries.sort((a,b)=>a.tempo-b.tempo)
 console.log(JSON.stringify({context,melhorLocal:entries[0]??null,anterior:entries.find(x=>x.arquivo!==path.basename(file))??null,sessoesComTempo:entries.length,arquivosComErro:ignored},null,2))
}
if(['brief','compare','detail'].includes(mode))require('./stint').run(file,mode,out,identity)
else if(mode==='history')history(file)
else analyze(file,true)
function analyze(file,report){
const b=fs.readFileSync(file),i=p=>b.readInt32LE(p),v=new Map(),step=i(36),start=i(52)
if(i(0)!==2||step<1||start<144||start>b.length||i(24)>5000)throw Error('IBT incompleto ou incompatível')
for(let j=0;j<i(24);j++){let p=i(28)+144*j;v.set(b.toString('ascii',p+16,p+48).split('\0')[0],[i(p),i(p+4)])}
const meta=b.toString('utf8',i(20),i(20)+i(16)),field=k=>meta.split('\n').find(x=>x.trim().startsWith(k+':'))?.split(':').slice(1).join(':').trim()
const hz=i(8),L=parseFloat(field('TrackLength'))*1000
const names='Lap LapDistPct Speed Brake Throttle Gear SessionTime LapLastLapTime FuelLevel TrackTemp PlayerCarMyIncidentCount OnPitRoad SteeringWheelAngle YawRate VelocityY VelocityX Lat Lon dcBrakeBias dcABS dcTractionControl BrakeABSactive'.split(' ')
const methods=['readUInt8','readUInt8','readInt32LE','readUInt32LE','readFloatLE','readDoubleLE']
const a=[]
for(let p=start;p+step<=b.length;p+=step){let r={};for(let k of names){if(!v.has(k))continue;let [t,o]=v.get(k);r[k]=b[methods[t]](p+o)}
r.m=r.LapDistPct*L;r.kmh=r.Speed*3.6;r.volante=r.SteeringWheelAngle*180/Math.PI;r.beta=Math.atan2(r.VelocityY,r.VelocityX)*180/Math.PI;a.push(r)}
const laps=[]
for(let n of new Set(a.map(r=>r.Lap))){
let w=a.filter(r=>r.Lap===n),f=w[0],last=w.at(-1),next=a.filter(r=>r.Lap===n+1).slice(0,2*hz)
if(w.length<2*hz||Math.abs(f.LapDistPct)>.01||last.LapDistPct<.99||!next.length)continue
let dt=next[0].SessionTime-f.SessionTime,official=next.find(r=>Math.abs(r.LapLastLapTime-dt)<.05)?.LapLastLapTime
let incidents=next[0].PlayerCarMyIncidentCount-f.PlayerCarMyIncidentCount
let pit=w.some(r=>r.OnPitRoad),gap=w.some((r,j)=>j&&(r.SessionTime-w[j-1].SessionTime>2.5/hz||Math.abs(r.LapDistPct-w[j-1].LapDistPct)>.01))
laps.push({n,w,tempo:official??dt,estimado:!official,incidents,pit,gap,litros:f.FuelLevel,pista:f.TrackTemp,tc:f.dcTractionControl,abs:f.dcABS,bb:f.dcBrakeBias,semPedais:w.filter(r=>r.Brake<.05&&r.Throttle<.05).length/hz})}
const pretty=x=>JSON.stringify(x,(k,v)=>k==='w'?undefined:typeof v==='number'?+v.toFixed(4):v,2)
const best=laps.filter(r=>!r.incidents&&!r.pit&&!r.gap&&!r.estimado&&r.incidents===0).sort((a,b)=>a.tempo-b.tempo)[0]
if(!report)return {best,field}
const {key,...contexto}=identity(meta)
console.log(pretty({file,contexto,hz,L,pista:field('TrackName'),setup:field('DriverSetupName'),editado:field('DriverSetupIsModified'),asa:meta.match(/RearWingAngle: (.*)/g),laps,melhor:best?.n??null}))
if(mode==='setup')console.log(meta.split('CarSetup:')[1]?.split('...')[0]||'Sem setup registrado')
if(['csv','panel'].includes(mode)){
const lap=requested?laps.find(x=>x.n===+requested):best
if(!lap||!out)throw Error('Informe destino e volta completa ou selecione uma sessão com tempo confirmado e 0x')
let w=lap.w
if(mode==='csv'){if(!out.endsWith('.csv'))throw Error('Use .csv');let keys=Object.keys(w[0]);fs.writeFileSync(out,[keys.join(','),...w.map(r=>keys.map(k=>r[k]).join(','))].join('\n'),{flag:'wx'})}
else {
if(!out.endsWith('.html')||!path.basename(file).startsWith('ferrari296gt3_')||field('TrackID')!=='596'||Math.abs(L-6412.1)>1||lap.gap||lap.pit||w.some((r,j)=>!Number.isFinite(r.Lat)||Math.abs(r.Lat-43.798)>.02||Math.abs(r.Lon+87.99)>.025||j&&r.m<=w[j-1].m))throw Error('Painel aéreo exige Ferrari, Road America 596 e GPS contínuo sem marcha a ré')
const base=path.join(__dirname,'../assets/road.html')
if(!fs.existsSync(base))throw Error('Painel local ausente. Consulte a seção de dados locais no README.')
let html=fs.readFileSync(base,'utf8'),lo=html.indexOf('const laps=')+11,hi=html.indexOf(',turns=',lo)
let data=JSON.parse(html.slice(lo,hi)),j=1,origin=w[0].SessionTime-w[0].m/w[0].Speed
data[1]=Array.from({length:6413},(_,m)=>{while(j<w.length-1&&w[j].m<m)j++;let a=w[j-1],b=w[j],q=(m-a.m)/(b.m-a.m),val=k=>a[k]+(b[k]-a[k])*q;return [val('kmh'),val('Brake')*100,val('Throttle')*100,q<.5?a.Gear:b.Gear,m===6412?lap.tempo:m===0?0:val('SessionTime')-origin,val('volante'),val('beta'),(val('Lon')+87.98962)*80480,(val('Lat')-43.79789)*111110].map(x=>+x.toFixed(4))})
let ms=Math.round(lap.tempo*1000),time=Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0')
html=(html.slice(0,lo)+JSON.stringify(data)+html.slice(hi)).replaceAll('Volta em análise','Volta '+lap.n+' · '+lap.incidents+'x').replace(/times=\[[^\]]+\]/,'times='+JSON.stringify(data.map(w=>{const m=Math.round(w.at(-1)[4]*1000);return Math.floor(m/60000)+':'+((m%60000)/1000).toFixed(3).padStart(6,'0')}))).replaceAll('sua melhor volta','volta selecionada').replaceAll('Você ↔','Volta selecionada ↔').replace('<title>BOX','<title>BONO').replace('BOX　/','BONO　/')
fs.writeFileSync(out,html,{flag:'wx'})
}}

}
