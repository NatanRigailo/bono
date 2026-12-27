const fs=require('fs'),assert=require('assert'),cp=require('child_process')
const reader=require('path').resolve(__dirname,'../scripts/bono.js')
let f=require('path').join(require('os').tmpdir(),'bono-'+process.pid+'-'+Date.now()+'.ibt'),keys=['Lap','LapDistPct','SessionTime','LapLastLapTime','PlayerCarMyIncidentCount','OnPitRoad','Throttle','Brake'],meta=Buffer.from(' TrackLength: 5.0 km\n TrackID: 1\n TrackName: teste\n'),h=Buffer.alloc(2048)
for(let [p,v] of [[0,2],[8,60],[16,meta.length],[20,1500],[24,keys.length],[28,144],[36,36],[52,h.length]])h.writeInt32LE(v,p)
meta.copy(h,1500)
keys.forEach((k,j)=>{let p=144+144*j;h.writeInt32LE([2,4,5,4,2,1,4,4][j],p);h.writeInt32LE([0,4,8,16,20,24,28,32][j],p+4);h.write(k,p+16)})
let fd=fs.openSync(f,'wx')
try{fs.writeSync(fd,h);let buf=Buffer.alloc(36*7200)
for(let n=1;n<=90;n++){for(let j=0;j<7200;j++){let p=j*36;buf.writeInt32LE(n,p);buf.writeFloatLE(j/7200,p+4);buf.writeDoubleLE((n-1)*120+j/60,p+8);buf.writeFloatLE(n===1?0:120,p+16);buf.writeFloatLE(1,p+28)}fs.writeSync(fd,buf)}
fs.closeSync(fd);fd=null
let start=Date.now(),summary=JSON.parse(cp.execFileSync(process.execPath,['--max-old-space-size=64',reader,f,'brief'],{encoding:'utf8'}))
assert.equal(summary.duracao_s,10800);assert.equal(summary.selecionadas,89);assert.equal(summary.ideal_s,120);assert.equal(summary.melhorMedia3.media,120);console.log('3h OK, 648000 amostras, 89 voltas confirmadas + última sem cruzamento registrado, heap JS limitado a 64 MiB, ms:',Date.now()-start)
}finally{if(fd!==null)fs.closeSync(fd);fs.unlinkSync(f)}
