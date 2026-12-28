const el = s => document.querySelector(s);
const shop = el('#shop'), metric = el('#metric');
const fmt = (v,d=0) => v.toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d});
const sum = (rows,k) => rows.reduce((v,r)=>v+r[k],0);
const names = {
  core:['Ядро','До 30 дней с покупки, от пяти заказов и от 7 000 ₽ выручки.'],
  new:['Новые','Одна покупка за всю историю, не более 30 дней назад.'],
  active:['Активные','Покупали в последние 60 дней и не попали в ядро или новые.'],
  risk:['Под риском','Более 60 дней без покупок, от трёх заказов и от 4 000 ₽ выручки.'],
  sleep:['Спящие','Более 60 дней без покупок, менее трёх заказов или менее 4 000 ₽ выручки.']
};
for(const v of new Set(data.segments.map(r=>r.home))) shop.add(new Option(v,v));
let selected='risk';
const match=r=>!shop.value || r.home===shop.value;
const rate=rows=>fmt(100*sum(rows,'returned')/sum(rows,'n'),1)+'%';
function segments(){
  const rows=data.segments.filter(match);
  const n=sum(rows,'n');
  el('#cards').innerHTML=[
    ['Клиенты на дату среза',fmt(n)],
    ['Вернулись за 90 дней',rate(rows)],
    ['Валовая прибыль за 90 дней на клиента',fmt(sum(rows,'next_profit')/n)+' ₽']
  ].map(([label,v])=>'<article>'+label+'<strong>'+v+'</strong></article>').join('');
  el('#list').innerHTML=Object.entries(names).map(([k,[label]])=>{
    const group=rows.filter(r=>r.segment===k);
    const pct=100*sum(group,'returned')/sum(group,'n');
    return '<button data-key="'+k+'" aria-pressed="'+(k===selected)+'">'+label+
      '<i><em style="width:'+pct+'%"></em></i><b>'+rate(group)+'</b></button>';
  }).join('');
  const g=rows.filter(r=>r.segment===selected), size=sum(g,'n');
  el('#detail').innerHTML='<b>'+names[selected][0]+'</b><p>'+names[selected][1]+'</p>'+
    'Вернулись <b>'+fmt(sum(g,'returned'))+' из '+fmt(size)+'</b><strong>'+
    fmt(sum(g,'next_profit')/size)+' ₽</strong>валовой прибыли за 90 дней на клиента';
}
el('#list').onclick=e=>{
  const button=e.target.closest('button');
  if(button){selected=button.dataset.key;segments()}
};
function cohorts(){
  const rows=data.cohorts.filter(match), ret=metric.value==='ret';
  el('#explain').textContent=ret?'Доля клиентов с покупкой в конкретном месяце. Пропуски в предыдущих месяцах допустимы.':
    'Валовая прибыль с первой покупки по выбранный месяц включительно, делённая на исходный размер когорты. Это наблюдаемая часть LTV.';
  const ages=Array.from({length:24},(_,i)=>i);
  el('thead').innerHTML='<tr><th>Когорта</th><th>Чел.</th>'+ages.map(m=>'<th>M'+m+'</th>').join('')+'</tr>';
  el('tbody').innerHTML=[-1,...ages].map(c=>{
    const group=rows.filter(r=>c===-1 || r.cohort===c);
    const label=c===-1?'Итого':(2024+Math.floor(c/12))+'-'+String(c%12+1).padStart(2,'0');
    return '<tr><td>'+label+'</td><td>'+fmt(sum(group.filter(r=>!r.age),'n'))+'</td>'+
      ages.map(m=>{
        const cells=group.filter(r=>r.age===m);
        if(!cells.length)return '<td>—</td>';
        const n=sum(cells,'n'), v=ret?100*sum(cells,'active')/n:sum(cells,'cumulative')/n;
        const level=Math.min(1,v/(ret?65:3500));
        return '<td title="Клиентов: '+n+'" style="background:rgba(78,61,180,'+
          (.05+.95*level)+');color:'+(level>.62?'white':'#211942')+'">'+fmt(v,ret?1:0)+'</td>';
      }).join('')+'</tr>';
  }).join('');
}
shop.onchange=()=>{segments();cohorts()};
metric.onchange=cohorts;
shop.onchange();
