(() => {
  const nav = document.getElementById('nav');
  const menu = document.querySelector('.menu');
  const header = document.querySelector('header');
  function openMenu(open) {
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.onclick=()=>openMenu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{
    if (!header.contains(e.target)||e.target.closest('a')) openMenu(false);
  });
  document.addEventListener('focusin',e=>{if(!header.contains(e.target)) openMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('open')) {openMenu(false);menu.focus()}
  });
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link=>document.querySelector(link.hash));
  let queued=false;
  function highlight() {
    queued=false;
    const current=sections.findLastIndex(s=>s.getBoundingClientRect().top<=header.offsetHeight+100);
    const end=window.scrollY+innerHeight>=document.documentElement.scrollHeight-4;
    links.forEach((link,i)=>{
      if(i===current && !end) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',()=>{
    if(!queued) {queued=true;requestAnimationFrame(highlight)}
  },{passive:true});
  highlight();

  const filters = document.querySelector('.filters');
  const projects = [...document.querySelectorAll('article')];
  const dialog = document.querySelector('dialog');
  const demo = dialog.querySelector('.demo');
  const bars=document.querySelector('.bars div');
  for (const height of [15,25,36,29,42,46,30,39,48,47,60,52,96,56,51,64,75,68,75,86]) {
    const bar=document.createElement('i');
    bar.style.height=height+'%';
    bars.append(bar);
  }
  filters.hidden=false;
  filters.addEventListener('click',e=>{
    const filter=e.target.dataset.filter;
    if(!filter) return;
    filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===e.target)));
    projects.forEach(p=>{p.hidden=filter!=='all'&&p.dataset.type!==filter});
  });
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) dialog.close();
  };
  projects.forEach(p=>{
    const h=p.querySelector('h3');
    const name=h.textContent;
    const button=document.createElement('button');
    button.innerHTML=name+' <svg aria-hidden="true"><use href="#arrow"/></svg>';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-label',name+' — open demo');
    h.replaceChildren(button);
    button.onclick=()=>{
      dialog.querySelector('h3').textContent=name;
      demo.replaceChildren();
      previews[p.id]();
      dialog.showModal();
    };
  });

  // These are self-contained examples. No input is stored on a server.
  const previews = {
    sales() {
      const quarters=[[89300,684],[98500,764],[105450,853],[124850,961]];
      demo.innerHTML=`<p>Change the quarter or set a revenue target to compare performance.</p>
        <label>Quarter<select><option>Q1</option><option>Q2</option><option>Q3</option><option selected>Q4</option></select></label>
        <label>Target in USD<input value="120000" type="number" min="1" step="1" max="1000000000"></label>
        <progress aria-label="Revenue target attainment" max="100"></progress><output></output>`;
      const select=demo.querySelector('select'), target=demo.querySelector('input');
      const progress=demo.querySelector('progress'), result=demo.querySelector('output');
      const update=()=>{
        const i=select.selectedIndex;
        const [revenue,orders]=quarters[i];
        const goal=target.valueAsNumber;
        const valid=target.validity.valid && goal>0;
        progress.hidden=!valid;
        if (!valid) {result.textContent='Enter a whole dollar amount between 1 and 1,000,000,000.';return}
        const percent=revenue/goal*100;
        progress.value=Math.min(percent,100);
        const growth=i ? ((revenue/quarters[i-1][0]-1)*100).toFixed(1)+'% growth from Q'+i : 'First quarter of the series';
        result.textContent='$'+revenue.toLocaleString('en-US')+' in sales across '+orders+' orders\n'+growth+'\n'+percent.toFixed(1)+'% of target';
      };
      target.oninput=select.onchange=update;
      update();
    },
    resume() {
      demo.innerHTML=`<p>Try the keyword matching step. This demo compares exact skill names in your browser. It uses no AI service.</p>
        <label>Required skills, separated by commas<input maxlength="300" value="Python, SQL, Analytics, Power BI"></label>
        <label>Résumé excerpt<textarea maxlength="5000">Built an analytics dashboard using Python and SQL.</textarea></label>
        <output></output>`;
      const skills=demo.querySelector('input'), excerpt=demo.querySelector('textarea');
      const update=()=>{
        const words=[...new Set(skills.value.toLowerCase().split(',').map(x=>x.trim()).filter(Boolean))];
        const text=excerpt.value.toLowerCase();
        const result=demo.querySelector('output');
        if (!words.length) {result.textContent='Add at least one skill to compare.';return}
        const missing=words.filter(skill=>{
          let offset=text.indexOf(skill);
          while(offset>=0) {
            const edges=(text[offset-1]||'')+(text[offset+skill.length]||'');
            if (!/[a-z0-9_]/.test(edges)) return false;
            offset=text.indexOf(skill,offset+1);
          }
          return true;
        });
        const count=words.length-missing.length;
        result.textContent=Math.round(100*count/words.length)+'% match · '+count+' of '+words.length+' skills found\n'+
          (missing.length?'Missing terms — '+missing.join(', '):'All listed skills appear in the excerpt.');
      };
      skills.oninput=excerpt.oninput=update;
      update();
    },
    planner() {
      const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
      const plan=days.map(day=>[{title:'Review '+day+' notes',done:false}]);
      plan[0].push({title:'Finish the data lab',done:true});
      demo.innerHTML=`<p>Plan a study week. Your changes last until you close this demo.</p>
        <label>Day<select>${days.map(d=>'<option>'+d+'</option>').join('')}</select></label>
        <form><input aria-label="Task name" placeholder="New study task" required maxlength="80"><button>Add</button></form>
        <div class="list"></div><output></output>`;
      const day=demo.querySelector('select'), list=demo.querySelector('.list'), field=demo.querySelector('form input');
      const tasks=()=>plan[day.selectedIndex];
      const total=()=>{demo.querySelector('output').textContent=tasks().filter(t=>t.done).length+' of '+tasks().length+' tasks complete'};
      function render(){
        list.replaceChildren();
        tasks().forEach((task,index)=>{
          const row=document.createElement('div');
          row.className='task';
          row.innerHTML='<label><input type="checkbox"></label><button>Remove</button>';
          const box=row.querySelector('input');
          row.querySelector('label').append(task.title);
          box.checked=task.done;
          box.onchange=()=>{task.done=box.checked;total()};
          row.querySelector('button').onclick=()=>{tasks().splice(index,1);render();field.focus()};
          list.append(row);
        });
        total();
      }
      day.onchange=render;
      demo.querySelector('form').onsubmit=e=>{
        e.preventDefault();
        const title=field.value.trim();
        if(title) {tasks().push({title,done:false});field.value='';render()}
        field.focus();
      };
      render();
    },
    explorer() {
      demo.innerHTML=`<p>Change the sample values to see how an outlier moves the mean. Values beyond 1.5 times the interquartile range from either quartile are flagged.</p>
        <label>Numbers separated by commas<textarea maxlength="500">14, 17, 16, 15, 19, 17, 18, 52, 14, 18</textarea></label>
        <output></output>`;
      const field=demo.querySelector('textarea');
      function median(a){
        const m=Math.floor(a.length/2);
        return a.length%2?a[m]:(a[m-1]+a[m])/2;
      }
      function update(){
        const result=demo.querySelector('output');
        const values=field.value.split(',').map(v=>v.trim()?Number(v):NaN).sort((a,b)=>a-b);
        if (values.length<4||values.some(n=>!Number.isFinite(n)||Math.abs(n)>1e12)){
          result.textContent='Enter at least four numbers between −1 trillion and 1 trillion.';return;
        }
        const n=Math.floor(values.length/2);
        const q1=median(values.slice(0,n)),q3=median(values.slice(-n)),margin=1.5*(q3-q1);
        const flagged=values.filter(x=>x<q1-margin||x>q3+margin);
        const mean=values.reduce((a,b)=>a+b,0)/values.length;
        result.textContent='Mean '+mean.toFixed(2)+' · Median '+median(values).toFixed(2)+'\nOutliers — '+(flagged.join(', ')||'None');
      }
      field.oninput=update;
      update();
    }
  };
})();
