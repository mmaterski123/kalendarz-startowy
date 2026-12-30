const {readFileSync}=require('node:fs');const assert=require('node:assert/strict');const vm=require('node:vm');
const listeners=[];const document={addEventListener:(type,fn)=>{if(type==='click')listeners.push(fn)}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const context={document,esc,fmt:()=> '9 sty 2027',S:{tab:3},render:()=>{}};
vm.createContext(context);
vm.runInContext(readFileSync('beta/medals.js','utf8'),context);
const two=context.medalFigure({artwork:'noworoczne-rozbieganie-2027-front.svg'},'Noworoczne rozbieganie');
assert.match(two,/type="button"/);assert.match(two,/aria-pressed="false"/);assert.match(two,/noworoczne-rozbieganie-2027-back\.svg/);
assert.match(two,/medal-front/);assert.match(two,/medal-back/);assert.match(two,/data-medal-side>Awers/);
const one=context.medalFigure({artwork:'wartko-trail-2026-v2.svg'},'Wartko Trail');assert.match(one,/<img src="wartko-trail-2026-v2.svg"/);assert.doesNotMatch(one,/button|medal-flip/);
const dangerous=context.medalFigure({artwork:'foo.jpg" onerror="x'},'<b>name</b>');assert.doesNotMatch(dangerous,/<b>|onerror="/);
const award=context.awardCard({race:{id:'test',distance:'12 km',distance_km:12,name:'Noworoczne rozbieganie'},event:{name:'Noworoczne rozbieganie',location:'Konin'},available_at:'2027-01-09T12:00:00+01:00',signed:true,ready:true,result:{elapsed_seconds:3298},artwork:'noworoczne-rozbieganie-2027-front.svg'});
assert.match(award,/class="award won"/);assert.match(award,/data-medal-flip/);assert.match(award,/data-result="test"/);
function makeCard(){const caption={textContent:'Awers'}; let pressed='false';const figure={querySelector:s=>{assert.equal(s,'[data-medal-side]');return caption}};
const button={getAttribute:n=>{assert.equal(n,'aria-pressed');return pressed},setAttribute:(n,v)=>{assert.equal(n,'aria-pressed');pressed=v},closest:s=>{assert.equal(s,'figure');return figure}};
return {button,caption,get pressed(){return pressed},click(){let stopped=false;listeners[0]({target:{closest:s=>{assert.equal(s,'[data-medal-flip]');return button}},stopImmediatePropagation(){stopped=true}});assert.ok(stopped)}}}
const a=makeCard(),b=makeCard();a.click();assert.equal(a.pressed,'true');assert.equal(a.caption.textContent,'Rewers');assert.equal(b.pressed,'false');a.click();assert.equal(a.pressed,'false');assert.equal(a.caption.textContent,'Awers');
const css=readFileSync('beta/calendar.css','utf8');assert.match(css,/backface-visibility:hidden/);assert.match(css,/aria-pressed="true"\] .medal-flip-inner\{transform:rotateY\(180deg\)\}/);assert.match(css,/prefers-reduced-motion:reduce/);
console.log('PASS: award integration, existing medal, escaping, toggle and independent cards, CSS declarations');
