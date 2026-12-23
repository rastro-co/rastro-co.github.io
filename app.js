const tipos={credito:'Prestó a la campaña',aporte:'Persona que prestó',propia:'Marca del presidente',promocion:'Promovida por el gobierno',apoyo:'Apoyo público',contrato:'Cobró de la campaña'};
const norm=s=>s.toLowerCase().trim().normalize('NFD').replace(/\p{M}/gu,'');
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const el=(tag,props={},...hijos)=>{const e=Object.assign(document.createElement(tag),props);e.append(...hijos);return e;};

function fichas(registros){
  return registros.flatMap(r=>[
    ...(r.contenedor?[]:[{nombre:r.nombre,duenos:r.duenos,vinculos:r.vinculos}]),
    ...r.marcas.map(m=>({nombre:m,duenos:r.contenedor?r.duenos:[r.nombre,...r.duenos],
      vinculos:r.vinculos.map(v=>v.tipo==='propia'?v:{...v,directo:false})})),
  ]);
}
function puesto(f,q){
  const n=norm(f.nombre);
  if(!q||n===q)return 0;
  if(n.startsWith(q))return 1;
  if((' '+n).includes(' '+q))return 2;
  return f.duenos.some(d=>(' '+norm(d)).includes(' '+q))?3:4;
}
function logo(f){
  const img=el('img',{className:'logo',alt:'',loading:'lazy',src:'logos/'+slug(f.nombre)+'.png'});
  img.onerror=()=>img.replaceWith(el('span',{className:'logo'},f.nombre[0]));
  return img;
}
function tarjeta(f){
  const etiquetas=[...new Set(f.vinculos.map(v=>tipos[v.tipo]+(v.directo?'':' (por grupo)')))].join(' · ');
  const texto=el('span',{},el('strong',{},f.nombre),
    el('small',{},(f.duenos.length?'De: '+f.duenos.at(-1)+' — ':'')+etiquetas));
  const d=el('details',{},el('summary',{},logo(f),texto));
  if(f.duenos.length)d.append(el('div',{className:'cadena'},[f.nombre,...f.duenos].join(' → ')));
  for(const v of f.vinculos){
    d.append(el('p',{},el('strong',{},tipos[v.tipo]),
      el('small',{},v.directo?'Vínculo directo':'Vínculo indirecto (mismo grupo empresarial)'),v.detalle),
      el('ul',{},...v.fuentes.map(x=>el('li',{},el('a',{href:x.u,target:'_blank',rel:'noopener'},x.t)))));
  }
  return d;
}
fetch('datos.json').then(r=>r.json()).then(datos=>{
  const q=document.getElementById('q'),t=document.getElementById('t'),lista=document.getElementById('lista');
  const todas=fichas(datos.registros);
  document.getElementById('corte').textContent=datos.corte;
  for(const [k,v] of Object.entries(tipos))t.append(el('option',{value:k},v));
  const pintar=()=>{
    const c=norm(q.value);
    const r=todas.map(f=>[puesto(f,c),f]).filter(([p,f])=>p<4&&(!t.value||f.vinculos.some(v=>v.tipo===t.value)))
      .sort((a,b)=>a[0]-b[0]).map(([,f])=>tarjeta(f));
    lista.replaceChildren(...(r.length?r:[el('p',{},'Sin registros. No significa que no exista un vínculo: solo que no está documentado aquí.')]));
  };
  q.oninput=t.onchange=pintar;
  pintar();
}).catch(()=>{document.getElementById('lista').textContent='No se pudieron cargar los datos.';});
