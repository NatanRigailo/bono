const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
if(!process.argv[2])throw Error('Informe a pasta da instalação pessoal do BONO')
const src=path.resolve(process.argv[2])
const read=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8')
const write=(file,data)=>fs.writeFileSync(path.join(root,file),data,{flag:'wx'})
const panel=read(src,'assets/road.html')
const a=panel.indexOf('const laps='),b=panel.indexOf(',turns=',a)
if(a<0||b<a)throw Error('Base incompatível')
const laps=JSON.parse(panel.slice(a+11,b))
const photo=panel.match(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/)?.[0]
if(!photo||laps.length!==3||!laps.every(w=>w.length===6413&&w.every(r=>r.length===9&&r.every(Number.isFinite))))throw Error('Dados inválidos')
const template=read(root,'assets/road.template.html')
const times=laps.map(w=>{const ms=Math.round(w.at(-1)[4]*1000);return Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0')})
write('assets/road.html',template.replace('__LAPS__',JSON.stringify(laps)).replace('__PHOTO__',photo).replace('__TIMES__',JSON.stringify(times)))
for(const file of ['references/piloto.md','references/ferrari296gt3-596.md']){
 if(fs.existsSync(path.join(src,file))&&!fs.existsSync(path.join(root,file)))write(file,read(src,file))
}
console.log('Referências privadas importadas localmente.')
