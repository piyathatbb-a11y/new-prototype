// 640 x 360 world. Combat events own the clock; sprites never alter damage or input windows.
export function createStage(host, imageURL, options, sound) {
  const images={}
  for(const id of ['poses','magic','KaelStride','KaelStrike']){
    const im=new Image()
    im.src=imageURL(id);images[id]=im
  }
  const {PI,cos,sin,round}=Math, TAU=PI*2
  const sat=x=>Math.max(0,Math.min(1,x))
  const ease=x=>1-(1-sat(x))**3
  const blend=(a,b,f)=>a+(b-a)*sat(f)
  const beat=(t,start,end)=>sat((t-start)/(end-start))
  let ctx,canvas,title,row,job,wind,started,now,painted,dead=false,travel=null
  function mount(actor=null) {
    clear()
    title=actor===null
    row=['Kael','Thorn','Wisp','Atlas'].indexOf(actor)
    dead=false;wind=null;started=performance.now();painted=-100
    canvas=document.createElement('canvas')
    canvas.width=title?224:640;canvas.height=title?176:360
    canvas.className=title?'portrait':'arena'
    canvas.setAttribute('aria-hidden','true')
    ctx=canvas.getContext('2d')
    ctx.imageSmoothingEnabled=false
    host.replaceChildren()
    if(title){
      const holder=document.createElement('div')
      holder.className='title-hero'
      holder.append(canvas);host.append(holder)
    }else host.append(canvas)
    tick(started)
  }
  function clear(){
    canvas=null;wind=null;travel=null
    if(job){job.resolve();job=null}
    host.querySelectorAll('.hit-text').forEach(x=>x.remove())
    host.parentElement.getAnimations().forEach(a=>a.cancel())
  }
  function paint(img,sourceX,sourceY,w,h,x,y,alpha=1){
    if(!img.naturalWidth||alpha<=0)return
    ctx.globalAlpha=sat(alpha)
    ctx.drawImage(img,sourceX,sourceY,w,h,round(x),round(y),w,h)
    ctx.globalAlpha=1
  }
  function pose(r,f,x,y,alpha=1) {
    paint(images.poses,f*224,r*176,224,176,x-112,y-160,alpha)
  }
  // Effects are painted atlas frames remapped from a black matte to real alpha.
  function fx(tile,x,y,w,alpha=1,rotation=0,h=w,mode='lighter'){
    if(alpha<=0||!images.magic.naturalWidth||!w)return
    ctx.save()
    ctx.globalAlpha=sat(alpha);ctx.globalCompositeOperation=mode
    ctx.translate(round(x),round(y))
    if(rotation)ctx.rotate(rotation)
    ctx.drawImage(images.magic,tile%4*192,Math.floor(tile/4)*192,192,192,-w/2,-h/2,w,h)
    ctx.restore()
  }
  function light(x,y,size,color,intensity=1){
    if(intensity<=0)return
    const radial=ctx.createRadialGradient(x,y,0,x,y,size)
    radial.addColorStop(0,color);radial.addColorStop(1,color+'00')
    ctx.save();ctx.globalAlpha=sat(intensity);ctx.globalCompositeOperation='lighter'
    ctx.fillStyle=radial;ctx.fillRect(x-size,y-size,2*size,2*size);ctx.restore()
  }
  function shade(strength){
    if(strength>0){
      ctx.fillStyle='rgba(1,8,30,'+sat(strength)+')'
      ctx.fillRect(0,0,640,360)
    }
  }
  function shadow(x,w){
    ctx.save();ctx.scale(1,.15);ctx.beginPath()
    ctx.ellipse(x,1880,w,38,0,0,TAU);ctx.fillStyle='#001022a1';ctx.fill();ctx.restore()
  }
  function cycle(t,list){
    let u=t%list.reduce((a,b)=>a+b[1],0)
    for(const [frame,ms] of list){u-=ms;if(u<0)return frame}
    return list[0][0]
  }
  const flutter=[[0,200],[3,145],[1,145],[2,150],[1,180],[3,160]]
  function ready(x,y,t,held=null){
    // The tails switch between four separately painted drawings, with their own
    // rhythm; the scarf clasp, shoulders and boots always use a single anchored pose.
    const breath=cycle(t,[[6,630],[7,520]])
    const time=t%7350
    let f=held??(time<5740?breath:cycle(time-5740,[[0,170],[1,590],[2,400],[1,260],[0,190]]))
    if(f>=6&&!options.calm){
      const tail=cycle(t,flutter)
      const nudge=[0,4,8,0][tail]+(breath===7?1:0)
      paint(images.poses,tail*224,0,92,107,x-112,y-160+nudge)
      // Keep only the fixed part to the right of the shoulder seam.
      paint(images.poses,f*224+92,0,132,176,x-20,y-160)
      paint(images.poses,f*224,113,92,63,x-112,y-47)
    }else pose(0,f,x,y)
    if(options.calm)return
    const tip=[[60,-87],[66,-49],[48,-101],[55,-91],[14,-119],[-54,-89],[60,-89],[60,-88]][f]
    const sx=x+tip[0],sy=y+tip[1]
    const pulse=.5+.5*sin(t/350)
    light(sx,sy,13+9*pulse,'#23cdff',.27+.27*pulse)
    const phase=(t%2800)/2800
    if(phase<.29&&f!==1&&f!==5){
      const u=phase/.29
      fx(4,blend(x+12,sx,u),blend(y-46,sy,u),12+19*sin(PI*u),sin(PI*u),u*1.1)
    }
    for(let i=0;i<4;i++){
      const p=(t/1280+i*.249)%1
      fx(4,sx-13*p+i*4-6,sy-p*24,4+i*1.7,sin(p*PI)*.7)
    }
  }
  function idleFrame(t){
    if(row===1)return cycle(t,[[6,470],[7,360],[0,390],[6,450],[7,470],[6,450],[0,210],[1,540],[2,660],[1,330],[0,300],[6,360],[7,380],[5,340],[0,280]])
    if(row===2)return cycle(t,[[0,155],[4,88],[1,85],[2,132],[3,102],[1,100],[4,100]])
    return cycle(t,[[6,800],[7,790],[6,560],[0,690],[1,490],[2,310],[1,230],[2,450],[1,420],[0,710]])
  }
  function enemy(x,t,force=null,lift=0,opacity=1){
    if(dead||opacity<=0)return
    const f=force??(options.calm?6:idleFrame(t))
    const hover=row===2?(options.calm?23:25-7*cos(TAU*t/762)):0
    const y=283-hover-lift
    pose(row,f,x,y,opacity)
    if(options.calm)return
    const pulse=.55+.3*cos(t/(row===3?265:175))
    if(row===3){
      const at=[[-16,-72],[-16,-83],[-13,-71],[-9,-76],[-20,-55],[-21,-57],[-17,-71],[-17,-70]][f]
      light(x+at[0],y+at[1],30,'#ff710f',pulse*opacity)
      fx(4,x+at[0],y+at[1],28,pulse*opacity)
    }else if(row===2){
      light(x-4,y-29,17,'#9672ff',pulse*opacity)
      fx(4,x-5,y-31,13,pulse*opacity)
    }else{
      const at=[[-41,-26],[-36,-63],[-34,-78],[-30,-17],[-45,-47],[-32,-24],[-37,-35],[-37,-34]][f]
      light(x+at[0],y+at[1],12,'#ff570b',pulse*opacity)
    }
  }
  function dust(x,y,t,speed=1,n=14){
    // Each fragment is launched once and follows a gravity arc.
    if(t<0||t>700)return
    for(let i=0;i<n;i++){
      const u=t/1000,ttl=.31+.36*((i*37%17)/17)
      if(u>=ttl)continue
      const a=i*2.4, v=(65+(i*43)%175)*speed
      const px=x+cos(a)*v*u,py=y+(sin(a)*v-64)*u+275*u*u
      fx(4,px,py,6+(i*7%16),1-u/ttl,a+u)
    }
  }
  function burst(x,y,t,scale=1){
    if(t<0||t>690)return
    const age=t/540
    light(x,y,95*scale,'#ff972b',.7*sat(1-age*2))
    fx(t<48?4:t<143?5:t<260?6:7,x,y,(90+105*ease(age))*scale,1-beat(t,240,475),0,undefined,'source-over')
    dust(x,y,t,scale,23)
  }
  function slash(x,y,t,size=190,angle=0){
    if(t<0||t>390)return
    const u=t/390
    fx(t<55?0:t<145?1:t<243?2:3,x+u*19,y-u*19,size,1-beat(t,230,390),angle,undefined,'source-over')
    light(x,y,76,'#33caff',.5*sin(PI*u))
  }
  function circle(x,y,size,t,a=1){
    fx(8,x,y,size,a,t/550,undefined,'source-over')
    fx(8,x,y,size*.68,a*.65,-t/340)
  }
  function shield(x,y,a,time){
    light(x,y,66,'#0ef6d2',a*.4)
    fx(9,x,y,104+3*cos(time/150),a,0,116,'source-over')
  }
  function stand(t){
    if(title){ ready(112,160,t);return }
    const charging=wind&&!options.calm
    const age=wind?Math.max(0,now-wind.start):0
    const power=charging?ease(age/460):0
    shade(power*(wind?.skill===3?.53:.27))
    shadow(134,52);if(!dead)shadow(499,row===2?32:52)
    if(charging){
      const x=wind.enemy?499:135
      const y=wind.enemy&&row===2?218:235
      const strong=wind.enemy||wind.skill===3
      if(!wind.enemy){
        circle(x,y,strong?178:136,age,power*.87)
        fx(8,x,281,157+10*sin(age/207),power*.85,0,29)
      }
      light(x,y,98,strong?'#ff5d1e':'#0ac4f4',power*.44)
      for(let i=0;i<10;i++){
        const p=(age/970+i/10)%1,a=i*2.4+age/590
        const r=94-84*p
        fx(4,x+r*cos(a),y+sin(a)*r*.65,14,power*sin(PI*p))
      }
    }
    ready(134,283,t,charging&&!wind.enemy?(wind.skill===1||wind.skill===3?5:4):null)
    enemy(499,t,charging&&wind.enemy&&age>180?(row===2?null:3):null)
    if(charging&&wind.enemy&&age>280){
      const [x,y]=[[0,0],[468,254],[482,211],[506,161]][row]
      fx(4,x,y,34+11*sin(age/120),.8,age/415)
    }
    if(wind?.guard)shield(180,235,.9,t)
  }
  function swing(t,event) {
    const {skill:k,rank,contact,damage,ok,down}=event
    const dt=t-contact, tail=1-beat(dt,150,525)
    const y=row===2?207:row===3?218:248
    const strength=ok?1+rank*.12:.66
    const force=down?1-beat(dt,140,470):1
    const recoil=dt>=0&&damage?sin(PI*beat(dt,50,410))*(down?37:17):0
    shade((k===3&&ok?.72:k===1?.43:.26)*tail)
    shadow(499+recoil,46)
    enemy(499+recoil,now-started,dt>=0&&damage?[0,5,3,2][row]:null,0,force)
    if(dt>=0&&damage)light(499,y,100,'#ffcd73',.58*(1-beat(dt,0,153)))
    if(k===2){
      shadow(134,51)
      ready(134,283,t,4)
      shield(180,234,.94,t)
      if(damage){
        const p=beat(t,55,contact)
        if(dt<0)fx(4,blend(205,499,p),blend(233,y,p),57,1,p*PI)
        slash(482,y,dt,124)
      }
    }else if(k===3){
      shadow(134,51)
      ready(134,283,t,dt<0?5:4)
      circle(134,228,175,t,.75*tail)
      if(damage){
        const p=beat(t,0,contact)
        const sigil=tail*(1-beat(dt,-85,60)*.87)
        circle(499,y,205*ease(p*2),t,sigil)
        fx(8,499,281,215,sigil,0,42)
        // Swords gather above the ring, then fall with accelerating spacing.
        for(let i=-1;i<=1;i++){
          const fall=beat(dt,-265-Math.abs(i)*68,-Math.abs(i)*35)
          const height=i===0?247:153
          const cy=blend(32+Math.abs(i)*38,282-height*.42,fall*fall)
          fx(11,499+65*i,cy,height,ease(t/190)*(1-beat(dt,15,145)),0,height,'source-over')
        }
        if(dt>=0){
          slash(473,y,dt-195,210)
          slash(486,y,dt-315,200,PI*.51)
          burst(499,y,dt,1.25)
          fx(6,498,278,295,tail*.78,0,54)
        }
      }else fx(7,145,201,142,tail)
    }else{
      const heavy=k===1,run=beat(t,heavy?190:55,contact-44)
      const fly=heavy?sin(run*PI)*68:sin(run*PI)*8
      const home=ease((dt-240)/300)
      const x=blend(134,heavy?393:369,run*(1-home))
      shadow(x,46)
      if(run>0&&dt<220){
        for(let i=1;i<=3;i++){
          const offset=33*i
          const a=(1-i*.22)*sat(run*3)*(1-beat(dt,0,175))
          const im=images.KaelStride
          paint(im,0,0,108,96,x-offset-54,187-fly,a*.5)
          light(x-offset,226-fly,42,'#13caff',a*.34)
        }
      }
      if(run===0)ready(134,283,t,heavy?5:0)
      else if(run<1||home>0&&home<1){
        if(heavy&&home===0)pose(0,5,x,283-fly)
        else paint(images.KaelStride,0,0,108,96,x-54,187-fly)
      }else if(dt<235){
        paint(images.KaelStrike,0,0,200,77,x-73,206)
      }else ready(x,283,t,0)
      if(heavy){
        slash(478,y,dt+71,192*strength,PI/2)
        burst(491,y,dt,1.06*strength)
        if(t>contact)fx(6,493,279,238,tail,0,48)
      }else{
        burst(490,y,dt,.6*strength)
        slash(476,y,dt+63,173*strength)
        if(rank===2)slash(480,y,dt-66,142,PI*.49)
      }
    }
    if(down)dust(499,y,dt-133,1.4,32)
  }
  function riposte(t,event){
    const {contact,rank,counter,guard,down,heroDown}=event
    const dt=t-contact,parried=rank===2
    const p=beat(t,55,contact),back=ease((dt-153)/306)
    const jump=row===1?sin(PI*p)*48:row===2?sin(p*PI)*78:sin(p*PI)*20
    const x=blend(499,row===3?225:209,p*p*(1-back))
    const heroX=134-(rank===0?15:3)*sin(PI*beat(dt,0,290))
    shade((parried?.49:.27)*(1-beat(dt,195,528)))
    shadow(x,49);shadow(heroX,51)
    const f=row===1?(p===0?3:p<1?4:5):row===2?(p===0?0:5):(p<.85?3:4)
    enemy(x,now-started,back===1?null:f,jump,down?1-beat(dt,380,675):1)
    if(!heroDown||dt<175)ready(heroX,283,t,dt<0||rank>0?4:0)
    else pose(0,0,heroX,283,1-beat(dt,175,470))
    if(row===3)burst(175,272,dt,.97)
    else if(row===1)fx(10,152,224,162,beat(dt,-47,24)*(1-beat(dt,110,295)),0,undefined,'source-over')
    else{
      const q=beat(dt,-212,13)
      light(blend(450,150,q),blend(137,235,q),50,'#a756ff',1-beat(dt,0,197))
      if(dt<0)fx(4,blend(450,150,q),blend(137,235,q),84,1,t/140)
      slash(149,225,dt+66,151,PI*.53)
    }
    if(guard||rank>0)shield(174,231,1-beat(dt,88,265),t)
    if(dt>=0){
      burst(174,232,dt,parried?1:.65)
      if(parried){
        circle(177,227,187,t,1-beat(dt,105,342))
        const point=beat(dt,138,337)
        if(point>0)fx(4,blend(175,450,point),232,110,1-beat(dt,335,420))
        slash(444,221,dt-240,213)
        if(counter)burst(469,222,dt-300,.76)
      }
    }
  }
  function shake(strong){
    if(options.calm)return
    const n=strong?6:3
    host.parentElement.animate([0,-1,.7,-.48,.16,0].map((m,i)=>({
      transform:'translate('+round(n*m)+'px,'+round(n*m*(i%2?1:-1))+'px)'
    })),{duration:strong?235:152})
  }
  function notice(x,y,value,parry=false){
    const tag=document.createElement('div')
    tag.className='hit-text'+(!value?' defended':'')
    tag.textContent=value?'−'+value:parry?'ปัดป้อง!':'ป้องกัน!'
    tag.style.left=x+'%';tag.style.top=y+'%'
    host.append(tag);setTimeout(()=>tag.remove(),660)
  }
  function actionFrame(t,e){
    const {contact,counter,damage,defense,skill,rank}=e
    const dt=t-contact
    if(!e.hit&&dt>=0){
      e.hit=true
      const block=defense&&rank===2
      if(damage||defense){
        sound(block?'parry':skill===3||skill===1||defense&&row===3?'crash':'hit')
        shake(block||rank===2||skill===3||row===3&&defense)
        notice(defense?20:77,defense?42:row===3?34:42,damage,block)
      }
      e.update()
    }
    if(counter&&!e.sent&&dt>=303){
      e.sent=true;sound('swipe');notice(77,38,counter)
    }
    if(options.calm){
      stand(0)
      if(dt>=0&&dt<225)fx(defense?9:4,defense?170:486,229,70,.78)
    }else{
      // Hold contact without pausing the browser clock or the next QTE.
      const hold=skill===3?92:rank===2?66:38
      const visual=t-Math.min(hold,Math.max(0,dt-42))
      if(defense)riposte(visual,e)
      else swing(visual,e)
    }
  }
  function tick(clock){
    if(!canvas||!canvas.isConnected||document.hidden)return
    if(!job&&!travel?.moving&&clock-painted<(options.calm?175:32))return
    painted=clock;now=clock
    ctx.clearRect(0,0,canvas.width,canvas.height)
    if(travel){explore(options.calm?0:now-started);return}
    if(!job){stand(options.calm?0:now-started);return}
    const current=job,t=Math.max(0,now-current.start)
    actionFrame(t,current)
    if(t>=current.duration){
      dead=current.down
      job=null
      current.resolve()
    }
  }
  function play(data,update){
    wind=null
    const contact=options.calm?100:data.defense?(row===3?406:328):[266,447,338,690][data.skill]
    const duration=contact+(options.calm?420:data.defense?802:data.skill===3?924:690)
    sound(data.defense?'rush':['swipe','rush','ward','charge'][data.skill])
    return new Promise(resolve=>{job={...data,contact,duration,update,resolve,start:performance.now()}})
  }
  function charge(enemy,skill,guard){
    wind={enemy,skill,guard,start:performance.now()}
  }
  function walk(actor,moving,first){
    if(!travel)mount('Thorn')
    travel={actor,moving,first}
  }
  function explore(t){
    const {actor,moving,first}=travel
    if(first){
      ctx.save();ctx.translate(130,177);ctx.scale(.52,.52)
      pose(1,idleFrame(t),0,0)
      ctx.restore()
    }
    ctx.save();ctx.translate(round(actor.x),round(actor.y))
    ctx.scale(actor.facingX<0?-.54:.54,.54)
    if(moving){
      const lift=options.calm?0:Math.abs(sin(actor.travelled/10))*7
      paint(images.KaelStride,0,0,108,96,0-54,-96-lift)
    }else ready(0,0,t)
    ctx.restore()
    light(559,112,22,'#30f9ff',.44+.23*sin(t/365))
    fx(4,559,112,26,.62+.3*sin(t/368),t/1322)
    fx(4,315,264,24,.42+.38*cos(t/400),t/750)
    const wave=t%1800/1800
    fx(6,318,73,8+wave*38,.48*sin(wave*PI),0,4+wave*8)
  }
  return {mount,clear,tick,play,charge,walk}
}

