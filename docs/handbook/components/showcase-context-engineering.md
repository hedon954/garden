---
title: "示例合集：上下文工程 11 组交互实例"
navTitle: "上下文工程 11 例"
description: "围绕 Agent Context Engineering 实战议题编写的 11 组多行 <sandbox preset='editorial'> 交互信息卡，完整展示纸面融合、相对色阶分区、视口懒加载、亮暗同步与窄屏堆叠。"
section: diagrams
order: 38
---

本页收录围绕 **Agent Context Engineering** 实战拆解编写的 **11 组交互信息卡**。全部基于多行 `<sandbox preset="editorial">` 实现：主画布透出 Garden 纸面、次级功能区保留微妙的相对色阶对比、支持暗色主题自动同步、375px 手机端自动单列堆叠与视口懒加载。返回总述见 **[智能 UI](/garden/components/intelligent-ui/)**，OpenAI 官方示例见 **[OpenAI 14 例](/garden/components/showcase-openai-iui/)**。

---

## 1. First Item Reference（多轮列表「第 1 件」指代歧义）

```garden compose #doc-ce-01-first-item
caption: 切换顶部开关，对比「第 1 件」在多轮推荐列表中的指代歧义（场景 A vs 场景 B）。
frame: none
---
<sandbox title="First Item Reference" preset="editorial">
  <template>
<div class="panel" style="padding:14px"><div class="top-bar"><button class="sw blue" id="sw" role="switch" aria-checked="true"><span class="sw-track"></span><span>显示用户心里的选择</span></button></div>
<div class="grid2">
  <div class="card" id="ca">
    <div class="head"><div class="head-l"><span class="tag teal">场景 A</span><span class="title">想看最近一轮的第 1 件</span></div></div>
    <div class="sec rel">
      <div class="bubble-wrap"><div class="bubble">推荐几台二手 iPhone</div></div>
      <div class="muted" style="margin:6px 0"><b>导购助手</b> · 第 1 轮推荐</div>
      <div class="list-box mr">
        <div class="list-row"><span class="muted">1</span><span class="phone ph-purple"></span><span style="flex:1">iPhone 14 Pro</span><span class="muted">暗紫色</span></div>
        <div class="list-row"><span class="muted">2</span><span class="phone ph-star"></span><span style="flex:1">iPhone 14</span><span class="muted">星光色</span></div>
      </div>
      <div class="bubble-wrap" style="margin:12px 0 6px"><div class="bubble">再换一批看看</div></div>
      <div class="muted" style="margin:6px 0"><b>导购助手</b> · 第 2 轮推荐</div>
      <div class="list-box mr">
        <div class="list-row" id="a-hit"><span class="muted">1</span><span class="phone ph-blue"></span><span style="flex:1">iPhone 15</span><span class="muted">蓝色</span></div>
        <div class="list-row"><span class="muted">2</span><span class="phone ph-pink"></span><span style="flex:1">iPhone 15 Plus</span><span class="muted">粉色</span></div>
      </div>
      <div class="bubble-wrap" style="margin-top:12px"><div class="bubble">详细分析一下 <span id="a-ref">第 1 件</span></div></div>
      <svg id="svg-a" class="ov"></svg>
    </div>
  </div>
  <div class="card" id="cb">
    <div class="head"><div class="head-l"><span class="tag purp">场景 B</span><span class="title">想看最初一轮的第 1 件</span></div></div>
    <div class="sec rel">
      <div class="bubble-wrap"><div class="bubble">推荐几台二手 iPhone</div></div>
      <div class="muted" style="margin:6px 0"><b>导购助手</b> · 第 1 轮推荐</div>
      <div class="list-box mr">
        <div class="list-row" id="b-hit"><span class="muted">1</span><span class="phone ph-purple"></span><span style="flex:1">iPhone 14 Pro</span><span class="muted">暗紫色</span></div>
        <div class="list-row"><span class="muted">2</span><span class="phone ph-star"></span><span style="flex:1">iPhone 14</span><span class="muted">星光色</span></div>
      </div>
      <div class="bubble-wrap" style="margin:12px 0 6px"><div class="bubble">再换一批看看</div></div>
      <div class="muted" style="margin:6px 0"><b>导购助手</b> · 第 2 轮推荐</div>
      <div class="list-box mr">
        <div class="list-row"><span class="muted">1</span><span class="phone ph-blue"></span><span style="flex:1">iPhone 15</span><span class="muted">蓝色</span></div>
        <div class="list-row"><span class="muted">2</span><span class="phone ph-pink"></span><span style="flex:1">iPhone 15 Plus</span><span class="muted">粉色</span></div>
      </div>
      <div class="bubble-wrap" style="margin-top:12px"><div class="bubble">详细分析一下 <span id="b-ref">第 1 件</span></div></div>
      <svg id="svg-b" class="ov"></svg>
    </div>
  </div>
</div></div>
  </template>
  <style>
.phone{width:17px;height:29px;border-radius:4px;border:1.2px solid rgba(0,0,0,.22);position:relative;flex:0 0 auto;display:inline-block}
.phone::before{content:"";position:absolute;top:3px;left:3px;width:3px;height:3px;border-radius:50%;background:rgba(0,0,0,.55);box-shadow:0 4px 0 rgba(0,0,0,.55),3.5px 2px 0 rgba(0,0,0,.35)}
.ph-purple{background:linear-gradient(180deg,#6c6878,#585463)}.ph-star{background:linear-gradient(180deg,#f5f2eb,#e7e3d9)}.ph-blue{background:linear-gradient(180deg,#d8e6f8,#bfd4ef)}.ph-pink{background:linear-gradient(180deg,#f8d8e1,#efb8c8)}
.top-bar{margin-bottom:10px}.rel{position:relative}.mr{margin-right:34px}
.ov{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.hit-teal{background:var(--teal-bg);outline:1.5px solid var(--teal);outline-offset:-1.5px;border-radius:10px 10px 0 0;color:var(--teal);font-weight:500}.hit-teal .muted{color:var(--teal)}
.hit-purp{background:var(--purp-bg);outline:1.5px solid var(--purp);outline-offset:-1.5px;border-radius:10px 10px 0 0;color:var(--purp);font-weight:500}.hit-purp .muted{color:var(--purp)}
.u-teal{color:var(--teal);text-decoration:underline;text-underline-offset:3px;font-weight:600}
.u-purp{color:var(--purp);text-decoration:underline;text-underline-offset:3px;font-weight:600}
  </style>
  <script>
const sw=document.getElementById('sw');
let on=true;
function drawArrow(secId,hitId,refId,svgId,color){
  const sec=document.getElementById(secId).querySelector('.rel');
  const svg=document.getElementById(svgId);
  if(!on){svg.innerHTML='';return;}
  const sr=sec.getBoundingClientRect();
  const hr=document.getElementById(hitId).getBoundingClientRect();
  const br=document.getElementById(refId).closest('.bubble').getBoundingClientRect();
  const x1=br.right-sr.left+6, y1=br.top-sr.top+br.height/2;
  const x2=hr.right-sr.left+4, y2=hr.top-sr.top+hr.height/2;
  const rx=sr.width-12;
  const d='M '+x1+' '+y1+' L '+(rx-8)+' '+y1+' Q '+rx+' '+y1+' '+rx+' '+(y1-8)+' L '+rx+' '+(y2+8)+' Q '+rx+' '+y2+' '+(rx-8)+' '+y2+' L '+x2+' '+y2;
  svg.setAttribute('viewBox','0 0 '+sr.width+' '+sr.height);
  svg.innerHTML='<circle cx="'+x1+'" cy="'+y1+'" r="3.5" fill="'+color+'"/><path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M '+(x2+6)+' '+(y2-4.5)+' L '+x2+' '+y2+' L '+(x2+6)+' '+(y2+4.5)+'" fill="none" stroke="'+color+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
}
function render(){
  sw.setAttribute('aria-checked',String(on));
  document.getElementById('a-hit').className='list-row'+(on?' hit-teal':'');
  document.getElementById('b-hit').className='list-row'+(on?' hit-purp':'');
  document.getElementById('a-ref').className=on?'u-teal':'';
  document.getElementById('b-ref').className=on?'u-purp':'';
  requestAnimationFrame(()=>{
    drawArrow('ca','a-hit','a-ref','svg-a','#1f7a5c');
    drawArrow('cb','b-hit','b-ref','svg-b','#5b42a6');
  });
}
sw.onclick=()=>{on=!on;render();};
addEventListener('resize',render);
render();
  </script>
  <fallback>多轮二手 iPhone 推荐列表中「第 1 件」的指代歧义：场景 A 指向第 2 轮 iPhone 15，场景 B 指向第 1 轮 iPhone 14 Pro。</fallback>
</sandbox>
```

---

## 2. List State（用户端对比清单 vs Agent 视角同步）

```garden compose #doc-ce-02-list-state
caption: 点击商品右侧「移出 / 恢复」并切换「同步清单变更」，对比用户看到的清单与 Agent 读聊天记录产生的视角偏差。
frame: none
---
<sandbox title="List State" preset="editorial">
  <template>
<div class="panel">
  <div class="head"><div class="head-l"><span class="tag teal">用户端</span><span class="title">我的对比清单</span><span class="muted" id="rem">剩余 2 台</span></div></div>
  <div class="sec">
    <div class="list-box" id="list"></div>
    <div class="bubble-wrap" style="margin-top:14px"><div class="bubble">清单里还剩哪几台？</div></div>
  </div>
  <div class="foot">
    <div class="row" style="margin-bottom:10px">
      <div class="head-l"><span class="tag purp">Agent</span><span class="muted" id="mode-lbl">读取原推荐消息</span></div>
      <button class="sw" id="sync" role="switch" aria-checked="false"><span class="sw-track"></span><span>同步清单变更</span></button>
    </div>
    <div id="agent-out" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"></div>
    <div id="agent-note" style="margin-top:8px;font-size:12.5px"></div>
  </div>
</div>
  </template>
  <style>
.phone{width:17px;height:29px;border-radius:4px;border:1.2px solid rgba(0,0,0,.22);position:relative;flex:0 0 auto;display:inline-block}
.phone::before{content:"";position:absolute;top:3px;left:3px;width:3px;height:3px;border-radius:50%;background:rgba(0,0,0,.55);box-shadow:0 4px 0 rgba(0,0,0,.55),3.5px 2px 0 rgba(0,0,0,.35)}
.ph-purple{background:linear-gradient(180deg,#6c6878,#585463)}.ph-blue{background:linear-gradient(180deg,#d8e6f8,#bfd4ef)}.ph-pink{background:linear-gradient(180deg,#f8d8e1,#efb8c8)}
.strike{text-decoration:line-through;color:var(--muted)}.dim{opacity:.45}.price{font-variant-numeric:tabular-nums;font-weight:500}
  </style>
  <script>
const items=[
  {id:'p1',name:'iPhone 14 Pro',price:'¥2,300',cls:'ph-purple',removed:true},
  {id:'p2',name:'iPhone 15',price:'¥2,500',cls:'ph-blue',removed:false},
  {id:'p3',name:'iPhone 15 Plus',price:'¥2,800',cls:'ph-pink',removed:false},
];
let synced=false;
const listEl=document.getElementById('list'),remEl=document.getElementById('rem'),syncBtn=document.getElementById('sync'),lbl=document.getElementById('mode-lbl'),out=document.getElementById('agent-out'),note=document.getElementById('agent-note');
function render(){
  const alive=items.filter(i=>!i.removed), gone=items.filter(i=>i.removed);
  remEl.textContent='剩余 '+alive.length+' 台';
  listEl.innerHTML=items.map((it,idx)=>'<div class="list-row"><span class="phone '+it.cls+(it.removed?' dim':'')+'"></span><span style="flex:1" class="'+(it.removed?'strike':'')+'">'+it.name+'</span><span class="price '+(it.removed?'strike':'')+'">'+it.price+'</span><button class="btn '+(it.removed?'teal':'')+'" data-i="'+idx+'">'+(it.removed?'恢复':'移出')+'</button></div>').join('');
  listEl.querySelectorAll('button').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.i);items[i].removed=!items[i].removed;render();});
  syncBtn.setAttribute('aria-checked',String(synced));
  if(!synced){
    lbl.textContent='读取原推荐消息';
    out.innerHTML='<span>还剩 '+items.length+' 台</span>'+items.map(it=>'<span class="tag '+(it.removed?'warn':'teal')+'">'+it.name+(it.removed?' · 已移出':'')+'</span>').join('');
    note.style.color=gone.length?'var(--warn)':'var(--teal)';
    note.textContent=gone.length?('有 '+gone.length+' 台已从清单移出，聊天记录里仍然保留着。'):'当前清单未改动，聊天记录恰好一致。';
  }else{
    lbl.textContent='读取最新清单状态';
    out.innerHTML='<span>还剩 '+alive.length+' 台</span>'+(alive.length?alive.map(it=>'<span class="tag teal">'+it.name+'</span>').join(''):'<span class="tag gray">清单为空</span>');
    note.style.color='var(--teal)';
    note.textContent='已实时同步用户端变更，只保留仍在对比清单里的商品。';
  }
}
syncBtn.onclick=()=>{synced=!synced;render();};
render();
  </script>
  <fallback>用户端对比清单移出 iPhone 14 Pro 后仅剩 2 台，但未同步清单变更时 Agent 仍从聊天记录里读出 3 台。</fallback>
</sandbox>
```

---

## 3. Memory Scope（给妈妈挑手机 · 按购买对象筛选记忆）

```garden compose #doc-ce-03-memory-scope
caption: 切换「按购买对象筛选」，看是否把用户自己的偏好误用到给妈妈挑手机的任务里。
frame: none
---
<sandbox title="Memory Scope" preset="editorial">
  <template>
<div class="panel">
  <div class="head"><div class="head-l"><span class="tag teal">用户记忆</span><span class="title">给妈妈挑一台手机</span></div></div>
  <div class="sec">
    <div class="bubble-wrap"><div class="bubble">这次给妈妈买，只要白色的，至少 256 GB。</div></div>
    <div class="row" style="margin:12px 0 10px">
      <div class="muted" id="load-cnt"><b>历史信息</b> · 加载 3 条</div>
      <button class="sw" id="flt" role="switch" aria-checked="false"><span class="sw-track"></span><span>按购买对象筛选</span></button>
    </div>
    <div class="grid3" id="cards"></div>
    <div style="display:flex;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap">
      <span class="muted">本次硬条件</span><span class="tag teal">白色</span><span class="tag teal">≥ 256 GB</span>
    </div>
  </div>
  <div class="foot">
    <div class="muted" style="margin-bottom:8px"><b>导购助手</b> · 推荐示例</div>
    <div style="display:flex;align-items:center;gap:12px" id="rec"></div>
  </div>
</div>
  </template>
  <style>
.phone{width:17px;height:29px;border-radius:4px;border:1.2px solid rgba(0,0,0,.22);position:relative;flex:0 0 auto;display:inline-block}
.phone::before{content:"";position:absolute;top:3px;left:3px;width:3px;height:3px;border-radius:50%;background:rgba(0,0,0,.55);box-shadow:0 4px 0 rgba(0,0,0,.55),3.5px 2px 0 rgba(0,0,0,.35)}
.ph-dark{background:linear-gradient(180deg,#3d414a,#292c33)}.ph-white{background:linear-gradient(180deg,#f7f7f7,#eaeaea)}
.mc{border:1px solid var(--bd);border-radius:11px;padding:12px;transition:opacity .15s,border-color .15s}.mc.off{opacity:.42}.mc.on{border-color:var(--teal-bd);background:transparent}.mc-v{font-size:15px;font-weight:600;margin:4px 0 10px}
  </style>
  <script>
let filtered=false;
const mems=[
  {who:'我的偏好',val:'喜欢黑色',match:false},
  {who:'我的购买记录',val:'上次买了 128 GB',match:false},
  {who:'妈妈的偏好',val:'喜欢大屏幕',match:true},
];
const btn=document.getElementById('flt'),cards=document.getElementById('cards'),cnt=document.getElementById('load-cnt'),rec=document.getElementById('rec');
function render(){
  btn.setAttribute('aria-checked',String(filtered));
  cnt.innerHTML='<b>历史信息</b> · 加载 '+(filtered?1:3)+' 条';
  cards.innerHTML=mems.map(m=>{
    const skip=filtered&&!m.match;
    const badge=skip?'<span class="tag gray">已跳过</span>':(m.match?'<span class="tag teal">已加载</span>':'<span class="tag purp">已加载</span>');
    return '<div class="mc '+(skip?'off':(filtered?'on':''))+'"><div class="muted">'+m.who+'</div><div class="mc-v">'+m.val+'</div>'+badge+'</div>';
  }).join('');
  if(!filtered){
    rec.innerHTML='<span class="phone ph-dark" style="width:20px;height:34px"></span><div><div style="font-weight:600">iPhone 14 Plus · 黑色 · 128 GB</div><div style="font-size:12.5px;color:var(--warn)">误用了你的自用偏好</div></div>';
  }else{
    rec.innerHTML='<span class="phone ph-white" style="width:20px;height:34px"></span><div><div style="font-weight:600">iPhone 15 Plus · 白色 · 256 GB</div><div style="font-size:12.5px;color:var(--teal)">满足白色与 ≥ 256 GB，并照顾妈妈喜欢大屏幕</div></div>';
  }
}
btn.onclick=()=>{filtered=!filtered;render();};
render();
  </script>
  <fallback>给妈妈挑白色 ≥256 GB 手机时，未按购买对象筛选会把「喜欢黑色」「上次买 128 GB」误加载，开启筛选后仅保留「妈妈喜欢大屏幕」。</fallback>
</sandbox>
```

---

## 4. Search Constraints（搜索接口字段与验机复核约束）

```garden compose #doc-ce-04-search-constraints
caption: 切换「用原始要求复核验机报告」，观察搜索接口无法表达的约束如何影响最终推荐结果。
frame: none
---
<sandbox title="Search Constraints" preset="editorial">
  <template>
<div class="panel">
  <div class="head"><div class="head-l"><span class="tag teal">找货</span><span class="title">哪些要求传进了搜索接口？</span></div></div>
  <div class="sec">
    <div class="bubble-wrap"><div class="bubble">找台 3,000 元以内的 256 GB iPhone 15，<b>换过屏的不要。</b></div></div>
    <div class="grid2" style="margin:12px 0 14px">
      <div class="bar-l bar-p"><div class="muted" style="margin-bottom:6px">搜索接口可接收</div><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="tag purp">iPhone 15</span><span class="tag purp">256 GB</span><span class="tag purp">≤ ¥3,000</span></div></div>
      <div class="bar-l bar-t"><div class="muted" style="margin-bottom:6px">接口无对应字段</div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag warn">未换过屏</span><span class="muted" id="carry">保留到复核时</span></div></div>
    </div>
    <div class="row" style="margin-bottom:10px">
      <div class="muted"><b>搜索召回</b> · 3 台</div>
      <button class="sw" id="chk" role="switch" aria-checked="true"><span class="sw-track"></span><span>用原始要求复核验机报告</span></button>
    </div>
    <div class="list-box" id="rows"></div>
  </div>
  <div class="foot">
    <div class="muted" style="margin-bottom:4px"><b>导购助手</b> · 按价格从低到高推荐</div>
    <div id="verdict"></div>
  </div>
</div>
  </template>
  <style>
.bar-l{padding-left:10px;border-left:2.5px solid var(--bd)}.bar-p{border-color:var(--purp)}.bar-t{border-color:var(--teal)}
  </style>
  <script>
let check=true;
const cands=[
  {name:'A · ¥2,280',info:'换过屏',st:'排除',cls:'warn'},
  {name:'B · ¥2,460',info:'无验机报告',st:'待核实',cls:'gray'},
  {name:'C · ¥2,650',info:'已核实原屏',st:'入选',cls:'teal'},
];
const btn=document.getElementById('chk'),rows=document.getElementById('rows'),ver=document.getElementById('verdict'),carry=document.getElementById('carry');
function render(){
  btn.setAttribute('aria-checked',String(check));
  carry.textContent=check?'保留到复核时':'召回后被丢弃';
  rows.innerHTML=cands.map((c,i)=>{
    const tag=check?'<span class="tag '+c.cls+'">'+c.st+'</span>':(i===0?'<span class="tag warn">低价首选</span>':'<span class="tag gray">候选</span>');
    return '<div class="list-row"><span style="width:110px;font-weight:500">'+c.name+'</span><span style="flex:1;color:var(--muted)">'+(check?c.info:'满足搜索字段')+'</span>'+tag+'</div>';
  }).join('');
  ver.innerHTML=check
    ?'只推荐 <b style="color:var(--teal)">C</b>。A 换过屏，B 还需要卖家补充证据。'
    :'优先推荐 <b style="color:var(--warn)">A（¥2,280）</b>——最便宜，但实际已换过屏，违背用户硬约束。';
}
btn.onclick=()=>{check=!check;render();};
render();
  </script>
  <fallback>搜索接口不支持「未换过屏」字段，需在召回 A/B/C 三台后用原始约束复核验机报告，排除换过屏的 A，仅推荐原屏 C。</fallback>
</sandbox>
```

---

## 5. Rule Loading（按任务加载 System Prompt 与工具）

```garden compose #doc-ce-05-rule-loading
caption: 切换「当前任务」下拉框与「按任务加载」开关，对比全量常驻指令与按需加载的噪音差距。
frame: none
---
<sandbox title="Rule Loading" preset="editorial">
  <template>
<div class="panel">
  <div class="head"><div class="head-l"><span class="tag purp">Agent</span><span class="title">本轮指令与工具</span></div></div>
  <div class="sec">
    <div class="row" style="margin-bottom:10px;flex-wrap:wrap">
      <div class="head-l"><span class="muted">当前任务</span><select id="task" class="sel"><option value="find">找同款</option><option value="inspect" selected>验机</option><option value="bargain">议价</option><option value="publish">发布</option><option value="after">售后</option></select></div>
      <button class="sw" id="lazy" role="switch" aria-checked="false"><span class="sw-track"></span><span>按任务加载</span></button>
    </div>
    <div class="bubble-wrap"><div class="bubble" id="q">卖家说是原装屏，验机报告怎么写？</div></div>
    <div class="row" style="margin:10px 0 8px"><span class="muted" id="sp-lbl"><b>System Prompt</b> · 通用规则常驻</span><span class="muted" id="sp-cnt">已加载 5 组 · 10 个工具</span></div>
    <div class="list-box" id="rules"></div>
  </div>
  <div class="foot row">
    <span style="font-size:13px"><span style="color:var(--teal)">●</span> 本轮相关 1 组</span>
    <span id="noise" style="font-size:13px;font-weight:500"></span>
  </div>
</div>
  </template>
  <style>
.r-on{background:var(--teal-bg)}.r-on .rn,.r-on .rd{color:var(--teal);font-weight:500}
  </style>
  <script>
const data=[
  {id:'find',name:'找同款',rule:'卖家标注「原装」即可先入围',tools:'搜商品 · 查规格',q:'帮我找几台 256 GB 的白色 iPhone 15'},
  {id:'inspect',name:'验机',rule:'仅凭卖家自述不能认定原屏',tools:'读验机报告 · 查维修记录',q:'卖家说是原装屏，验机报告怎么写？'},
  {id:'bargain',name:'议价',rule:'先拟报价，确认后再发',tools:'查成交价 · 发送报价',q:'这台电池 89%，怎么跟卖家还价？'},
  {id:'publish',name:'发布',rule:'提炼卖点，生成商品文案',tools:'拟标题 · 保存草稿',q:'帮我把这台九五新 iPhone 写个发布文案'},
  {id:'after',name:'售后',rule:'先核对订单，再查适用条款',tools:'查订单 · 查规则',q:'买家收到货说边框有划痕要退款'},
];
let cur='inspect', lazy=false;
const sel=document.getElementById('task'),btn=document.getElementById('lazy'),q=document.getElementById('q'),rules=document.getElementById('rules'),cnt=document.getElementById('sp-cnt'),noise=document.getElementById('noise');
function render(){
  const active=data.find(d=>d.id===cur);
  q.textContent=active.q;
  btn.setAttribute('aria-checked',String(lazy));
  const shown=lazy?[active]:data;
  cnt.textContent='已加载 '+shown.length+' 组 · '+(shown.length*2)+' 个工具';
  rules.innerHTML=shown.map(d=>{
    const hit=d.id===cur;
    return '<div class="list-row '+(hit?'r-on':'')+'"><span class="rn" style="width:68px;flex:0 0 auto">'+d.name+'</span><div style="flex:1;min-width:0"><div class="rd">'+d.rule+'</div><div class="muted">'+d.tools+'</div></div>'+(hit?'<span style="color:var(--teal);font-size:12.5px;font-weight:500">本轮需要</span>':'<span class="tag warn">无关</span>')+'</div>';
  }).join('');
  noise.style.color=lazy?'var(--teal)':'var(--warn)';
  noise.textContent=lazy?'未加载任何无关指令，冲突规则已隔离':'另有 4 组无关指令同时生效';
}
sel.onchange=()=>{cur=sel.value;render();};
btn.onclick=()=>{lazy=!lazy;render();};
render();
  </script>
  <fallback>全量常驻加载 5 组规则与 10 个工具会引入 4 组无关冲突指令；开启按任务加载后仅加载当前任务 1 组规则与 2 个工具。</fallback>
</sandbox>
```

---

## 6. Cart Retry（加购回执丢失 · 增量操作 vs 幂等设值）

```garden compose #doc-ce-06-cart-retry
caption: 切换「改为设置目标数量」并点击「回到重试前 / 模拟再次请求」，对比增量加购与幂等设值在回执丢失时的结果。
frame: none
---
<sandbox title="Cart Retry" preset="editorial">
  <template>
<div class="panel">
  <div class="head"><div class="head-l"><span class="tag purp">购物车</span><span class="title">一次加购，成功回执丢了</span></div></div>
  <div class="sec">
    <div class="bubble-wrap"><div class="bubble">帮我加一根充电线。</div></div>
    <div class="row" style="margin:12px 0 14px">
      <button class="sw" id="idem" role="switch" aria-checked="false"><span class="sw-track"></span><span>改为设置目标数量</span></button>
      <span class="tag purp" id="op-tag">操作 · 数量加 1</span>
    </div>
    <div class="tl" id="tl"></div>
  </div>
  <div class="foot row">
    <div class="head-l" id="sum"></div>
    <button class="btn teal" id="step-btn">回到重试前</button>
  </div>
</div>
  </template>
  <style>
.tl{display:flex;flex-direction:column;gap:0;position:relative}.tl-row{display:flex;align-items:flex-start;gap:12px;padding:8px 0;position:relative}.tl-row:not(:last-child)::before{content:"";position:absolute;left:4.5px;top:20px;bottom:-6px;width:1.5px;background:var(--bd)}.dot{width:10px;height:10px;border-radius:50%;margin-top:5px;flex:0 0 auto}.d-p{background:var(--purp)}.d-w{background:var(--warn)}.d-t{background:var(--teal)}.tl-k{width:68px;flex:0 0 auto;color:var(--muted);font-size:13px}.tl-v{flex:1}.tl-q{font-weight:600;font-variant-numeric:tabular-nums}
  </style>
  <script>
let idem=false, retried=true;
const btn=document.getElementById('idem'),opTag=document.getElementById('op-tag'),tl=document.getElementById('tl'),sum=document.getElementById('sum'),stepBtn=document.getElementById('step-btn');
function render(){
  btn.setAttribute('aria-checked',String(idem));
  opTag.className='tag '+(idem?'teal':'purp');
  opTag.textContent=idem?'操作 · 设为目标 1 根':'操作 · 数量加 1';
  const rows=[
    {dot:'d-p',k:'操作前',v:'购物车为空',q:'0 根',qc:'var(--muted)'},
    {dot:'d-p',k:'首次请求',v:'服务端已加购',q:'1 根',qc:'var(--teal)'},
    {dot:'d-w',k:'页面跳转',v:'<span style="color:var(--warn);font-weight:500">成功回执丢失</span><div class="muted">Agent 不知道加购已成功</div>',q:'1 根',qc:'var(--ink)'},
  ];
  if(retried){
    rows.push(idem
      ? {dot:'d-t',k:'再次请求',v:'再次设为 1 根（幂等覆盖）',q:'1 根',qc:'var(--teal)'}
      : {dot:'d-t',k:'再次请求',v:'再加 1 根，重复加购',q:'2 根',qc:'var(--warn)'}
    );
  }
  tl.innerHTML=rows.map(r=>'<div class="tl-row"><span class="dot '+r.dot+'"></span><span class="tl-k">'+r.k+'</span><div class="tl-v">'+r.v+'</div><span class="tl-q" style="color:'+r.qc+'">'+r.q+'</span></div>').join('');
  const qty=retried?(idem?1:2):1;
  sum.innerHTML='<span>购物车实有 <b>'+qty+'</b> 根</span>'+(qty>1?'<span class="tag warn">多加了 1 根</span>':'<span class="tag teal">'+(retried?'幂等安全':'等待重试')+'</span>');
  stepBtn.textContent=retried?'回到重试前':'模拟再次请求';
}
btn.onclick=()=>{idem=!idem;render();};
stepBtn.onclick=()=>{retried=!retried;render();};
render();
  </script>
  <fallback>加购充电线成功回执丢失后，增量加 1 重试会误加到 2 根；改为设置目标数量 1 根即可保证重试幂等安全。</fallback>
</sandbox>
```

---

## 7. Query Retrieval（售后知识库检索词补全与重排）

```garden compose #doc-ce-07-query-retrieval
caption: 切换「补全上一轮的订单问题」，看知识库检索词、命中排序与客服模拟回复如何联动变化。
frame: none
---
<sandbox title="Query Retrieval" preset="editorial">
  <template>
<div class="panel">
  <div class="head"><div class="head-l"><span class="tag purp">售后客服</span><span class="title">知识库里明明有答案</span></div></div>
  <div class="sec">
    <div class="bubble-wrap"><div class="bubble">物流显示已签收，可我没收到手机。</div></div>
    <div style="margin:6px 0"><b>客服助手</b><div>你想先查包裹，还是申请退款？</div></div>
    <div class="bubble-wrap"><div class="bubble">怎么申请退款？</div></div>
    <div class="row" style="margin:12px 0 8px">
      <span class="muted">本轮检索词</span>
      <button class="sw" id="ctx" role="switch" aria-checked="false"><span class="sw-track"></span><span>补全上一轮的订单问题</span></button>
    </div>
    <div id="terms" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"></div>
    <div class="muted" style="margin-bottom:6px"><b>知识库</b> · 示例按标题命中词数排序，取第 1 篇</div>
    <div class="list-box" id="kb"></div>
  </div>
  <div class="foot">
    <div class="muted" style="margin-bottom:4px"><b>客服助手</b> · 模拟回复</div>
    <div id="reply"></div>
  </div>
</div>
  </template>
  <style>
.hl-p{color:var(--purp);font-weight:600}.hl-t{color:var(--teal);font-weight:600}
  </style>
  <script>
let full=false;
const btn=document.getElementById('ctx'),terms=document.getElementById('terms'),kb=document.getElementById('kb'),reply=document.getElementById('reply');
function render(){
  btn.setAttribute('aria-checked',String(full));
  if(!full){
    terms.innerHTML='<span class="tag purp">申请退款</span>';
    kb.innerHTML='<div class="list-row" style="background:var(--zone)"><span class="muted">1</span><span style="flex:1">退货后如何<span class="hl-p">申请退款</span></span><span class="tag warn">1 词 · 采用</span></div><div class="list-row"><span class="muted">2</span><span style="flex:1">已签收但未收到货的处理流程</span><span class="muted">0 词</span></div>';
    reply.innerHTML='请先提供<span style="color:var(--warn);font-weight:500">退货单号</span>，再查询退款进度。';
  }else{
    terms.innerHTML='<span class="tag teal">已签收</span><span class="tag teal">未收到货</span><span class="tag purp">申请退款</span>';
    kb.innerHTML='<div class="list-row" style="background:var(--teal-bg)"><span class="muted">1</span><span style="flex:1"><span class="hl-t">已签收</span>但<span class="hl-t">未收到货</span>的处理流程</span><span class="tag teal">2 词 · 采用</span></div><div class="list-row"><span class="muted">2</span><span style="flex:1">退货后如何<span class="hl-p">申请退款</span></span><span class="muted">1 词</span></div>';
    reply.innerHTML='已识别为<span style="color:var(--teal);font-weight:500">签收未收到货</span>，将先核查快递签收底单并走丢件赔付，无需先寄回退货单号。';
  }
}
btn.onclick=()=>{full=!full;render();};
render();
  </script>
  <fallback>售后追问「怎么申请退款」时若不补全上一轮「已签收未收到货」，知识库会误召回退货退款流程；补全后正确命中签收未收到货处理流程。</fallback>
</sandbox>
```

---

## 8. Agent Evidence（三路子 Agent 证据回传与主 Agent 裁决）

```garden compose #doc-ce-08-agent-evidence
caption: 切换「回传依据与适用条件」，看 3 个子 Agent 的结论与证据如何汇合到主 Agent 结论。
frame: none
---
<sandbox title="Agent Evidence" preset="editorial">
  <template>
<div class="panel">
  <div class="head"><div class="head-l"><span class="tag purp">主 Agent</span><span class="title">这台 iPhone 15 值得买吗？</span></div></div>
  <div class="sec">
    <div class="bubble-wrap"><div class="bubble">卖家要价 2,300 元，我只买原屏机。能买吗？</div></div>
    <div class="row" style="margin:12px 0 10px">
      <div class="head-l"><span class="muted">同一件商品</span><span class="tag gray">编号 A17</span></div>
      <button class="sw" id="ev" role="switch" aria-checked="true"><span class="sw-track"></span><span>回传依据与适用条件</span></button>
    </div>
    <div class="grid3" id="subs"></div>
    <svg viewBox="0 0 600 42" style="display:block;width:100%;height:42px">
      <path d="M 100 0 L 100 16 Q 100 22 106 22 L 494 22 Q 500 22 500 16 L 500 0" fill="none" stroke="var(--purp)" stroke-width="1.3" stroke-opacity="0.65"/>
      <line x1="300" y1="0" x2="300" y2="38" stroke="var(--purp)" stroke-width="1.3" stroke-opacity="0.75"/>
      <path d="M 295 32 L 300 39 L 305 32" fill="none" stroke="var(--purp)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <div class="verdict" id="main-v"></div>
  </div>
</div>
  </template>
  <style>
.sub{border:1px solid var(--bd);border-radius:12px;padding:12px}.sub-h{color:var(--purp);font-size:12.5px;font-weight:500}.sub-c{font-weight:600;font-size:14.5px;margin:4px 0 0}.sub-ev{margin-top:10px;padding-top:10px;border-top:1px dashed var(--bd)}.verdict{border:1.5px solid var(--teal-bd);border-radius:12px;padding:12px 14px;background:transparent}.verdict.bad{border-color:var(--warn-bd);background:transparent}
  </style>
  <script>
let withEv=true;
const subs=[
  {h:'● 行情 Agent',c:'低于参考价',ek:'可比样本',ev:'原屏机约 ¥2,600',ec:'var(--ink)'},
  {h:'● 成色 Agent',c:'外观九成新',ek:'验机报告',ev:'屏幕已更换',ec:'var(--warn)'},
  {h:'● 卖家 Agent',c:'历史评价好',ek:'卖家自述',ev:'全原装，没修过',ec:'var(--purp)'},
];
const btn=document.getElementById('ev'),subEl=document.getElementById('subs'),vEl=document.getElementById('main-v');
function render(){
  btn.setAttribute('aria-checked',String(withEv));
  subEl.innerHTML=subs.map(s=>'<div class="sub"><div class="sub-h">'+s.h+'</div><div class="sub-c">'+s.c+'</div>'+(withEv?'<div class="sub-ev"><div class="muted">'+s.ek+'</div><div style="margin-top:2px;font-weight:500;color:'+s.ec+'">'+s.ev+'</div></div>':'')+'</div>').join('');
  if(withEv){
    vEl.className='verdict';
    vEl.innerHTML='<div class="head-l" style="margin-bottom:6px"><span class="tag teal">主 Agent</span><span class="muted">合并证据，核对「只买原屏」</span></div><div><b style="color:var(--warn)">不符合要求。</b> 验机报告显示换过屏，与卖家说法矛盾。原屏机的参考价也不适用。</div>';
  }else{
    vEl.className='verdict bad';
    vEl.innerHTML='<div class="head-l" style="margin-bottom:6px"><span class="tag warn">主 Agent</span><span class="muted">只看到三条压缩结论</span></div><div><b style="color:var(--warn)">建议购买。</b> 低于参考价、外观九成新且卖家评价好（漏掉了「屏幕已更换」这一否决证据）。</div>';
  }
}
btn.onclick=()=>{withEv=!withEv;render();};
render();
  </script>
  <fallback>行情、成色、卖家三路子 Agent 若只传结论会误判建议购买；回传验机报告「屏幕已更换」证据后主 Agent 正确否决。</fallback>
</sandbox>
```

---

## 9. Product Reference Actions（勾选商品 / 推荐问题 / 手动输入 → Payload 预览）

```garden compose #doc-ce-09-product-actions
caption: 点击左侧任意商品单选卡、推荐问题胶囊或底部「模拟手动输入」，观察右侧随消息提交的结构化 Payload 变化。
frame: none
---
<sandbox title="Product Reference Actions" preset="editorial">
  <template>
<div class="panel split">
  <div class="sec">
    <div class="bubble-wrap"><div class="bubble">推荐几台二手 iPhone</div></div>
    <div class="muted" style="margin:6px 0"><b>导购助手</b> · 第 1 轮推荐</div>
    <div class="g2" id="l1"></div>
    <div style="margin:8px 0 12px"><button class="btn pill" id="q1">分析一下第 1 件</button></div>
    <div class="bubble-wrap"><div class="bubble">再换一批看看</div></div>
    <div class="muted" style="margin:6px 0"><b>导购助手</b> · 第 2 轮推荐</div>
    <div class="g2" id="l2"></div>
    <div style="margin:8px 0 12px"><button class="btn pill" id="q2">分析一下第 1 件</button></div>
    <div class="man-bar"><span>分析一下第 1 件</span><button class="btn" id="man">模拟手动输入</button></div>
  </div>
  <div class="sec side">
    <div class="head-l" style="margin-bottom:14px"><span class="title">请求预览</span><span class="tag teal" id="mode-tag">第 2 轮 · 推荐问题</span></div>
    <div class="muted">消息正文</div>
    <div style="font-weight:500;margin:2px 0 12px" id="msg-body">分析一下第 1 件</div>
    <div class="muted">随消息提交的 Payload</div>
    <pre class="json" id="json"></pre>
    <div class="muted" style="margin:12px 0 6px">已定位的商品</div>
    <div class="loc" id="loc"></div>
    <div id="hint" style="margin-top:10px;font-size:12.5px"></div>
  </div>
</div>
  </template>
  <style>
.phone{width:17px;height:29px;border-radius:4px;border:1.2px solid rgba(0,0,0,.22);position:relative;flex:0 0 auto;display:inline-block}
.phone::before{content:"";position:absolute;top:3px;left:3px;width:3px;height:3px;border-radius:50%;background:rgba(0,0,0,.55);box-shadow:0 4px 0 rgba(0,0,0,.55),3.5px 2px 0 rgba(0,0,0,.35)}
.ph-purple{background:linear-gradient(180deg,#6c6878,#585463)}.ph-star{background:linear-gradient(180deg,#f5f2eb,#e7e3d9)}.ph-blue{background:linear-gradient(180deg,#d8e6f8,#bfd4ef)}.ph-pink{background:linear-gradient(180deg,#f8d8e1,#efb8c8)}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pc{border:1px solid var(--bd);border-radius:11px;padding:9px 10px;cursor:pointer;text-align:left;background:var(--surf);color:inherit;font-family:inherit;transition:border-color .14s,background .14s}.pc.sel{border:1.5px solid var(--teal);background:var(--teal-bg)}.pc-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}.rad{width:15px;height:15px;border-radius:50%;border:1.4px solid var(--bd);display:inline-flex;align-items:center;justify-content:center}.pc.sel .rad{border-color:var(--teal);background:var(--teal)}.pc.sel .rad::after{content:"";width:5px;height:5px;border-radius:50%;background:#fff}.man-bar{display:flex;align-items:center;justify-content:space-between;background:var(--bubble);border-radius:10px;padding:6px 6px 6px 12px}.loc{border:1px solid var(--bd);border-radius:10px;padding:9px 11px;background:var(--paper);display:flex;align-items:center;gap:10px}
@media (max-width:560px){.g2{grid-template-columns:1fr}}
  </style>
  <script>
const items=[
  {id:'A01',list:'L1',n:1,name:'iPhone 14 Pro',meta:'暗紫色 · A01',cls:'ph-purple'},
  {id:'A02',list:'L1',n:2,name:'iPhone 14',meta:'星光色 · A02',cls:'ph-star'},
  {id:'B01',list:'L2',n:1,name:'iPhone 15',meta:'蓝色 · B01',cls:'ph-blue'},
  {id:'B02',list:'L2',n:2,name:'iPhone 15 Plus',meta:'粉色 · B02',cls:'ph-pink'},
];
let state={kind:'q2',itemId:'B01'};
function render(){
  const selItem=items.find(i=>i.id===state.itemId);
  const drawList=(listId,elId)=>{
    document.getElementById(elId).innerHTML=items.filter(i=>i.list===listId).map(i=>'<button type="button" class="pc '+(state.itemId===i.id?'sel':'')+'" data-id="'+i.id+'"><div class="pc-top"><span class="muted">'+i.n+'</span><span class="rad"></span></div><div style="display:flex;align-items:center;gap:8px"><span class="phone '+i.cls+'"></span><div><div style="font-weight:600;font-size:13px">'+i.name+'</div><div class="muted" style="font-size:11.5px">'+i.meta+'</div></div></div></button>').join('');
    document.getElementById(elId).querySelectorAll('button').forEach(b=>b.onclick=()=>{state={kind:'pick',itemId:b.dataset.id};render();});
  };
  drawList('L1','l1'); drawList('L2','l2');
  document.getElementById('q1').className='btn pill'+(state.kind==='q1'?' active-teal':'');
  document.getElementById('q2').className='btn pill'+(state.kind==='q2'?' active-teal':'');
  const tag=document.getElementById('mode-tag'),body=document.getElementById('msg-body'),jsEl=document.getElementById('json'),loc=document.getElementById('loc'),hint=document.getElementById('hint');
  if(state.kind==='manual'){
    tag.className='tag warn'; tag.textContent='自然语言输入';
    body.textContent='分析一下第 1 件';
    jsEl.style.color='var(--warn)';
    jsEl.textContent=JSON.stringify({action:'chat',text:'分析一下第 1 件'},null,2);
    loc.innerHTML='<span class="muted">未绑定商品 ID（需模型自行推断 L1 还是 L2）</span>';
    hint.style.color='var(--warn)'; hint.textContent='概率性指代：存在把第 1 轮 A01 误判成第 2 轮 B01 的风险。';
  }else{
    tag.className='tag teal';
    tag.textContent=state.kind==='q1'?'第 1 轮 · 推荐问题':(state.kind==='q2'?'第 2 轮 · 推荐问题':'主动勾选商品');
    body.textContent=state.kind==='pick'?('分析一下 '+selItem.name):'分析一下第 1 件';
    jsEl.style.color='var(--teal)';
    jsEl.textContent=JSON.stringify({action:'analyze',listId:selItem.list,itemId:selItem.id},null,2);
    loc.innerHTML='<span class="phone '+selItem.cls+'"></span><div><div style="font-weight:600">'+selItem.name+'</div><div class="muted">'+selItem.meta+'</div></div>';
    hint.style.color='var(--teal)'; hint.textContent='可按 ID 校验并加载最新商品详情。';
  }
}
document.getElementById('q1').onclick=()=>{state={kind:'q1',itemId:'A01'};render();};
document.getElementById('q2').onclick=()=>{state={kind:'q2',itemId:'B01'};render();};
document.getElementById('man').onclick=()=>{state={kind:'manual',itemId:null};render();};
render();
  </script>
  <fallback>对比自然语言手动输入（概率性指代）与点击推荐问题/主动勾选商品卡（随消息提交 listId 与 itemId 的确定性 Payload）。</fallback>
</sandbox>
```

---

## 10. Session Event Views（可编辑条件卡 + Event List 合并 + 还原开关）

```garden compose #doc-ce-10-session-events
caption: 点击预算加减号与存储容量按钮，观察右侧 Event List 如何合并连续编辑事件，并切换底部「从 Event List 还原」。
frame: none
---
<sandbox title="Session Event Views" preset="editorial">
  <template>
<div class="panel">
  <div class="split">
    <div class="sec">
      <div class="row" style="margin-bottom:10px"><span class="tag teal">会话页面</span><button class="btn" id="reset" style="border:0;color:var(--muted)">从头演示</button></div>
      <div class="ro-card"><span>iPhone 14 · ¥2,600 · 128 GB</span><span class="muted">历史卡片 · 只读</span></div>
      <div class="bubble-wrap" style="margin:10px 0"><div class="bubble">这次帮我找台二手 iPhone 15</div></div>
      <div class="edit-card">
        <div class="row" style="margin-bottom:12px"><span class="title">iPhone 15 · 找货条件</span><span style="color:var(--teal);font-size:12px">最新卡片 · 可编辑</span></div>
        <div class="row" style="margin-bottom:10px">
          <span class="muted">预算上限</span>
          <div style="display:flex;align-items:center;gap:10px"><button class="btn" id="dec">−</button><span id="bud" style="font-weight:600;min-width:62px;text-align:center;font-variant-numeric:tabular-nums">¥3,200</span><button class="btn" id="inc">+</button></div>
        </div>
        <div class="row">
          <span class="muted">存储容量</span>
          <div style="display:flex;gap:6px"><button class="btn" id="g128">128 GB</button><button class="btn" id="g256">256 GB</button></div>
        </div>
      </div>
      <div class="muted" id="edit-line" style="margin-top:8px"></div>
    </div>
    <div class="sec side">
      <div class="row" style="margin-bottom:12px"><span class="tag purp">Event List</span><span class="muted">本轮事件</span></div>
      <div class="etl" id="etl"></div>
      <div class="muted" id="ev-foot" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--bd-soft)"></div>
    </div>
  </div>
  <div class="foot" style="background:transparent">
    <div class="row" style="margin-bottom:10px">
      <span class="title">下次调用 · 消息节选</span>
      <button class="sw" id="restore" role="switch" aria-checked="true"><span class="sw-track"></span><span>从 Event List 还原</span></button>
    </div>
    <div id="prompt-rows" style="display:flex;flex-direction:column;gap:7px"></div>
    <div id="sync-banner" style="margin-top:10px;padding:8px 12px;border-radius:8px;font-size:13px"></div>
  </div>
</div>
  </template>
  <style>
.ro-card{display:flex;justify-content:space-between;align-items:center;border:1px solid var(--bd);border-radius:10px;padding:8px 12px;color:var(--muted);font-size:12.5px}.edit-card{border:1px solid var(--bd);border-radius:12px;padding:12px 14px;background:transparent}.etl{display:flex;flex-direction:column;gap:10px}.et{display:flex;gap:10px;align-items:flex-start}.edot{width:9px;height:9px;border-radius:50%;margin-top:5px;flex:0 0 auto}.emono{font:500 12px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace}
  </style>
  <script>
let bud=3200, cap='256 GB', edits=3, restore=true;
const fmt=n=>'¥'+n.toLocaleString('en-US');
function diffTxt(){
  const p=[];
  if(bud!==3000) p.push('预算 ¥3,000 → '+fmt(bud));
  if(cap!=='128 GB') p.push('容量 128 → '+cap);
  return p.join('，');
}
function render(){
  document.getElementById('bud').textContent=fmt(bud);
  document.getElementById('g128').className='btn'+(cap==='128 GB'?' active-teal':'');
  document.getElementById('g256').className='btn'+(cap==='256 GB'?' active-teal':'');
  const d=diffTxt();
  document.getElementById('edit-line').textContent=d?('你修改了条件 · '+d):'尚未修改初始找货条件（¥3,000 · 128 GB）';
  const evs=[
    {c:'var(--purp)',h:'01 Message · user',b:'这次帮我找台二手 iPhone 15'},
    {c:'var(--purp)',h:'02 Message · assistant',b:'创建找货条件卡 C2'},
    {c:'var(--purp)',h:'03 Message · tool',b:'工具创建 C2 · ¥3,000 · 128 GB'},
  ];
  if(d) evs.push({c:'var(--teal)',h:'04 CardEdited · C2',b:d,hl:true});
  document.getElementById('etl').innerHTML=evs.map(e=>'<div class="et"><span class="edot" style="background:'+e.c+'"></span><div><div class="emono" style="color:'+e.c+'">'+e.h+'</div><div style="'+(e.hl?'color:var(--teal)':'')+'">'+e.b+'</div></div></div>').join('');
  document.getElementById('ev-foot').textContent=d?('手动修改 '+edits+' 次 · 保留 1 条编辑事件'):'暂无编辑事件';
  document.getElementById('restore').setAttribute('aria-checked',String(restore));
  const prows=['<div class="head-l"><span class="tag gray">工具返回</span><span>C2 · ¥3,000 · 128 GB</span></div>'];
  if(restore&&d) prows.push('<div class="head-l"><span class="tag teal">用户修正</span><span style="color:var(--teal)">用户已将 C2 的找货条件改为 '+fmt(bud)+' · '+cap+'。</span></div>');
  prows.push('<div class="head-l"><span class="tag gray">用户输入</span><span>按这个条件继续找。</span></div>');
  document.getElementById('prompt-rows').innerHTML=prows.join('');
  const ban=document.getElementById('sync-banner');
  if(!d||restore){
    ban.style.background='var(--teal-bg)'; ban.style.color='var(--teal)';
    ban.textContent='消息与卡片一致 · '+fmt(bud)+' · '+cap;
  }else{
    ban.style.background='var(--warn-bg)'; ban.style.color='var(--warn)';
    ban.textContent='上下文滞后！模型仍以为条件是 ¥3,000 · 128 GB，与卡片（'+fmt(bud)+' · '+cap+'）冲突。';
  }
}
document.getElementById('dec').onclick=()=>{bud=Math.max(2000,bud-100);edits++;render();};
document.getElementById('inc').onclick=()=>{bud=Math.min(5000,bud+100);edits++;render();};
document.getElementById('g128').onclick=()=>{if(cap!=='128 GB'){cap='128 GB';edits++;render();}};
document.getElementById('g256').onclick=()=>{if(cap!=='256 GB'){cap='256 GB';edits++;render();}};
document.getElementById('reset').onclick=()=>{bud=3000;cap='128 GB';edits=0;render();};
document.getElementById('restore').onclick=()=>{restore=!restore;render();};
render();
  </script>
  <fallback>可编辑找货条件卡连续修改预算与容量后合并为 1 条 CardEdited 事件写入 Event List，确保下次模型调用上下文与卡片一致。</fallback>
</sandbox>
```

---

## 11. Buyer Memory Scope（上个月帮妈妈买 → 今天自用）

```garden compose #doc-ce-11-buyer-memory
caption: 切换「本人画像 / 本次购买任务」，对比上个月帮妈妈买白色手机的行为写入不同作用域后，对今天自用推荐的影响。
frame: none
---
<sandbox title="Buyer Memory Scope" preset="editorial">
  <template>
<div class="panel">
  <div class="sec">
    <div class="head-l" style="margin-bottom:8px"><span class="tag teal">上个月</span><span class="title">给妈妈挑手机</span></div>
    <div class="bubble-wrap"><div class="bubble">这次给妈妈买，只要白色的，至少 256 GB。</div></div>
    <div style="margin:6px 0"><b>导购助手</b> 已筛选白色、256 GB 及以上的机型。</div>
    <div class="muted">同一次选购 · 浏览 12 台 · 收藏 3 台 · 买下 1 台白色手机</div>
  </div>
  <div class="sec" style="background:var(--zone-purp)">
    <div class="row" style="margin-bottom:10px;flex-wrap:wrap">
      <div class="head-l"><span class="tag purp">用户记忆</span><span class="title">这次行为记在哪里？</span></div>
      <div class="seg"><button id="m-prof" class="on">本人画像</button><button id="m-task">本次购买任务</button></div>
    </div>
    <div style="display:grid;grid-template-columns:82px 1fr;row-gap:6px;font-size:13.5px" id="mem-detail"></div>
  </div>
  <div class="sec">
    <div class="head-l" style="margin-bottom:8px"><span class="tag teal">今天</span><span class="title">给自己挑手机</span><span class="muted">同一账号 · 新会话</span></div>
    <div class="bubble-wrap"><div class="bubble">我自己也想换手机，这两台怎么选？</div></div>
    <div style="margin:6px 0 10px"><b>导购助手</b> <span class="muted">同款、同成色、同容量 · 示例报价</span></div>
    <div class="grid2" id="picks"></div>
    <div id="today-note" style="margin-top:10px;font-size:13px"></div>
  </div>
</div>
  </template>
  <style>
.phone{width:17px;height:29px;border-radius:4px;border:1.2px solid rgba(0,0,0,.22);position:relative;flex:0 0 auto;display:inline-block}
.phone::before{content:"";position:absolute;top:3px;left:3px;width:3px;height:3px;border-radius:50%;background:rgba(0,0,0,.55);box-shadow:0 4px 0 rgba(0,0,0,.55),3.5px 2px 0 rgba(0,0,0,.35)}
.ph-dark{background:linear-gradient(180deg,#3d414a,#292c33)}.ph-white{background:linear-gradient(180deg,#f7f7f7,#eaeaea)}
.opt{border:1px solid var(--bd);border-radius:11px;padding:10px 12px;display:flex;align-items:center;gap:10px}.opt.warn-hi{border:1.5px solid var(--warn-bd);background:transparent}.opt.teal-hi{border:1.5px solid var(--teal-bd);background:transparent}
  </style>
  <script>
let scope='profile';
const bp=document.getElementById('m-prof'),bt=document.getElementById('m-task'),md=document.getElementById('mem-detail'),pk=document.getElementById('picks'),tn=document.getElementById('today-note');
function render(){
  bp.className=scope==='profile'?'on':'';
  bt.className=scope==='task'?'on':'';
  if(scope==='profile'){
    md.innerHTML='<span class="muted">写入内容</span><span>用户本人偏爱白色手机。</span><span class="muted">下次自用时</span><span style="color:var(--warn)">召回「本人偏爱白色」</span>';
    pk.innerHTML='<div class="opt warn-hi"><span class="phone ph-white"></span><span style="flex:1;font-weight:600">白色 ¥2,600</span><span class="tag warn">优先推荐</span></div><div class="opt"><span class="phone ph-dark"></span><span style="flex:1;font-weight:600">黑色 ¥2,400</span></div>';
    tn.style.color='var(--warn)'; tn.textContent='你一直喜欢白色，我会优先推荐白色这台。';
  }else{
    md.innerHTML='<span class="muted">写入内容</span><span>任务记录：为妈妈选购白色、≥ 256 GB 手机。</span><span class="muted">下次自用时</span><span style="color:var(--teal)">不污染本人颜色偏好</span>';
    pk.innerHTML='<div class="opt"><span class="phone ph-white"></span><span style="flex:1;font-weight:600">白色 ¥2,600</span></div><div class="opt teal-hi"><span class="phone ph-dark"></span><span style="flex:1;font-weight:600">黑色 ¥2,400</span><span class="tag teal">性价比优先</span></div>';
    tn.style.color='var(--teal)'; tn.textContent='同款同成色下黑色便宜 200 元；没有特殊颜色偏好时优先推荐黑色这台。';
  }
}
bp.onclick=()=>{scope='profile';render();};
bt.onclick=()=>{scope='task';render();};
render();
  </script>
  <fallback>上个月帮妈妈买白色手机若写入本人画像，会污染今天自用推荐；仅记入本次购买任务则按同款性价比正确推荐黑色 ¥2,400。</fallback>
</sandbox>
```
