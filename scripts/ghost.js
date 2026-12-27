'use strict'
const fs=require('node:fs'),path=require('node:path')
function road(html,name='Sua volta'){
 const between=(a,b)=>JSON.parse(html.slice(html.indexOf(a)+a.length,html.indexOf(b,html.indexOf(a)+a.length)))
 return build({title:'Road America · Full Course',laps:between('const laps=',',turns='),turns:between(',turns=',',$='),names:['V01 · 6°',name,'Referência'],photo:html.match(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/)?.[0]})
}
function build(cfg){
 const {laps,turns,names}=cfg,L=laps[0].length-1
 if(laps.length<2||laps.length>3||names.length!==laps.length||L<10||laps.some(w=>w.length!==L+1))throw Error('Dimensões incompatíveis')
 for(const w of laps)if(w[0][4]!==0||w.some((r,j)=>r.length!==9||!r.every(Number.isFinite)||(j&&r[4]<=w[j-1][4])))throw Error('Tempo ou canais inválidos')
 if(turns.some(([,a,b])=>!(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<b&&b<=L)))throw Error('Trecho inválido')
 return fs.readFileSync(path.join(__dirname,'ghost.html'),'utf8').replace('/*TELEMETRY*/',()=>JSON.stringify(cfg).replaceAll('<','\\u003c'))
}
function csv(file,L,time,hz,origin){
 const [head,...lines]=fs.readFileSync(file,'utf8').trim().split(/\r?\n/),keys=head.replace(/^\uFEFF/,'').split(',')
 const rows=lines.map(line=>{const a=line.split(',').map(Number),r=k=>a[keys.indexOf(k)]
 return [r('LapDistPct')*L,r('Speed')*3.6,r('Brake')*100,r('Throttle')*100,r('Gear'),r('SessionTime'),r('SteeringWheelAngle')*180/Math.PI,Math.atan2(r('VelocityY'),r('VelocityX'))*180/Math.PI,r('Lon'),r('Lat')]})
 const f=rows[0],clock=Number.isFinite(f[5])
 if(rows.at(-1)[0]<L*.01)rows.at(-1)[0]+=L
 if(!(time>0&&f[1]>0)||Math.abs(f[0])>5||Math.abs(rows.at(-1)[0]-L)>6||rows.some((r,j)=>j&&r[0]<rows[j-1][0]))throw Error('Exige uma volta completa e contínua')
 const t0=f[5],offset=3.6*f[0]/f[1]
 if(!origin.length)origin.push(f[8],f[9])
 rows.forEach((r,j)=>{r[5]=(clock?r[5]-t0:j/hz)+offset;r[8]=(r[8]-origin[0])*111320*Math.cos(origin[1]*Math.PI/180);r[9]=(r[9]-origin[1])*111110})
 for(let j=rows.length-1;j>0;j--)if(rows[j][0]===rows[j-1][0])rows.splice(j,1)
 if(Math.abs(rows.at(-1)[5]-time)>.12)throw Error('Confira frequência e tempo oficial')
 let j=1
 return Array.from({length:L+1},(_,d)=>{while(j<rows.length-1&&rows[j][0]<d)j++
 const a=rows[j-1],b=rows[j],q=(d-a[0])/(b[0]-a[0])
 return a.slice(1).map((x,k)=>k===3?(q<.5?x:b[4]):k===4&&d===0?0:k===4&&d===L?time:+(x+(b[k+1]-x)*q).toFixed(5))})
}
module.exports={build,road,csv}
if(require.main===module){
 const [config,out]=process.argv.slice(2)
 if(!config||!out?.endsWith('.html'))throw Error('Use node scripts/ghost.js config.json painel.html')
 const c=JSON.parse(fs.readFileSync(config,'utf8').replace(/^\uFEFF/,'')),origin=[]
 const laps=c.files.map(x=>csv(path.resolve(path.dirname(config),x.path),c.length,x.seconds,x.hz,origin))
 const names=c.files.map(x=>x.label)
 fs.writeFileSync(out,build({title:c.title,names,laps,turns:[['Volta',0,c.length],...(c.turns||[])]}),{flag:'wx'})
}
