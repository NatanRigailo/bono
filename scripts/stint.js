'use strict'
// BONO 2.0. Leitura incremental, sem dependências externas.
const fs=require('node:fs')
const round=(n,p=3)=>Number.isFinite(n)?+n.toFixed(p):null
function median(a){
 const w=[...a].sort((x,y)=>x-y),i=w.length>>1
 return w.length?(w.length%2?w[i]:(w[i-1]+w[i])/2):null
}
function scan(file,identity){
 const fd=fs.openSync(file,'r')
 try{
 const size=fs.fstatSync(fd).size
 function read(p,n){
  if(p<0||n<0||n>32000000||p+n>size)throw Error('IBT incompleto')
  let b=Buffer.alloc(n);if(fs.readSync(fd,b,0,n,p)!==n)throw Error('Leitura incompleta')
  return b
 }
 const header=read(0,144),i=p=>header.readInt32LE(p),hz=i(8),step=i(36),start=i(52)
 if(i(0)!==2||hz<1||hz>1000||step<1||step>100000||start<144||start>size)throw Error('Cabeçalho IBT inválido')
 const meta=read(i(20),i(16)).toString('utf8'),id=identity(meta)
 const field=k=>meta.split('\n').find(x=>x.trim().startsWith(k+':'))?.split(':').slice(1).join(':').trim()
 const L=parseFloat(field('TrackLength'))*1000
 if(!(L>0))throw Error('Comprimento da pista ausente')
 const vars=read(i(28),144*i(24)),channels={}
 for(let p=0;p<vars.length;p+=144){
  const name=vars.toString('ascii',p+16,p+48).split('\0')[0],offset=vars.readInt32LE(p+4),type=vars.readInt32LE(p)
  if(offset<0||offset+[1,1,4,4,4,8][type]>step)continue
  const method=['readUInt8','readUInt8','readInt32LE','readUInt32LE','readFloatLE','readDoubleLE'][type]
  if(method)channels[name]=(b,k)=>b[method](k+offset)
 }
 const needed='Lap LapDistPct SessionTime LapLastLapTime PlayerCarMyIncidentCount OnPitRoad'.split(' ')
 for(const name of needed)if(!channels[name])throw Error('Canal ausente: '+name)
 const ra=id.trackID==='596'&&Math.abs(L-6412)<10
 const ends=ra?[900,1550,2450,2690,3000,3340,4030,4600,5200,5520,L]:Array.from({length:10},(_,i)=>L*(i+1)/10)
 const labels=ra?['T1','T3 + reta','T5','T6','T7','T8','Carousel','Kink','Canada','T13','T14']:ends.map((_,i)=>'S'+(i+1))
 const laps=[];let lap,prev,pending,count=0
 const total=Math.floor((size-start)/step)
 for(let pos=0;pos<total;){
  const len=Math.min(total-pos,Math.floor(2000000/step)),b=read(start+pos*step,len*step)
  for(let k=0;k<b.length;k+=step){
   const r=name=>channels[name]?.(b,k)
   const n=r('Lap'),t=r('SessionTime'),m=r('LapDistPct')*L,inc=r('PlayerCarMyIncidentCount')
   if(!lap||n!==lap.n){
    pending=null
    if(lap&&prev.m>.99*L&&Math.abs(m)<.01*L&&n===lap.n+1&&lap.startOK){
     lap.dt=t-lap.start;lap.inc=inc-lap.initial
     lap.gap ||= t<=prev.t||t-prev.t>2.5/hz||lap.dt<2||lap.cross.length!==ends.length-1
     lap.pit ||= !!r('OnPitRoad')
     laps.push(lap);pending=lap
    }
    lap={n,start:t,startOK:Math.abs(m)<.01*L,initial:inc,litros:round(r('FuelLevel'),2),temp:round(r('TrackTemp'),1),cross:[],pit:false,gap:false,reverse:false,coast:0,events:[]}
   }else{
    lap.gap ||= !(t>prev.t)||t-prev.t>2.5/hz||Math.abs(m-prev.m)>.01*L
    lap.reverse ||= m<prev.m-.1
    let end=ends[lap.cross.length]
    if(lap.cross.length<ends.length-1&&prev.m<end&&m>=end)lap.cross.push(prev.t-lap.start+(end-prev.m)/(m-prev.m)*(t-prev.t))
    if(inc!==prev.inc)lap.events.push(Math.round(m))
   }
   if(pending&&t-lap.start<=2){
    let v=r('LapLastLapTime')
    if(v>0&&Math.abs(v-pending.dt)<.05&&(v!==prev.official||t-lap.start>.8)){pending.time=v;pending=null}
   }
   lap.pit ||= !!r('OnPitRoad')
   if(r('Brake')<.05&&r('Throttle')<.05)lap.coast+=1/hz
   prev={t,m,inc,official:r('LapLastLapTime')};count++
  }
  pos+=len
 }
 const good=laps.filter(x=>x.time&&x.inc===0&&!x.pit&&!x.gap&&!x.reverse&&!x.events.length)
 for(let x of good){let a=[0,...x.cross,x.time];x.parts=ends.map((_,j)=>a[j+1]-a[j])}
 const best=[...good].sort((x,y)=>x.time-y.time)[0]
 const times=good.map(x=>x.time),med=median(times),mad=median(times.map(t=>Math.abs(t-med)))
 const opt=best?labels.map((_,i)=>Math.min(...good.map(x=>x.parts[i]))):[]
 let rolling=null
 for(let i=2;i<good.length;i++){
  let w=good.slice(i-2,i+1)
  if(w[2].n-w[0].n!==2||Math.abs(w[0].start+w[0].dt+w[1].dt-w[2].start)>.05)continue
  let avg=w.reduce((s,x)=>s+x.time,0)/3
  if(!rolling||avg<rolling.media)rolling={inicio:w[0].n,media:avg}
 }
 if(rolling)rolling.media=round(rolling.media)
 const summary={carro:id.carro,pista:id.nome,setup:field('DriverSetupName'),duracao_s:round(count/hz,1),completas:laps.length,selecionadas:good.length,
 melhor:best?{n:best.n,s:round(best.time),litros:best.litros,pista_C:best.temp,semPedais_s:channels.Brake&&channels.Throttle?round(best.coast,2):null}:null,
 mediana_s:round(med),MAD_s:good.length>=3?round(mad):null,melhorMedia3:rolling,ideal_s:good.length>=2?round(opt.reduce((a,b)=>a+b,0)):null,
 oportunidades:good.length>=2?labels.map((trecho,i)=>({trecho,ganho_s:round(best.parts[i]-opt[i]),volta:good.find(x=>x.parts[i]===opt[i]).n})).filter(x=>x.ganho_s>0).sort((a,b)=>b.ganho_s-a.ganho_s).slice(0,2):[],
 ultimas:laps.slice(-6).map(x=>[x.n,round(x.time),x.inc,good.includes(x)?'ok':x.pit?'box':x.gap?'lacuna':x.reverse?'ré':x.inc||x.events.length?'incidente':'sem confirmação'])}
 if(size!==fs.fstatSync(fd).size||(size-start)%step)summary.parcial=true
 return {id,L,summary,best,labels,ends,laps}
 } finally{fs.closeSync(fd)}
}
function run(file,mode,other,identity){
 let a=scan(file,identity),report=a.summary
 if(mode==='compare'){
  if(!other)throw Error('Informe o IBT de referência')
  const b=scan(other,identity)
  if(!a.id.key||a.id.key!==b.id.key||Math.abs(a.L-b.L)>1)throw Error('Piloto, carro ou traçado incompatível')
  if(!a.best||!b.best)throw Error('Falta volta comparável em uma das sessões')
  report.referencia={setup:b.summary.setup,...b.summary.melhor}
  report.delta_s=round(a.best.time-b.best.time)
  report.trechos_s=Object.fromEntries(a.labels.map((k,i)=>[k,round(a.best.parts[i]-b.best.parts[i])]))
  if(b.summary.parcial)report.parcial=true
 }
 if(mode==='detail'){
  if(!other||!other.endsWith('.json'))throw Error('Informe destino .json novo')
  fs.writeFileSync(other,JSON.stringify({resumo:report,trechos:a.labels,fins_m:a.ends,voltas:a.laps},null,2),{flag:'wx'})
 }
 console.log(JSON.stringify(report))
}
module.exports={run,scan}
