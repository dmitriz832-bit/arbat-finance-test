/* Interactive time series. Input and tooltip amounts are integer kopecks.
   Only positions and abbreviated axis ticks are converted to floating point. */
(() => {
  'use strict';
  const views = new WeakMap();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const currency = new Intl.NumberFormat('ru-RU', {notation:'compact',maximumFractionDigits:1});
  const short = n => currency.format(n / 100).replace(/\s/g, ' ').replace('тыс.', 'тыс');
  let sequence = 0;
  function scale(values) {
    let lo = 0, hi = 0;
    for (const value of values) {
      lo = Math.min(lo, value);
      hi = Math.max(hi, value);
    }
    const raw = Math.max(1, (hi - lo) / 3.6);
    const unit = 10 ** Math.floor(Math.log10(raw));
    const step = Math.ceil([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * unit >= raw) * unit);
    const ticks = [];
    for (let t = Math.floor(lo / step); t <= (Math.ceil(hi / step) || (lo < 0 ? 0 : 1)); t++) ticks.push(t * step);
    return ticks;
  }
  // Shape-preserving Hermite segments. Missing balances have no path, even between two known dates.
  function curve(run, smooth) {
    const slope = i => (run[i+1].y - run[i].y) / (run[i+1].x - run[i].x);
    const tangent = i => {
      if (!i) return slope(0);
      if (i === run.length-1) return slope(i-1);
      const left = slope(i-1), right = slope(i);
      return left * right > 0 ? 2 * left * right / (left + right) : 0;
    };
    return run.map(({x,y}, i) => {
      if (!i) return 'M'+x+' '+y;
      if (!smooth) return 'L'+x+' '+y;
      const p = run[i-1], dx = (x-p.x)/3;
      return 'C'+[p.x+dx,p.y+dx*tangent(i-1),x-dx,y-dx*tangent(i),x,y].join(' ');
    }).join('');
  }
  function axis(values, top, bottom) {
    const ticks = scale(values);
    const y = value => bottom - (Number(value)-ticks[0])/(ticks.at(-1)-ticks[0])*(bottom-top);
    return {ticks, y};
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = {axis};
    return;
  }
  // A redraw can change the height of the observed element and its ancestors.
  // Coalesce width changes and write only after observer delivery has finished.
  const pending = new WeakSet();
  const resize = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      if (!contentRect.width || pending.has(target)) continue;
      pending.add(target);
      requestAnimationFrame(() => {
        pending.delete(target);
        const current = views.get(target);
        if (!current || !target.isConnected) return;
        const width = Math.round(target.getBoundingClientRect().width);
        if (width > 0 && current.width !== width) paint(target, current);
      });
    }
  });
  function clear(host) {
    resize.unobserve(host);
    views.delete(host);
    host.classList.remove('os-trend');
    host.replaceChildren();
  }
  function draw(host, spec) {
    const previous = views.get(host);
    const same = previous?.key === spec.key && previous.series.length===spec.series.length &&
      previous.series.every((item,i)=>item.name===spec.series[i].name);
    const active = same && previous.pinned ? spec.points.findIndex(p => p.key === previous.points[previous.index]?.key) : -1;
    const view = {...spec, uid:++sequence, hidden:same ? previous.hidden : new Set(), pinned:active>=0,
      index:active>=0 ? active : spec.points.length-1};
    views.set(host, view);
    host.classList.add('os-trend');
    resize.observe(host);
    paint(host, view);
  }
  function paint(host, v) {
    const {series, points, hidden, format, uid} = v;
    const n = points.length, width = v.width = Math.round(host.getBoundingClientRect().width) || 540;
    const shown = series.map((s,i) => i).filter(i => !hidden.has(i));
    const lead = shown.find(i => series[i].primary) ?? shown[0];
    const values = points.flatMap(p => shown.map(i => p.values[i]).filter(x => x != null).map(Number));
    const height = v.compact && width>560 ? 128 : width<420 ? 181 : 194;
    const top = 14, bottom = height-29;
    const {ticks,y} = axis(values,top,bottom);
    const label = t => Math.abs(t) < 1000 ? (t/100).toLocaleString('ru-RU') : short(t);
    const left = Math.max(28, ...ticks.map(t => 7*label(t).length+6)), right=5;
    const span = Math.max(width-left-right, n*(v.months?24:31));
    const svgWidth = left+span+right, step=span/n, x = i => left+(i+.5)*step;
    const textWidth = v.months && step < 36 ? 30 : (v.labelWidth || 58);
    const every = Math.max(1, Math.ceil(textWidth/step));
    const legend = series.map((s,i) => '<button type="button" class="os-series" data-series="'+i+'" data-hue="'+s.hue+'" aria-pressed="'+(!hidden.has(i))+'" aria-label="'+esc(s.name)+'"><i></i>'+esc(s.name)+'</button>').join('');
    const grid = ticks.map(t => '<line x1="'+left+'" x2="'+(svgWidth-right)+'" y1="'+y(t)+'" y2="'+y(t)+'" class="'+(t?'grid':'axis')+'"/><text x="'+(left-7)+'" y="'+(y(t)+4)+'" text-anchor="end">'+esc(label(t))+'</text>').join('');
    let lines = '', fill = '';
    for (const i of [...shown].sort((a,b) => Number(a===lead)-Number(b===lead))) {
      const s=series[i], runs=[];
      let run=[];
      for(let j=0;j<n;j++){
        if(points[j].values[i]==null){run=[];continue}
        if(!run.length)runs.push(run);
        run.push({x:x(j),y:y(points[j].values[i])});
      }
      for(const r of runs){
        const d=curve(r,v.smooth!==false);
        if(i===lead && r.length>1)fill+='<path d="'+d+'L'+r.at(-1).x+' '+y(0)+'L'+r[0].x+' '+y(0)+'Z" fill="url(#water'+uid+')" />';
        lines+='<path class="os-trace'+(i===lead?' main':'')+(s.dashed?' dash':'')+'" data-hue="'+s.hue+'" d="'+d+'"/>';
      }
    }
    const hits = points.map((p,j) => {
      const info=[p.title,...shown.map(i=>series[i].name+': '+(p.values[i]==null?'Не определён':format(p.values[i])))];
      if(p.note&&(!v.months||shown.includes(2)))info.push(p.note);
      const dots=shown.map(i=>p.values[i]==null?'':'<circle class="os-dot '+(series[i].id==='net'?'net-dot':'')+'" data-hue="'+series[i].hue+'" cx="'+x(j)+'" cy="'+y(p.values[i])+'" r="'+(i===lead?3.9:3)+'"/>').join('');
      const attributes = v.months ? ' data-chart-month="'+j+'" data-chart-income="'+p.income+'" data-chart-outcome="'+p.outcome+'" data-chart-net="'+p.net+'"' : '';
      const labelX=Math.max(left+textWidth/2,Math.min(x(j),svgWidth-right-textWidth/2));
      return '<g class="ft-chart-point" tabindex="'+(j===v.index?0:-1)+'" role="button" data-index="'+j+'" data-swatches="'+shown.map(i=>series[i].hue).join(' ')+'"'+attributes+' aria-label="'+esc(info.join('. '))+'" data-chart-tooltip="'+esc(info.join('\n'))+'">'+
        '<rect class="ft-chart-hit" x="'+(left+j*step)+'" width="'+step+'" height="'+height+'" y="0" rx="8"/>'+
        '<line class="os-hair" x1="'+x(j)+'" x2="'+x(j)+'" y1="4" y2="'+bottom+'"/>'+dots+
        '<text class="os-time" x="'+labelX+'" y="'+(height-6)+'" text-anchor="middle">'+esc(v.months&&step<36?p.label.slice(0,3):p.label)+'</text></g>';
    }).join('');
    const previousScroll=host.querySelector('.os-timeline')?.scrollLeft;
    const graphic='<div class="os-timeline"><svg class="ft-cash-chart" width="'+svgWidth+'" height="'+height+'" viewBox="0 0 '+svgWidth+' '+height+'" role="group" aria-label="'+esc(v.name)+'">'+
      '<defs><linearGradient id="water'+uid+'" data-hue="'+series[lead].hue+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--trace)" stop-opacity=".19"/><stop offset="1" stop-color="var(--trace)" stop-opacity=".015"/></linearGradient></defs>'+
      grid+fill+lines+hits+'</svg></div>';
    const wasOpen=host.querySelector('.ft-chart-data')?.open;
    host.innerHTML='<div class="os-keys">'+legend+'</div>'+graphic+
      '<div class="os-trend-foot"><button type="button" class="os-inspect"></button></div>'+(v.table||'');
    if(wasOpen&&host.querySelector('.ft-chart-data'))host.querySelector('.ft-chart-data').open=true;
    const track=host.querySelector('.os-timeline');
    track.scrollLeft=previousScroll??(v.latest ? track.scrollWidth : 0);
    const nodes=[...track.querySelectorAll('[data-index]')],action=host.querySelector('.os-inspect');
    // Never skip the active tick, even on a narrow phone or a dense daily series.
    const ticksX=nodes.map(node=>node.querySelector('.os-time'));
    function tickAt(i, index){
      if(!ticksX[i]) return;
      const label=ticksX[i],distance=Math.abs(+label.getAttribute('x')-ticksX[index].getAttribute('x'));
      const regular=i===n-1||(!(i%every)&&n-i>every);
      label.style.visibility=i===index||regular&&distance>=textWidth-1?'visible':'hidden';
    }
    ticksX.forEach((_,i)=>tickAt(i,v.index));
    function select(index, pin=false){
      if(pin) v.pinned=true;
      nodes[v.index]?.classList.remove('picked');
      nodes[v.index]?.setAttribute('tabindex','-1');
      if(index!==v.index){
        for(let i=-every;i<=every;i++){
          tickAt(v.index+i,index);
          tickAt(index+i,index);
        }
      }
      v.index=index;
      const point=points[index];
      nodes[index].classList.add('picked');
      nodes[index].setAttribute('tabindex','0');
      const caption=v.action(point)+' →';
      if(action.textContent!==caption)action.textContent=caption;
      action.disabled=!!point.disabled;
      v.describeAction?.(action,point);
    }
    select(v.index);
    action.onclick=()=>v.open?.(points[v.index],action,v.index);
    // Horizontal scrubbing is reserved for charts which already fit. Longer
    // series retain native scrolling and the page always scrolls vertically.
    let drag=null, ignoreClick=false;
    if(svgWidth<=width+1){
      track.style.touchAction='pan-y pinch-zoom';
      track.onpointerdown=e=>{
        track.classList.toggle('os-touch',e.pointerType==='touch');
        ignoreClick=false;
        if(!e.isPrimary||e.pointerType!=='touch')return;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      };
      track.onpointermove=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        if(!ignoreClick){
          if(Math.abs(e.clientY-drag.y)>Math.abs(e.clientX-drag.x)){drag=null;return}
          if(Math.abs(e.clientX-drag.x)<6)return;
          ignoreClick=true;
        }
        const index=Math.max(0,Math.min(n-1,Math.floor((e.clientX-track.getBoundingClientRect().left-left)/step)));
        if(index!==v.index)nodes[index].focus({preventScroll:true});
      };
      track.onpointerup=track.onpointercancel=()=>{drag=null};
    }
    track.onclick=e=>{
      if(ignoreClick)return;
      const node=e.target.closest('[data-index]');
      if(node)select(+node.dataset.index,true);
    };
    track.addEventListener('focusin', e=>{
      if(e.target.hasAttribute('data-index'))select(+e.target.dataset.index,true);
    });
    track.onpointerover=e=>{
      if(e.pointerType!=='mouse')return;
      const node=e.target.closest('[data-index]');
      if(!node||+node.dataset.index===v.index)return;
      if(track.contains(document.activeElement))node.focus({preventScroll:true});
      else select(+node.dataset.index);
    };
    track.onkeydown=e=>{
      track.classList.remove('os-touch');
      if(!e.target.hasAttribute('data-index'))return;
      if(e.key==='Enter'||e.key===' '){e.preventDefault();action.click();return}
      const to={ArrowLeft:v.index-1,ArrowRight:v.index+1,Home:0,End:n-1}[e.key];
      if(to==null)return;
      e.preventDefault();
      select(Math.max(0,Math.min(n-1,to)),true);
      nodes[v.index].focus();
    };
    host.querySelector('.os-keys').onclick=e=>{
      const button=e.target.closest('[data-series]');if(!button)return;
      const i=+button.dataset.series;
      if(hidden.has(i))hidden.delete(i);
      else if(shown.length>1)hidden.add(i);
      else hidden.clear();
      paint(host,v);host.querySelector('[data-series="'+i+'"]').focus({preventScroll:true});
    };
  }
  window.ArbatTrends=Object.freeze({draw,clear});
})();
