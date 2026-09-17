(() => {
"use strict";

/* ============================================================
 * 积木 MG · 手绘风原型 mg.js
 * Spring 循环依赖 完整案例（78s, 7 镜头）
 * 渲染：Canvas2D 手绘主场景 + WebGL 尘埃层 + CSS 质感覆盖
 * ============================================================ */

const W = 1920, H = 1080;
const canvas = document.getElementById('scene');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

/* ---------------- 调色板（遵循效果基线 §2.1） ---------------- */
const C = {
  paper:   '#F7F3E9',
  paper2:  '#F2EBDD',
  ink:     '#2A2620',     // 炭黑主线条
  brown:   '#4A4038',     // 深棕辅描边
  amber:   '#E8963C',     // 唯一强调色
  amberFill:'#F8E3BE',
  red:     '#C0392B',     // 语义：警示/失败
  green:   '#4E7A54',     // 语义：完成/成功
  blue:    '#5B7B9A',     // 语义：数据对象
  gray:    '#9C9178',     // 辅灰
  fill:    '#EFE7D6'      // 低对比暖灰填充
};

/* ---------------- 数学工具 ---------------- */
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp  = (a,b,t)=>a+(b-a)*t;
const easeInOut = t => t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
const easeOut    = t => 1-Math.pow(1-t,3);
const easeOutBack= (t,s=1.7)=> { const u=t-1; return 1+ (s+1)*u*u*u + s*u*u; };
const easeOutQuart = t => 1-Math.pow(1-t,4);
const ramp = (t,a,b)=> clamp((t-a)/(b-a),0,1);   // 区间映射 0..1

/* 确定性伪噪声（用于手绘抖动，元素内稳定） */
function wob(seed,u){
  return (Math.sin(seed*13.7 + u*12.0)*0.5
        + Math.sin(seed*5.31 + u*7.33)*0.3
        + Math.sin(seed*23.1 + u*31.7)*0.2);
}
function rnd(seed){ const x=Math.sin(seed*127.1)*43758.5453; return x-Math.floor(x); }

/* ---------------- 手绘渲染原语 ---------------- */

/* 沿点列累加长度 */
function cumul(pts){
  const cs=[0], n=pts.length;
  for(let i=1;i<n;i++){ const dx=pts[i][0]-pts[i-1][0], dy=pts[i][1]-pts[i-1][1]; cs.push(cs[i-1]+Math.hypot(dx,dy)); }
  return cs;
}
/* 进度 p(0..1) 截取起点到 p 的点列（近似弧长均匀） */
function slicePath(pts,totalLen,p){
  const target = totalLen*p, out=[pts[0]];
  let acc=0;
  for(let i=1;i<pts.length;i++){
    const seg = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]);
    if(acc+seg >= target){
      const f = seg>0 ? (target-acc)/seg : 0;
      out.push([lerp(pts[i-1][0],pts[i][0],f), lerp(pts[i-1][1],pts[i][1],f)]);
      break;
    }
    acc+=seg; out.push([pts[i][0],pts[i][1]]);
  }
  return out;
}
/* 手绘线段：带抖动 + 可逐笔生长 */
function handLine(ctx, pts, opts={}){
  const { progress=1, seed=1, amp=2.4, width=3, color=C.ink, life=true, taper=true } = opts;
  const cs = cumul(pts), total = cs[cs.length-1]||1;
  const sub = slicePath(pts,total,progress);
  if(sub.length<2) return;
  ctx.save();
  ctx.strokeStyle=color; ctx.lineWidth=width;
  ctx.lineCap='round'; ctx.lineJoin='round';
  let alpha = life? (Math.min(1,progress*6)+ (taper?0:0)) : 1;
  ctx.globalAlpha = life? clamp(progress*5,0,1) : 1;
  ctx.beginPath();
  for(let i=0;i<sub.length;i++){
    const u = cs[Math.min(i,sub.length-1)]/total;
    const o = wob(seed, u*6.28)*amp;
    // 垂直扰动
    const j = Math.max(0,Math.min(sub.length-2,i));
    const x0=sub[j][0], y0=sub[j][1], x1=sub[j+1][0], y1=sub[j+1][1];
    const dx=x1-x0, dy=y1-y0, L=Math.hypot(dx,dy)||1;
    const nx=-dy/L, ny=dx/L;
    const x = sub[i][0]+nx*o, y=sub[i][1]+ny*o;
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.stroke();
  // 二次轻描营造铅笔感
  if(progress>=1){
    ctx.globalAlpha*=0.35;
    ctx.lineWidth = width*0.6;
    ctx.strokeStyle = '#6b6253';
    ctx.beginPath();
    for(let i=0;i<sub.length;i++){
      const u = cs[Math.min(i,sub.length-1)]/total;
      const o = wob(seed+77,u*6.28)*amp*1.15;
      const j=Math.max(0,Math.min(sub.length-2,i));
      const dx=sub[j+1][0]-sub[j][0], dy=sub[j+1][1]-sub[j][1], L=Math.hypot(dx,dy)||1;
      const x=sub[i][0]+(-dy/L)*o, y=sub[i][1]+(dx/L)*o;
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/* 手绘矩形框：四边逐笔 */
function handRect(ctx, x,y,w,h, opts={}){
  const { progress=1, seed=1, width=3, color=C.ink, radius=0 } = opts;
  if(radius>0){
    const pts=[];
    const r=radius;
    pts.push([x+r,y]);pts.push([x+w-r,y]);pts.push([x+w,y+r]);pts.push([x+w,y+h-r]);
    pts.push([x+w-r,y+h]);pts.push([x+r,y+h]);pts.push([x,y+h-r]);pts.push([x,y+r]);
    const closed=[...pts,[x+r,y]];
    return handLine(ctx,closed,{progress,seed,width,color});
  }
  const top   = [[x,y],[x+w,y]];
  const right = [[x+w,y],[x+w,y+h]];
  const bot   = [[x+w,y+h],[x,y+h]];
  const left  = [[x,y+h],[x,y]];
  const per=0.25;
  const p0=clamp(progress/per,0,1);
  const p1=clamp((progress-per)/per,0,1);
  const p2=clamp((progress-2*per)/per,0,1);
  const p3=clamp((progress-3*per)/per,0,1);
  handLine(ctx,top,{progress:p0,seed,width,color});
  handLine(ctx,right,{progress:p1,seed:seed+1,width,color});
  handLine(ctx,bot,{progress:p2,seed:seed+2,width,color});
  handLine(ctx,left,{progress:p3,seed:seed+3,width,color});
}

/* 手绘箭头 */
function handArrow(ctx, from, to, opts={}){
  const { progress=1, seed=1, width=3, color=C.ink, head=16 } = opts;
  const len = Math.hypot(to[0]-from[0], to[1]-from[1]);
  const ux=(to[0]-from[0])/len, uy=(to[1]-from[1])/len;
  const tip = [lerp(from[0],to[0],progress), lerp(from[1],to[1],progress)];
  const linePts=[[from[0],from[1]],[tip[0],tip[1]]];
  handLine(ctx,linePts,{progress,seed,width,color});
  if(progress>0.92){
    const fl=(progress-0.92)/0.08;
    const bx=tip[0]-ux*head, by=tip[1]-uy*head;
    const h1=[[bx,by],[tip[0],tip[1]]];
    const px=-uy, py=ux;
    const p1=[tip[0]-ux*head+px*head*0.4, tip[1]-uy*head+py*head*0.4];
    const p2=[tip[0]-ux*head-px*head*0.4, tip[1]-uy*head-py*head*0.4];
    handLine(ctx,[p1,[tip[0],tip[1]]],{progress:fl,seed:seed+5,width:width*0.9,color});
    handLine(ctx,[p2,[tip[0],tip[1]]],{progress:fl,seed:seed+6,width:width*0.9,color});
  }
}

/* 手绘文字（左侧擦出式显现 + 微颤） */
function handText(ctx, text, x, y, opts={}){
  const { progress=1, font=34, fontFamily='"KaiTi","STKaiti",cursive', color=C.ink, align='left', weight='' } = opts;
  if(progress<=0) return;
  ctx.save();
  ctx.globalAlpha = clamp(progress*2.2,0,1);
  ctx.fillStyle=color;
  ctx.font = `${weight} ${font}px ${fontFamily}`;
  ctx.textAlign=align; ctx.textBaseline='middle';
  const wd = ctx.measureText(text).width;
  const reveal = clamp(progress*1.25,0,1);
  // 擦出显现
  ctx.beginPath();
  const lx = align==='center'? x-wd/2 : x;
  ctx.rect(lx - 6, y-font*0.75, lerp(0,wd+12,reveal), font*1.5);
  ctx.clip();
  const sh = wob(text.length*3+opts.sh||0, 0)*2; // 轻微手颤
  ctx.fillText(text, x + sh*0.4, y + sh*0.3);
  ctx.restore();
}

/* 荧光笔高亮（扫描式） */
function highlighter(ctx, x,y,w,h, p, seed=9){
  const scan = clamp(p*1.6,0,1);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = 'rgba(232,163,61,0.26)';
  const px = lerp(x-w*0.1, x+w*0.9, scan);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w*0.1, y, clamp(px-(x-w*0.1),0,w*1.1), h);
  ctx.clip();
  ctx.beginPath();
  const j1 = wob(seed,0), j2=wob(seed+1,0);
  for(let i=0;i<=12;i++){
    const yy = y + (h*0.5) + Math.sin(i*0.9+seed)*h*0.16;
    if(i===0) ctx.moveTo(x - w*0.1 + i/12*w*1.1, yy);
    else ctx.lineTo(x - w*0.1 + i/12*w*1.1, yy);
    ctx.lineWidth = h*1.05; ctx.strokeStyle='rgba(232,163,61,0.26)';
    ctx.lineCap='round';
  }
  ctx.stroke();
  ctx.restore();
  // 描边毛边
  ctx.globalAlpha=0.5;
  ctx.strokeStyle='#E8963C'; ctx.lineWidth=1.5;
  ctx.strokeRect(x-w*0.1, y, w*1.1, h);
  ctx.restore();
}

/* 纸张背景（静态噪点预渲染，只画一次） */
const bgCanvas = document.createElement('canvas');
bgCanvas.width=W; bgCanvas.height=H;
(function bakeBG(){
  const b=bgCanvas.getContext('2d');
  const g=b.createLinearGradient(0,0,0,H);
  g.addColorStop(0,C.paper); g.addColorStop(1,C.paper2);
  b.fillStyle=g; b.fillRect(0,0,W,H);
  // 细噪点 + 手绘尘土点
  for(let i=0;i<900;i++){
    b.globalAlpha = 0.05+rnd(i)*0.05;
    b.fillStyle = (i%3===0)?'#3a342b':'#8f8572';
    const s = 1+rnd(i+900)*2.2;
    b.fillRect(rnd(i+100)*W, rnd(i+500)*H, s, s);
  }
  // 非常淡的网格，模拟草图辅助
  b.globalAlpha=0.05; b.strokeStyle='#9C9178'; b.lineWidth=1;
  const gs=120;
  b.beginPath();
  for(let x=0;x<=W;x+=gs){ b.moveTo(x,0); b.lineTo(x,H); }
  for(let y=0;y<=H;y+=gs){ b.moveTo(0,y); b.lineTo(W,y); }
  b.stroke();
})();

/* rounded smooth path between A and B given control curvature */
function curvePts(a,b,curv=0.35){
  const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2;
  const c = [mx + (a[1]-b[1])*curv, my + (b[0]-a[0])*curv];
  const pts=[];
  for(let i=0;i<=20;i++){
    const t=i/20;
    const x=(1-t)*(1-t)*a[0] + 2*(1-t)*t*c[0] + t*t*b[0];
    const y=(1-t)*(1-t)*a[1] + 2*(1-t)*t*c[1] + t*t*b[1];
    pts.push([x,y]);
  }
  return pts;
}
/* 直线点列 */
function linePts(a,b){ return [[a[0],a[1]],[b[0],b[1]]]; }

/* 沿路径移动的数据芯点（FlowBeat） */
function flowPoint(pts, phase){
  const cs=cumul(pts), total=cs[cs.length-1]||1;
  const target=phase*total;
  let acc=0;
  for(let i=1;i<pts.length;i++){
    const seg=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    if(acc+seg>=target){
      const f=seg>0?(target-acc)/seg:0;
      return [lerp(pts[i-1][0],pts[i][0],f), lerp(pts[i-1][1],pts[i][1],f)];
    }
    acc+=seg;
  }
  return pts[pts.length-1];
}
/* 数据流粒子拖尾 */
function flowBeats(ctx, pts, t, opts={}){
  const { speed=1.4, color=C.blue, radius=5, count=6, total=1 } = opts;
  if(total<=0) return;
  ctx.save();
  for(let i=0;i<count;i++){
    const ph = ((t*speed) + i/count) % 1;
    const p = flowPoint(pts, ph);
    const alpha = clamp(1 - i/count, 0.1, 1) * clamp(total*2,0,1);
    ctx.globalAlpha = alpha*0.95;
    ctx.fillStyle=color;
    ctx.beginPath(); ctx.arc(p[0],p[1], radius*(1-i/count*0.5), 0, Math.PI*2); ctx.fill();
    // 手绘小划线感觉的拖尾
    if(i<count-1){
      const prev=flowPoint(pts, ((ph - 1/count*0.6)%1+1)%1);
      ctx.globalAlpha=alpha*0.4;
      ctx.strokeStyle=color; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(prev[0],prev[1]); ctx.lineTo(p[0],p[1]); ctx.stroke();
    }
  }
  ctx.restore();
}

/* 弹簧入场（scale overshoot）主用于元素出现 */
function springPop(s, overshoot=0.10){
  // s:0->1 scale，末尾轻微过冲
  return s + overshoot*Math.sin(s*Math.PI*2)*clamp(s*2,0,1);
}

/* 半透明填充 + 手绘阴影线 */
function hatching(ctx, x,y,w,h, color=C.fill, lines=true){
  ctx.save();
  ctx.fillStyle=color; ctx.fillRect(x,y,w,h);
  if(lines){
    ctx.strokeStyle='rgba(60,52,40,0.18)'; ctx.lineWidth=1.2;
    ctx.beginPath();
    for(let i=-h;i<w;i+=9){
      ctx.moveTo(x+i,y+h); ctx.lineTo(x+i+h,y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/* 全局坐标变换：镜头（缩放 + 平移） */
let CAM = { z:1, ox:0, oy:0 };
function applyCam(){
  ctx.setTransform(CAM.z,0,0,CAM.z, CAM.ox, CAM.oy);
}

/* ============================================================
 * 镜头 & 分镜时序（78 秒）
 * ============================================================ */
const SHOTS = [
  { name:'标题',       a:0,   b:6   },
  { name:'情景·闭环',   a:6,   b:16  },
  { name:'问题·卡死',  a:16,  b:28  },
  { name:'拆盒·内部',  a:28,  b:44  },
  { name:'动态·解扣',  a:44,  b:62  },
  { name:'鸟瞰·特写',  a:62,  b:72  },
  { name:'收尾',       a:72,  b:78  },
];
const TOTAL = 78;

/* ============================================================
 * 镜头渲染
 * ============================================================ */

/* ---- Shot 1: 标题（0-6s） ---- */
function shot1(t, lt){
  handText(ctx,'Spring 循环依赖', 960, 430, {
    progress: lt*0.9, font: 92,  color:C.ink, align:'center', sh:3, weight:'bold',
    fontFamily:'"KaiTi","STKaiti","Segoe Print",cursive'
  });
  handText(ctx,'三级缓存：如何把这颗‘扣’解开', 960, 560, {
    progress: clamp(lt-1.2,0,1)*1.1, font:38, color:C.brown, align:'center', sh:5
  });
  // 标题下划线荧光笔
  highlighter(ctx, 700, 520, 520, 8, clamp(lt-2.2,0,1)*1.1);
  // 装饰：右上手绘小 Bean 图钉
  const dp=ramp(lt,3,5);
  const p0=[1540,210];
  handRect(ctx, p0[0],p0[1],110,110,{progress:dp, seed:4, width:3, color:C.brown});
  handLine(ctx, [ [p0[0]+110,p0[1]+55],[p0[0]+150,p0[1]+55] ], {progress:ramp(lt,3.6,5.2),seed:5,color:C.brown});
  handLine(ctx, [ [p0[0]+55,p0[1]+110],[p0[0]+55,p0[1]+150] ], {progress:ramp(lt,3.8,5.4),seed:6,color:C.brown});
  handText(ctx,'IoC', p0[0]+55, p0[1]+55, {progress:clamp(lt-3.4,0,1)*1.2, font:34, color:C.ink, align:'center'});
  if(dp>0) flowBeats(ctx, linePts([p0[0]+150,p0[1]+55],[p0[0]+320,p0[1]+55]), lt*0.5, {color:C.amber,radius:4,count:5,speed:1.2,total:ramp(lt,4,5.5)});
}

/* ---- Shot 2: 情景·闭环（6-16s） ---- */
function shot2(t, lt){
  // A 方块（左），B 方块（右）
  const aPos=[640,540], bPos=[1280,540];
  const aP=springPop(ramp(lt,0,1));
  const bP=springPop(ramp(lt,1.1,2.1));
  const as=aPos[0]-110, aw=220;
  handRect(ctx, aPos[0]-115, aPos[1]-100, 230, 200, {progress:ramp(lt,0,1.1), seed:11, width:4});
  handRect(ctx, bPos[0]-115, bPos[1]-100, 230, 200, {progress:ramp(lt,1.1,2.2), seed:12, width:4});
  ctx.save();
  ctx.translate(aPos[0], aPos[1]); ctx.scale(aP,aP); ctx.translate(-aPos[0],-aPos[1]);
  handText(ctx,'A', aPos[0], aPos[1]-20, {progress:clamp(lt-0.4,0,1)*1.2, font:64, color:C.ink, align:'center'});
  ctx.restore();
  ctx.save();
  ctx.translate(bPos[0], bPos[1]); ctx.scale(bP,bP); ctx.translate(-bPos[0],-bPos[1]);
  handText(ctx,'B', bPos[0], bPos[1]-20, {progress:clamp(lt-1.5,0,1)*1.2, font:64, color:C.ink, align:'center'});
  ctx.restore();

  // 依赖箭头 A->B 和 B->A，慢慢弯成闭环
  const arc=lerp(0,-0.55, clamp(lt-2.5,0,1.6));      // 逐渐上弯成环
  const path1=curvePts([aPos[0]+115,aPos[1]],[bPos[0]-115,bPos[1]], arc);
  const path2=curvePts([bPos[0],bPos[1]+100],[aPos[0],aPos[1]-100], -arc); // 下环绕回
  handLine(ctx,path1,{progress:ramp(lt,2.6,4.0),seed:21,width:3.5,color:C.ink,amp:3});
  handLine(ctx,path2,{progress:ramp(lt,4.2,5.8),seed:22,width:3.5,color:C.ink,amp:3});
  // 箭头头
  handArrow(ctx,[aPos[0]+115,aPos[1]],[path1[path1.length-1][0],path1[path1.length-1][1]],{progress:ramp(lt,3.4,4.6),seed:23,color:C.ink});
  // 环闭合后琥珀能量沿环流动
  const ringPts=[...path1, ...[...path2].reverse()];
  const flowOn=ramp(lt,6,7.5);
  flowBeats(ctx, ringPts, (lt-6)*0.7, {speed:0.55,color:C.amber,radius:7,count:6,total:flowOn});

  // 手写注释
  handText(ctx,'A 依赖 B', 730, 700, {progress:ramp(lt,5,6.2),font:26,color:C.gray,sh:4});
  handText(ctx,'B 又依赖 A → 死局?', 1070, 360, {progress:ramp(lt,7,8.4),font:28,color:C.red,sh:6});
  // 循环标记：一个手绘转圈
  const helperProgress=ramp(lt,8.5,10);
  handText(ctx,'loop', 900, 250, {progress:helperProgress*1.2,font:30,color:C.ink,align:'center',sh:7});
}

/* ---- Shot 3: 问题·常规流程卡死（16-28s） ---- */
function shot3(t, lt){
  // 标题
  handText(ctx,'常规创建：直接 new，死路一条', 180, 130, {progress:ramp(lt,0.2,1.2),font:40,color:C.ink,align:'left',sh:3});

  // 流程链 4 步 + 卡住点
  const steps=[
    ['new A',      150],
    ['需要 B',      420],
    ['new B',      690],
    ['需要 A →',    960],
  ];
  const cx=150, cy=520, bw=220, bh=90, gap=50;
  const chainReveal=ramp(lt,1.2,8);
  steps.forEach((s,i)=>{
    const p=clamp(chainReveal*1.4 - i*0.22, 0,1);
    const x=cx+i*(bw+gap);
    handRect(ctx, x,cy,bw,bh,{progress:p,seed:31+i,width:3.5});
    handText(ctx,s[0], x+bw/2, cy+bh/2, {progress:p*1.3,font:30,color:C.ink,align:'center',sh:2+i});
    if(i<steps.length-1) handArrow(ctx,[x+bw, cy+bh/2],[x+bw+gap, cy+bh/2],{progress:p,seed:40+i,width:3});
  });

  // 卡死点
  const boomT=ramp(lt,5,7.5);
  if(boomT>0){
    const x=cx+4*(bw+gap);
    // 红叉 + 抖动
    const shake=shaken(boomT);
    ctx.save(); ctx.translate(shake[0],shake[1]);
    handLine(ctx,[[x,cy+bh/2-40],[x+70,cy+bh/2+40]],{progress:boomT,seed:51,width:6,color:C.red,amp:2});
    handLine(ctx,[[x+70,cy+bh/2-40],[x,cy+bh/2+40]],{progress:boomT,seed:52,width:6,color:C.red,amp:2});
    // 手绘感叹框
    handRect(ctx, x-30, cy+120, 140, 60, {progress:boomT,seed:53,width:2,color:C.red});
    handText(ctx,'死循环!', x+40, cy+150, {progress:boomT,font:28,color:C.red,align:'center'});
    ctx.restore();
  }
  // 红警示荧光
  if(boomT>0.3) highlighter(ctx, cx+4*(bw+gap)-40, cy+bh/2+100, 230, 10, clamp(boomT-0.3,0,1)*1.3);

  // 结论手写（后半段）
  const concl=ramp(lt,9,11);
  handText(ctx,'直接创建 → 循环依赖报错', 700, 720, {progress:concl*1.1,font:34,color:C.red,align:'center',sh:4});
  // 整链后缀回放（暗示此路不通）
  const fold=ramp(lt,11.5,12.6);
  if(fold>0){
    ctx.save();
    ctx.globalAlpha=clamp(1-fold,0,1);
    ctx.translate(960,540); ctx.scale(1,lerp(1,0.06,fold)); ctx.translate(-960,-540);
    // 轻微重放 —— 保留」。
    ctx.restore();
  }
}

/* 卡死抖动 */
function shaken(boomT){
  if(boomT<0.1) return [0,0];
  const e=Math.max(0,1-boomT*3);
  const amp=3+e*5;
  return [Math.sin(boomT*70)*amp, Math.cos(boomT*53)*amp];
}

/* ---- Shot 4: 拆盒·内部构造可见（28-44s） ---- */
function shot4(t, lt){
  // 标题
  handText(ctx,'把黑盒劈开：IoC 容器内部', 180, 130, {progress:ramp(lt,0.2,1.2),font:40,color:C.ink,align:'left',sh:3});

  // 容器外壳：先画，再沿中线拉开（爆炸图·劈盒）
  const outer={x:760,y:250,w:400,h:520};
  const split=ramp(lt,1.8,3.2);        // 0..1 拉开程度
  const drawShell=ramp(lt,0.4,1.6);
  // 左半
  ctx.save();
  ctx.translate(-split*260,0);
  ctx.globalAlpha=clamp(1-split,0.25,1);
  if(drawShell>0) handRect(ctx, outer.x, outer.y, outer.w*0.5, outer.h, {progress:drawShell,seed:61,width:5,color:C.ink});
  ctx.restore();
  // 右半
  ctx.save();
  ctx.translate(split*260,0);
  ctx.globalAlpha=clamp(1-split,0.25,1);
  if(drawShell>0) handRect(ctx, outer.x+outer.w*0.5, outer.y, outer.w*0.5, outer.h, {progress:drawShell,seed:62,width:5,color:C.ink});
  ctx.restore();
  // 中央拉链线（劈开）
  const zip=ramp(lt,1.4,2.6);
  handLine(ctx,[[960+Math.sin(lt*6)*3, outer.y],[960, outer.y+outer.h]], {progress:zip, seed:63, width:2, color:C.gray, amp:1});
  handText(ctx,'IoC 容器', 960, 210, {progress:ramp(lt,0.5,1.4),font:34,color:C.brown,align:'center'});

  // 内部三件套（在容器裂开后出现）：注册表 / 三级缓存 / 后处理链
  const reveal=ramp(lt,3,4.5);
  const stagger=0.5;

  // --- ① BeanDefinition 注册表（爆炸图左下） ---
  const rg={x:150,y:600,w:340,h:180};
  const r1=clamp(ramp(lt,3,4.8) - 0*stagger,0,1);
  if(r1>0){
    handRect(ctx, rg.x, rg.y, rg.w, rg.h, {progress:r1,seed:71,width:3});
    handText(ctx,'① BeanDefinition 注册表', rg.x+rg.w/2, rg.y-26, {progress:r1,font:26,color:C.brown,align:'center',sh:5});
    const rows=[['beanA','singleton'],['beanB','singleton'],['beanX','prototype']];
    rows.forEach((r,i)=>{
      handLine(ctx,[[rg.x+16, rg.y+44+i*40],[rg.x+rg.w-16, rg.y+44+i*40]],{progress:clamp(r1-0.2,0,1),seed:80+i,width:1.5,color:C.gray,amp:1});
      handText(ctx, r[0], rg.x+30, rg.y+62+i*40, {progress:clamp(r1-0.4,0,1),font:20,color:C.ink,align:'left'});
      handText(ctx, r[1], rg.x+rg.w-40, rg.y+62+i*40, {progress:clamp(r1-0.5,0,1),font:20,color:C.gray,align:'right'});
    });
  }

  // --- ② 三级缓存（核心，强调，爆炸图排放于顶部居中） ---
  const cacheX=601, cacheY=240, cbh=250, cbw=230;
  const cReveal=clamp(ramp(lt,4.6,7) - 0*stagger,0,1);
  if(cReveal>0){
    handText(ctx,'③ 三级缓存', 960, cacheY-58, {progress:cReveal,font:30,color:C.brown,align:'center',sh:6});
    const names=['一级\nsingletonObjects','二级\nearlySingletonObjects','三级\nsingletonFactories'];
    for(let i=0;i<3;i++){
      const x=cacheX + i*(cbw+14);
      const p=clamp(cReveal*1.2 - i*0.18,0,1);
      const emph = i===2; // 三号桶琥珀描边
      handRect(ctx, x, cacheY, cbw, cbh, {progress:p, seed:90+i, width:emph?4.5:3, color:emph?C.amber:C.ink});
      if(i!==2) hatching(ctx, x+8, cacheY+8, cbw-16, cbh-16, 'rgba(239,231,214,0.6)', true);
      else { ctx.fillStyle=C.amberFill; ctx.fillRect(x+6,cacheY+6,cbw-12,cbh-12); }
      const lines=names[i].split('\n');
      lines.forEach((ln,li)=>{
        handText(ctx,ln, x+cbw/2, cacheY+40+li*34, {progress:clamp(p-0.2,0,1),font:22,color:emph?C.amber:C.ink,align:'center',sh:2+i});
      });
      if(i<2) handText(ctx,'✗', x+cbw-30, cacheY+cbh-40, {progress:clamp(p-0.3,0,1),font:30,color:C.red,align:'center'});
      else handText(ctx,'?', x+cbw-30, cacheY+cbh-40, {progress:clamp(p-0.3,0,1),font:30,color:C.amber,align:'center'});
    }
  }

  // --- ③ BeanPostProcessor 链（爆炸图右下） ---
  const bpp={x:1430,y:600,w:340,h:120};
  const b1=clamp(ramp(lt,6,8) - 0*stagger,0,1);
  if(b1>0){
    handRect(ctx, bpp.x, bpp.y, bpp.w, bpp.h, {progress:b1,seed:100,width:3});
    handText(ctx,'② BeanPostProcessor 链', bpp.x+bpp.w/2, bpp.y-26, {progress:b1,font:26,color:C.brown,align:'center'});
    const nodes=[['@Before','init'],['afterProps','时'],['@After','(ex:lazy)']];
    nodes.forEach((n,i)=>{
      const x=bpp.x+30+i*92;
      const p=clamp(b1*1.2-i*0.22,0,1);
      handRect(ctx,x,bpp.y+38,78,56,{progress:p,seed:110+i,width:2,color:C.brown});
      handText(ctx,n[0],x+39,bpp.y+66,{progress:p,font:15,color:C.gray,align:'center'});
      if(i<2) handArrow(ctx,[x+78,bpp.y+66],[x+96,bpp.y+66],{progress:p,seed:118+i,width:2,head:10,color:C.brown});
    });
  }

  // 底部手写提示
  handText(ctx,'黑盒 → 白盒：注册表 / 三级缓存 / 后处理链', 640, 930, {
    progress:ramp(lt,8,9.6),font:30,color:C.gray,align:'center',sh:5
  });
}

/* ---- Shot 5: 动态·解扣（核心，44-62s） ---- */
function shot5(t, lt){
  // 阶段上方字幕小标
  handText(ctx,'①实例化  ②依赖B  ③B实例化  ④查缓存  ⑤取引用  ⑥B完成  ⑦A完成',
    960, 90, {progress:0.5,font:26,color:C.gray,align:'center',sh:2});

  // 三桶（复用 shot4 布局，纵向压缩）
  const cY=430, cbh=250, cbw=200;
  const names=['一级','二级','三级'];
  const cacheX=1300;
  for(let i=0;i<3;i++){
    const x=cacheX + i*(cbw+12);
    const emph=i===2;
    handRect(ctx, x, cY, cbw, cbh, {progress:1,seed:200+i,width:emph?4:3,color:emph?C.amber:C.ink});
    ctx.fillStyle= (i===2)? C.amberFill : 'rgba(239,231,214,0.7)';
    ctx.fillRect(x+5,cY+5,cbw-10,cbh-10);
    handText(ctx,names[i]+(i===0?'·完成品':i===1?'·early':'·ObjectFactory'), x+cbw/2, cY+30, {progress:1,font:20,color:emph?C.amber:C.ink,align:'center'});
    handText(ctx, (i===0?'':i===1?'A′?':'?'), x+cbw/2, cY+cbh-46, {progress:1,font:30,color:C.gray,align:'center'});
  }

  // A 方块（左），B 方块（中上）
  const aX=340, aY=620;
  handRect(ctx, aX, aY, 190, 150, {progress:1,seed:210,width:4});
  handText(ctx,'A', aX+95, aY+44, {progress:1,font:52,color:C.ink,align:'center'});
  handText(ctx,'(创建中)', aX+95, aY+112, {progress:1,font:20,color:C.gray,align:'center'});

  const bX=760, bY=620;
  handRect(ctx, bX, bY, 190, 150, {progress:1,seed:211,width:4});
  handText(ctx,'B', bX+95, bY+44, {progress:1,font:52,color:C.ink,align:'center'});

  // ObjectFactory 小球 ①实例化 → 抛进三级桶
  const objPts=[aX+95, aY-20];
  const t1=ramp(lt,0.5,3.2);
  handText(ctx,'ObjectFactory(GetA())', objPts[0]-10, objPts[1], {progress:t1*1.3,font:22,color:C.ink,align:'left'});
  // 抛物线抛入三号桶（重力 + 碰撞回弹）
  if(t1>0.3){
    const x0=objPts[0]+90, y0=objPts[1]+10;
    const tx=cacheX+2*(cbw+12)+cbw/2, ty=cY+cbh-60;
    const p=clamp(ramp(lt,0.6,2.4),0,1);
    const px=lerp(x0,tx,p);
    const py=lerp(y0,ty,p) - Math.sin(Math.PI*p)*150;   // 抛物线
    handLine(ctx,[[x0,y0],[px,py]],{progress:1,seed:220,width:3,color:C.blue,amp:1});
    ctx.save();
    ctx.translate(px,py);
    ctx.globalAlpha=clamp(1-p,0,1)*0.8;
    ctx.fillStyle=C.blue;
    ctx.beginPath(); ctx.arc(0,0,26,0,Math.PI*2); ctx.fill();
    handText(ctx,'F', 0, 0, {progress:1.2,font:24,color:'#fff',align:'center'});
    ctx.restore();
  }

  // ② A 需要 B（蓝箭头到 B）
  handArrow(ctx,[aX+190,aY+50],[bX-4,bY+50],{progress:ramp(lt,3.4,4.4),seed:230,width:3,color:C.blue});

  // ③ B 实例化 → B 需要 A（红虚线感返回）→ 查缓存
  handText(ctx,'B 需要 A？', bX+95, bY-40, {progress:ramp(lt,4.2,5),font:24,color:C.red,align:'center'});
  // 查询路径（A9 逐格扫查）：一级 ✗ → 二级 ✗ → 三级 ✓
  const scan=ramp(lt,5.2,8.6);
  handText(ctx,'查询路径 ➜', 1050, 500, {progress:clamp(scan*1.6,0,1),font:24,color:C.brown,align:'left',sh:2});
  const qx0=1120, qy=540;
  if(scan>0){
    // 一级
    const f1=clamp(scan*3,0,1);
    handArrow(ctx,[qx0,qy],[cacheX+cbw/2,qy],{progress:f1,seed:240,width:2.5,color:C.blue});
    if(f1>=1) handText(ctx,'✗ 无', cacheX+cbw*1.5, qy-40, {progress:clamp(f1-0.9,0,1)*2,font:22,color:C.red,align:'center'});
  }
  if(scan>0.33){
    const f2=clamp((scan-0.33)*3,0,1);
    handArrow(ctx,[qx0,qy+70],[cacheX+cbw+6+cbw/2,qy+70],{progress:f2,seed:241,width:2.5,color:C.blue});
    if(f2>=1) handText(ctx,'✗ 仍无', cacheX+cbw*2.2, qy+30, {progress:clamp(f2-0.9,0,1)*2,font:22,color:C.red,align:'center'});
  }
  const fHit=clamp((scan-0.66)*3,0,1);   // 三级命中
  if(fHit>0){
    // 到三级桶 → ✓
    handArrow(ctx,[qx0,qy+140],[cacheX+2*(cbw+12)+cbw/2,qy+140],{progress:fHit,seed:242,width:3,color:C.amber});
    if(fHit>=1){
      handText(ctx,'✓ 有!', cacheX+2*(cbw+12)+cbw/2, qy+180, {progress:clamp(fHit-0.9,0,1)*2,font:26,color:C.green,align:'center'});
    }
  }

  // ④ 三级 → 取出 ObjectFactory → 生成 early A′ → 放入二级 —— 高光时刻（A5 Spotlight + 慢动作感）
  const hitP = ramp(lt,7.4,9.2);
  // 聚焦淡出：lt 10.5-12 解除压暗，让 ⑥⑦ 正常亮度展示
  const dimMul = 1 - ramp(lt,10.5,12);
  // 高亮聚焦
  if(hitP>0){
    const fx=cacheX+2*(cbw+12)+cbw/2, fy=cY+cbh/2;
    const dim=clamp(hitP*1.4,0,1)*dimMul;
    ctx.save();
    // 全局压暗（孤岛）
    ctx.fillStyle=`rgba(23,20,15,${0.42*dim})`;
    ctx.fillRect(0,0,W,H);
    // 圆形聚焦（挖洞）
    ctx.globalCompositeOperation='destination-out';
    ctx.beginPath();
    const r=170;
    ctx.arc(fx,fy,r,0,Math.PI*2);
    ctx.fill();
    ctx.globalCompositeOperation='source-over';
    // 琥珀聚焦圈（随淡出一起消失）
    const ringP=clamp(hitP*1.1,0,1)*dimMul;
    ctx.strokeStyle=C.amber; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(fx,fy, r, 0, ringP*Math.PI*2); ctx.stroke();
    ctx.font='30px "KaiTi","STKaiti",cursive';
    ctx.fillStyle=C.amber;
    ctx.textAlign='center';
    ctx.fillText('三级缓存 · 这里解开循环依赖', fx, fy - r - 40);
    ctx.restore();
  }
  // 取出引用 → 生成 early A′ 半透明分身 → 放入二级桶（打捞线）
  if(hitP>0.3){
    const p=clamp(ramp(lt,7.9,9.6),0,1);
    const from=[cacheX+2*(cbw+12)+cbw/2, cY+cbh-60];
    const to=[cacheX+cbw+6+cbw/2, cY+cbh-80];
    const px=lerp(from[0],to[0],p), py=lerp(from[1],to[1],p) - Math.sin(Math.PI*p)*40;
    const dart=[[from[0],from[1]],[px,py]];
    handLine(ctx,dart,{progress:1,seed:250,width:3,color:C.amber,amp:2});
    // early A′ 分身
    ctx.save();
    ctx.translate(px,py);
    ctx.globalAlpha=0.85;
    ctx.strokeStyle=C.blue; ctx.lineWidth=2;
    // 手绘虚线分身
    ctx.setLineDash([6,5]);
    ctx.strokeRect(-30,-40,60,80);
    ctx.setLineDash([]);
    ctx.fillStyle=C.blue; ctx.font='24px "KaiTi",cursive'; ctx.textAlign='center';
    ctx.fillText('A′', 0, 6);
    ctx.restore();
    // 落到二级桶后标注
    if(p>=0.9) handText(ctx,'early A′ 入二级桶', cacheX+cbw*1.5, cY-90, {progress:clamp(p-0.9,0,1)*3,font:22,color:C.blue,align:'center'});
  }

  // ⑤ early A′ 注入 B（琥珀粒 FlowBeat）
  const inj=ramp(lt,9.8,11.2);
  if(inj>0){
    const fromPt=[cacheX+cbw+6+cbw/2, cY+cbh-80];
    flowBeats(ctx, curvePts(fromPt, [bX-20,bY+70], 0.3), (lt-9.8)*1.1, {color:C.amber,radius:6,count:6,speed:1.4,total:inj});
    handText(ctx,'引用注入 B', bX-140, bY+140, {progress:inj*1.2,font:24,color:C.amber,align:'center'});
  }

  // ⑥ B 完成 → 移入一级桶
  const fDone=ramp(lt,11,12.6);
  if(fDone>0){
    const p=clamp(ramp(lt,11.2,12.6),0,1);
    const from=[bX+30,bY+60], to=[cacheX+cbw/2,cY+cbh-60];
    // B 缩小飞入一级桶（抛物线）
    const px=lerp(from[0],to[0],p), py=lerp(from[1],to[1],p) - Math.sin(Math.PI*p)*60;
    ctx.save();
    ctx.fillStyle='rgba(78,122,84,0.12)';
    ctx.beginPath(); ctx.arc(px,py,44,0,Math.PI*2); ctx.fill();
    handText(ctx,'B', px, py, {progress:clamp(p*3,0,1)*1.2,font:30,color:C.green,align:'center'});
    ctx.restore();
    if(p>=0.85) handText(ctx,'✓ B 完成', cacheX+cbw+30, cY+cbh-60, {progress:clamp(p-0.85,0,1)*4,font:24,color:C.green,align:'center'});
  }

  // ⑦ A 完成 → 一级桶
  const aDone=ramp(lt,12.8,14.2);
  if(aDone>0){
    const p=clamp(ramp(lt,13,14.2),0,1);
    const fromPt=[aX+95,aY+40], toPt=[cacheX+cbw/2-70,cY+cbh-60];
    const px=lerp(fromPt[0],toPt[0],p), py=lerp(fromPt[1],toPt[1],p)-Math.sin(Math.PI*p)*60;
    ctx.save();
    ctx.fillStyle='rgba(78,122,84,0.12)';
    ctx.beginPath(); ctx.arc(px,py,44,0,Math.PI*2); ctx.fill();
    handText(ctx,'A', px, py, {progress:clamp(p*3,0,1)*1.2,font:30,color:C.green,align:'center'});
    ctx.restore();
    if(p>=0.9) handText(ctx,'✓ A 完成', cacheX+cbw+40, cY-20, {progress:clamp(p-0.9,0,1)*4,font:24,color:C.green,align:'center'});
  }
}

/* ---- Shot 6: 鸟瞰·特写（62-72s） ---- */
function shot6(t, lt){
  // A. 缩回鸟瞰：镜头先 zoom 2x，前 4s 收回到全画幅
  if(lt<4){
    CAM.z = lerp(1.7, 1.0, easeInOut(clamp(lt/4,0,1)));
    CAM.ox = lerp(-W*0.2, 0, easeInOut(clamp(lt/4,0,1)));
    CAM.oy = lerp(-H*0.3, 0, easeInOut(clamp(lt/4,0,1)));
  } else {
    CAM.z = 1; CAM.ox = 0; CAM.oy = 0;
  }
  // 总结性字幕
  handText(ctx,'鸟瞰：全部关键步骤一条线串起', 180, 120, {progress:ramp(lt,0.4,1.6),font:40,color:C.ink,align:'left',sh:3});

  // 复盘虚线引导线（关键路径）：左侧流程 → 中央二三级 → B 完成 → A(一级)
  const rep=ramp(lt,2,5.5);
  const path=[
    [380,560],[700,560],[900,480],[1160,470],[1400,480],[1500,500],[1540,560],[1600,620],
  ];
  handLine(ctx,path,{progress:rep,seed:300,width:4,color:C.amber,amp:3});
  // 节点琥珀点亮
  for(let i=0;i<path.length;i++){
    const e=clamp(rep*2-i*0.12,0,1);
    if(e>0){
      ctx.fillStyle=C.amber; ctx.globalAlpha=e;
      ctx.beginPath(); ctx.arc(path[i][0],path[i][1],10,0,Math.PI*2); ctx.fill();
      ctx.globalAlpha=1;
    }
  }
  // 少量示意框（灰）
  handRect(ctx, 260,500,220,140,{progress:ramp(lt,0.6,1.6),seed:310,width:2.5,color:C.gray});
  handText(ctx,'创建流程', 370, 538,{progress:ramp(lt,0.8,1.8),font:24,color:C.gray,align:'center'});
  handRect(ctx, 1400,430,560,260,{progress:ramp(lt,0.9,1.9),seed:311,width:2.5,color:C.gray});
  handText(ctx,'三级缓存体系', 1680, 500,{progress:ramp(lt,1.1,2.1),font:26,color:C.gray,align:'center'});

  // B. 推进特写：把镜头推到三级→二级解扣点（显著放大 + 压暗 + 放大镜框 + 琥珀圈）
  const push=ramp(lt,5.5,7.5);
  if(push>0){
    const f=clamp(push*1.15,0,1);
    // 将镜头中心收敛到解扣点，放大 ~2.4x
    const fx=1520, fy=560;
    CAM.z = lerp(1, 2.4, easeOut(f));
    CAM.ox = lerp(0, fx - fx*2.4, easeOut(f));
    CAM.oy = lerp(0, fy - fy*2.4, easeOut(f));
    // 用世界坐标叠压暗（在画布中心画，因为已 transform）
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle=`rgba(23,20,15,${0.32*push})`;
    ctx.fillRect(0,0,W,H);
    // 放大镜外框
    const cx=W/2, cy=H/2;
    ctx.strokeStyle=C.ink; ctx.lineWidth=5;
    ctx.beginPath(); ctx.arc(cx,cy,270,0,Math.PI*2); ctx.stroke();
    ctx.lineWidth=8; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(cx+260,cy-210); ctx.lineTo(cx+390,cy-350); ctx.stroke();
    ctx.restore();
    applyCam();
    // 琥珀高亮圈住"引用先于实例"
    const ringp=clamp(push-0.3,0,1);
    ctx.save();
    ctx.translate(1520,560); ctx.scale(2.4,2.4);
    ctx.strokeStyle=C.amber; ctx.lineWidth=8;
    ctx.beginPath(); ctx.arc(0,0,150,Math.PI*0.5, Math.PI*0.5+ringp*Math.PI*2); ctx.stroke();
    ctx.font='bold 44px "KaiTi","STKaiti",cursive'; ctx.fillStyle=C.amber; ctx.textAlign='center';
    ctx.fillText('引用先于实例', 0, 210);
    ctx.restore();
    handText(ctx,'原来是在这里做的手脚', 960, 180, {progress:ringp,font:38,color:C.amber,align:'center',sh:4});
  }
}

/* ---- Shot 7: 收尾（72-78s） ---- */
function shot7(t, lt){
  CAM.z=1; CAM.ox=0; CAM.oy=0;
  const tl=0, tr=72+78;
  // 手绘第一句总结
  handText(ctx,'先放进 ObjectFactory，', 960, 380, {progress:ramp(lt,0.2,1.4),font:44,color:C.ink,align:'center',sh:4});
  handText(ctx,'缺 A 时就地取出引用 —', 960, 450, {progress:ramp(lt,1.1,2.3),font:44,color:C.ink,align:'center',sh:5});
  handText(ctx,'循环被缓缓解开。', 960, 520, {progress:ramp(lt,2,3.2),font:44,color:C.amber,align:'center',sh:6});

  // A⇄B 闭环 + ✓ 三级缓存
  const cx=960, cy=700;
  const aPts=[[cx-60,cy],[cx,cy-40],[cx+60,cy],[cx,cy+40],[cx-60,cy]];
  handLine(ctx,aPts,{progress:ramp(lt,3.4,4.6),seed:400,width:3.5,color:C.ink,amp:2.5});
  handText(ctx,'A', cx-95, cy-12, {progress:ramp(lt,3.2,4),font:28,color:C.ink,align:'center'});
  handText(ctx,'B', cx+95, cy-12, {progress:ramp(lt,3.2,4),font:28,color:C.ink,align:'center'});
  // 闭环中间放一只绿勾小签（完成语义）
  const g=ramp(lt,4.4,5.2);
  ctx.save();
  ctx.translate(cx,cy);
  ctx.fillStyle=C.green;
  handText(ctx,'✓', 0, -8, {progress:g,font:46,color:C.green,align:'center'});
  handText(ctx,'三级缓存', 0, 34, {progress:clamp(g-0.3,0,1)*2,font:22,color:C.gray,align:'center'});
  ctx.restore();
}

/* ============================================================
 * 主循环 + WebGL 尘埃层
 * ============================================================ */
const dustCanvas = document.getElementById('dust');
let gl = null, dustVerts=null, dustUniform={};
try{
  gl = dustCanvas.getContext('webgl', {alpha:true});
  if(gl && typeof gl.VERTEX_SHADER!=='undefined'){
    gl.clearColor(0,0,0,0);
    const vs=`attribute vec2 p; uniform float uT; uniform vec2 uR;
      varying float vA;
      void main(){ vec2 q=p + vec2(sin(uT*0.25 + p.x*3.0)*0.02, cos(uT*0.2 + p.y*2.6)*0.015);
        vA = 0.5 + 0.5*sin(uT*0.8 + p.x*7.0 + p.y*5.0);
        gl_Position = vec4(q, 0.0, 1.0); gl_PointSize = uR.x; }`;
    const fs=`precision mediump float; varying float vA;
      void main(){ float d=length(gl_PointCoord-vec2(0.5));
        float a=smoothstep(0.5,0.0,d)*vA*0.35;
        gl_FragColor=vec4(0.62,0.56,0.46,a); }`;
    const mk=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);return sh;};
    const prog=gl.createProgram();
    gl.attachShader(prog,mk(gl.VERTEX_SHADER,vs)); gl.attachShader(prog,mk(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(prog);
    gl.useProgram(prog);
    const vao=gl.createBuffer();
    const N=260; const data=new Float32Array(N*2);
    for(let i=0;i<N;i++){ data[i*2]=Math.random()*2-1; data[i*2+1]=Math.random()*2-1; }
    gl.bindBuffer(gl.ARRAY_BUFFER,vao); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(prog,'p'); gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    gl.uniform2f(gl.getUniformLocation(prog,'uR'), 4.0, 4.0);
    dustUniform.loc=gl.getUniformLocation(prog,'uT'); dustUniform.count=N;
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  }
}catch(e){ gl=null; }

let startTime = performance.now();
let playing=true;

/* 手动时间模式（供逐帧导出）：window.__MG_overrideTime / __MG_tick */
let manualTime = null;
window.__MG_manual = false;
window.__MG_tick = null;

function frame(now){
  let t;
  if (window.__MG_manual) {
    t = (manualTime !== null) ? manualTime : 0;
    renderScene(t);
    renderDust(t);
  } else {
    t = playing? ((now-startTime)/1000 % (TOTAL+2)) : (now-startTime)/1000;
    renderScene(t);
    renderDust(t);
    requestAnimationFrame(frame);
  }
}

function renderScene(t){
  // 纸灰背景
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(bgCanvas,0,0);

  // 每镜局部时间
  CAM={z:1,ox:0,oy:0};
  for(const s of SHOTS){
    if(t>=s.a && t<s.b){
      const lt=t-s.a;
      applyCam();
      ctx.save();
      const map={
        '标题':shot1,'情景·闭环':shot2,'问题·卡死':shot3,'拆盒·内部':shot4,
        '动态·解扣':shot5,'鸟瞰·特写':shot6,'收尾':shot7
      };
      map[s.name](t,lt);
      ctx.restore();
    }
  }
}

function renderDust(t){
  // WebGL 尘埃
  if(gl && dustUniform.loc!==undefined){
    const w=innerWidth, h=innerHeight;
    dustCanvas.width=w; dustCanvas.height=h;
    gl.viewport(0,0,w,h);
    gl.uniform1f(dustUniform.loc, t);
    gl.drawArrays(gl.POINTS,0,dustUniform.count);
  }
}

window.__MG_tick = () => { renderScene(manualTime); renderDust(manualTime); };
Object.defineProperty(window, '__MG_overrideTime', {
  set(v){ manualTime = v; },
  get(){ return manualTime; }
});

requestAnimationFrame(frame);

})();