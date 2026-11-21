export const WORLD = { width: 1800, height: 1300 };
export const STATION = { x: 250, y: 1020, radius: 108 };
export const DRONE_WORLD = { width: 1100, height: 12400 };
export const DRONE_LAUNCH = { x: 550, y: 12000 };
export const DRONE_STATION = { x: 550, y: 400, radius: 88 };
export const FINAL_WORLD = { width: 1100, height: 23000 };
export const FINAL_LAUNCH = { x: 550, y: 22600 };
export const FINAL_STATION = { x: 550, y: 400, radius: 108 };
export const ELECTRIC_ARRIVAL = 8;
export const ELECTRIC_RELIEF_TIME = 105;
export const ENEMY_ARRIVAL = 15;
export const FOUR_SHOT_TIME = 90;
export const MISSIONS = [
  { title:'First contact', subtitle:'Collect three samples', speed:179.4, capacity:3, kind:'sample',
    items:[[460,800],[920,520],[1350,880]], traps:[[730,870],[1130,760],[490,520],[1050,350],[1480,590],[760,1100]],
    story:'Signal has reached an ancient Martian basin. Collect three soil samples and bring them to the Earth service station. Your rover drives forward automatically. The rover is 30% faster, with more rocks and pulling sand. Hold Down or S to brake before turning.',
    lesson:'Drive over steady green canisters to collect them automatically. False signals flicker over pulling sand. Brake and steer away from its outer ripples before it drags you in. Once all three samples are secured, press Enter at the cyan service station.' },
  { title:'Recovery flight', subtitle:'Land at three supply pads, then deliver', speed:180, capacity:3, kind:'upgrade',
    items:[[430,9000],[670,5300],[440,1700]], traps:[],
    story:'Earth’s storage delivery has crash-landed along a long Martian corridor. Pilot the recovery drone to retrieve two storage units and one toolkit, then land at the Earth service station. Aim to finish the shorter route in about 1:30, including recovery stops. Dodge the dense opening pillars; fewer pillars farther along become cover from enemy fire.',
    lesson:'A/D or Left/Right steer. Hold S or Down to hover. Press Enter over a marked pad to land and collect; press Enter again to take off. An unknown drone arrives after 15 seconds. Tall pillars block your flight and enemy bullets. Watch the red aiming line; dodge or shelter behind a pillar. Each new recovery pad gives a brief landing shield. From 1:30, the rival fires four shots per burst.' },
  { title:'The final run', subtitle:'Collect five samples · survive the electric pursuit', speed:252, capacity:5, kind:'sample',
    items:[[320,18800],[770,14800],[340,10700],[730,6700],[430,2500]], traps:[],
    story:'The storage upgrade is installed. Signal returns as the reinforced MK II rover: eight wheels, five sample slots, and the mission’s highest speed. Drive the final Martian corridor, collect five samples automatically, and deliver them at the Earth service station. Aim for a two-minute run.',
    lesson:'Steer with A/D or Left/Right; brake with S or Down. Dodge rocks, pulling sand and marked electric rings. The hunter slows its attack frequency during the final 15 seconds. Three heart zones restore +1 heart each, up to five, only on the first pass. Their brief shield stops the hunter while you collect. Enter at the Earth station delivers all five samples.' }
];
export function seeded(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function segmentHit(a,b,c,r){const dx=b.x-a.x,dy=b.y-a.y,ox=a.x-c.x,oy=a.y-c.y,A=dx*dx+dy*dy,C=ox*ox+oy*oy-r*r;if(C<=0)return 0;if(!A)return Infinity;const B=2*(ox*dx+oy*dy),D=B*B-4*A*C;if(D<0)return Infinity;const t=(-B-Math.sqrt(D))/(2*A);return t>=0&&t<=1?t:Infinity;}
export class SignalGame {
  constructor(){this.totalDelivered=0;this.totalHits=0;this.load(0);}
  get isDrone(){return this.level===1;}
  get isFinal(){return this.level===2;}
  get isCorridor(){return this.level>0;}
  load(level){
    if(!Number.isInteger(level)||!MISSIONS[level])throw new RangeError('Unknown mission');
    this.level=level;this.mission=MISSIONS[level];this.world=this.isFinal?FINAL_WORLD:this.isDrone?DRONE_WORLD:WORLD;this.station=this.isFinal?FINAL_STATION:this.isDrone?DRONE_STATION:STATION;this.launch=this.isFinal?FINAL_LAUNCH:this.isDrone?DRONE_LAUNCH:STATION;
    this.lives=5;this.elapsed=0;this.flightTime=0;this.cargo=[];this.cooldown=0;this.stun=0;this.shield=0;this.transition=0;this.landingTarget=null;
    this.flightState=this.isDrone?'airborne':'ground';this.altitude=this.isDrone?1:0;this.message='';this.messageTime=0;this.pickupSerial=0;this.sandPull=0;this.sandWarning=0;this.coverFlash=null;this.pillars=[];this.heartPickups=0;this.heartsRestored=0;this.furthestY=this.launch.y;this.heartZones=this.isFinal?[{id:0,x:770,y:14800,r:115,collected:false,passed:false,activated:false,shieldRemaining:0},{id:1,x:340,y:10700,r:115,collected:false,passed:false,activated:false,shieldRemaining:0},{id:2,x:730,y:6700,r:115,collected:false,passed:false,activated:false,shieldRemaining:0}]:[];
    this.rover={x:this.launch.x,y:this.launch.y,angle:-Math.PI/2,speed:0};this.safe={...this.rover};
    this.items=this.mission.items.map(([x,y],i)=>({x,y,id:i,collected:false,shieldUsed:false,type:this.isDrone?(i===2?'toolkit':'storage'):'sample'}));
    this.traps=this.mission.traps.map(([x,y],i)=>({x,y,r:42+i%2*7}));
    this.enemy={active:false,x:this.world.width-76,y:this.launch.y-280,warning:0,shotTimer:1.2,target:null};this.projectiles=[];this.shotsFired=0;this.electric={active:false,x:550,y:this.launch.y-300,warning:0,timer:1.6,target:null,flash:0,relief:false,strikes:0};
    const random=seeded(300+level*19);this.rocks=[];
    if(this.isFinal){
      for(let i=0,y=this.launch.y-800;y>1000;y-=650,i++){
        for(let lane=0;lane<3;lane++){if(lane===i%3)continue;const r={x:[260,550,840][lane]+(random()-.5)*75,y:y+(random()-.5)*90,r:24+random()*14,rotation:random()*6.28,shape:random()};if([this.station,...this.items].every(p=>distance(p,r)>200))this.rocks.push(r);}
      }
      for(let i=0,y=this.launch.y-1200;y>1000;y-=1600,i++){const t={x:[660,360,760,460][i%4],y,r:48+i%2*6};if(this.items.every(p=>distance(p,t)>280)&&this.rocks.every(r=>distance(t,r)>r.r+t.r+30))this.traps.push(t);}
    }else if(this.isDrone){
      for(let y=180;y<this.world.height-180;y+=125){for(const side of [0,1])this.rocks.push({x:side?this.world.width-35-random()*60:35+random()*60,y:y+random()*55,r:25+random()*28,rotation:random()*6.28,shape:random()});}
      for(let y=700;y<this.world.height-500;y+=800){const r={x:180+random()*740,y,r:16+random()*17,rotation:random()*6.28,shape:random()};if(this.items.every(i=>distance(i,r)>150))this.rocks.push(r);}
      const earlyX=[550,760,330,610,400,710,490];
      for(let i=0;i<earlyX.length;i++)this.pillars.push({x:earlyX[i],y:this.launch.y-400-i*350,r:44+i%3*5,rotation:i*.7,shape:.3});
      for(let i=0,y=this.launch.y-3200;y>900;y-=1550,i++)this.pillars.push({x:[600,390,730,510][i%4],y,r:49+i%2*7,rotation:i*.8,shape:.6});
    }else{
      let attempts=0;while(this.rocks.length<(level===0?44:26+level*4)&&attempts++<2000){const r={x:85+random()*1630,y:85+random()*1130,r:18+random()*21,rotation:random()*6.28,shape:random()};if([STATION,...this.items,...this.traps].every(p=>distance(p,r)>(p===STATION?215:level===0?(this.traps.includes(p)?95:115):145))&&this.rocks.every(p=>distance(p,r)>(level===0?94:110)))this.rocks.push(r);}
    }
    if(this.isFinal){this.rocks=this.rocks.filter(r=>this.heartZones.every(z=>distance(r,z)>z.r+r.r+65));this.traps=this.traps.filter(t=>this.heartZones.every(z=>distance(t,z)>z.r+t.r+110));}
    this.mode='story';this.event={type:'story',level};
  }
  start(){if(this.mode==='story'||this.mode==='paused'){this.mode='playing';this.event=null;}}
  pause(){if(this.mode==='playing'){this.mode='paused';this.rover.speed=0;this.event={type:'pause'};}}
  notify(text,duration=3){this.message=text;this.messageTime=duration;}
  get nearStation(){return distance(this.rover,this.station)<this.station.radius;}
  get required(){return this.items.length;}
  get complete(){return this.cargo.length===this.required;}
  get routeProgress(){return this.isCorridor?clamp((this.launch.y-this.rover.y)/(this.launch.y-this.station.y),0,1):0;}
  get nearbyPad(){return this.items.find(i=>distance(this.rover,i)<76)||(this.nearStation?this.station:null);}
  collect(item){if(item.collected||this.cargo.length>=this.mission.capacity)return false;item.collected=true;this.cargo.push(item);this.pickupSerial++;this.notify(item.type==='toolkit'?'Toolkit secured. Press Enter to take off.':item.type==='storage'?'Storage unit secured. Press Enter to take off.':`Sample ${this.cargo.length} secured.`,3);return true;}
  action(){
    if(this.mode!=='playing')return false;
    if(!this.isDrone)return this.deliver();
    if(this.stun>0||this.flightState==='landing'||this.flightState==='takingOff')return false;
    if(this.flightState==='landed'){this.flightState='takingOff';this.transition=.6;this.notify('Taking off. Auto flight will resume.',1.5);return true;}
    const pad=this.nearbyPad;if(!pad){this.notify('Fly over a marked landing pad, then press Enter.');return false;}
    this.landingTarget=pad;this.flightState='landing';this.transition=.75;this.rover.speed=0;
    // A short landing assist centres the drone; it never moves it along the route.
    this.rover.x=pad.x;
    if(pad!==this.station&&!pad.shieldUsed&&!pad.collected){pad.shieldUsed=true;this.shield=3;}
    this.notify('Landing. Hold position for cargo transfer.',1.5);return true;
  }
  update(dt,input={}){
    if(this.mode!=='playing')return;dt=clamp(dt,0,.05);this.elapsed+=dt;this.cooldown=Math.max(0,this.cooldown-dt);this.shield=Math.max(0,this.shield-dt);this.messageTime=Math.max(0,this.messageTime-dt);
    if(input.deliver)this.action();
    if(this.mode!=='playing')return;
    if(this.isDrone){this.updateDrone(dt,input);return;}
    this.updateGround(dt,input);
    if(this.isFinal&&this.mode==='playing'){this.updateHeartZones(dt);this.updateElectric(dt);}
  }
  updateGround(dt,input){
    if(this.stun>0){this.stun=Math.max(0,this.stun-dt);this.rover.speed=0;return;}
    this.move(dt,input);
    if(!this.isDrone)this.pullSand(dt,input);
    const trap=this.traps.find(t=>distance(this.rover,t)<t.r+12),rock=this.rocks.find(r=>distance(this.rover,r)<r.r+18);
    if(trap||rock){if(this.cooldown<=0)this.damage(trap?'False signal. Unstable sand!':'Rock impact.');else{this.rover.x=this.before.x;this.rover.y=this.before.y;this.rover.speed=0;}return;}
    if(this.traps.every(t=>distance(this.rover,t)>t.r+125)&&this.rocks.every(r=>distance(this.rover,r)>r.r+75))this.safe={...this.rover};
    for(const item of this.items)if(!item.collected&&distance(this.rover,item)<37)this.collect(item);
  }
  pullSand(dt,input){
    this.sandPull=0;this.sandWarning=Math.max(0,this.sandWarning-dt);
    for(const t of this.traps){const d=distance(this.rover,t),outer=t.r+105;if(d>=outer||d<.01)continue;const strength=clamp((outer-d)/105,0,1);this.sandPull=Math.max(this.sandPull,strength);const pull=(this.isFinal?105:78)*strength*(input.brake?.35:1)*dt;this.rover.x+=(t.x-this.rover.x)/d*pull;this.rover.y+=(t.y-this.rover.y)/d*pull;this.rover.speed*=1-.25*strength*dt;}
    if(this.sandPull>.2&&this.sandWarning===0&&this.cooldown===0){this.notify('Sand is pulling! Brake, turn, and escape the ripples.',2);this.sandWarning=4;}
  }
  shotBlocker(a,b){let closest=null;for(const pillar of this.pillars){const t=segmentHit(a,b,pillar,pillar.r);if(Number.isFinite(t)&&(!closest||t<closest.t))closest={pillar,t,point:{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}};}return closest;}
  get inCover(){return this.isDrone&&this.enemy.active&&!!this.shotBlocker(this.enemy,this.rover);}
  move(dt,input){
    const r=this.rover;r.angle+=((input.right?1:0)-(input.left?1:0))*2.3*dt;const target=input.brake?0:this.mission.speed;r.speed+=clamp(target-r.speed,-600*dt,240*dt);this.before={...r};r.x+=Math.cos(r.angle)*r.speed*dt;r.y+=Math.sin(r.angle)*r.speed*dt;
    const m=this.isCorridor?130:45;if(r.x<m||r.x>this.world.width-m||r.y<45||r.y>this.world.height-45){r.x=clamp(r.x,m,this.world.width-m);r.y=clamp(r.y,45,this.world.height-45);r.speed=0;this.notify(this.isCorridor?'Corridor edge. Steer back into the flight lane.':'Basin boundary. Turn back toward the mission.',1.5);}
  }
  updateDrone(dt,input){
    if(this.stun>0){this.stun=Math.max(0,this.stun-dt);this.rover.speed=0;}
    else if(this.flightState==='landing'||this.flightState==='takingOff'){
      this.transition=Math.max(0,this.transition-dt);
      this.altitude=this.flightState==='landing'?this.transition/.75:1-this.transition/.6;
      if(this.transition===0){if(this.flightState==='landing'){this.flightState='landed';this.altitude=0;if(this.landingTarget===this.station){if(this.deliver())return;}else this.collect(this.landingTarget);}else{this.flightState='airborne';this.altitude=1;}}
    }else if(this.flightState==='airborne'){
      this.flightTime+=dt;this.move(dt,input);
      const pillar=this.pillars.find(p=>distance(this.rover,p)<p.r+24);
      if(pillar){const dx=this.rover.x-pillar.x,dy=this.rover.y-pillar.y,d=Math.hypot(dx,dy)||1,nx=d===1&&dx===0?0:dx/d,ny=d===1&&dy===0?1:dy/d;this.rover.x=pillar.x+nx*(pillar.r+25);this.rover.y=pillar.y+ny*(pillar.r+25);this.rover.speed=0;if(this.cooldown<=0&&this.shield<=0){this.damage('Rock column impact.');this.rover.angle=Math.atan2(ny,nx);}}
    }else this.rover.speed=0;
    if(this.coverFlash){this.coverFlash.life-=dt;if(this.coverFlash.life<=0)this.coverFlash=null;}
    this.updateEnemy(dt);
  }
  updateEnemy(dt){
    const e=this.enemy;
    if(this.elapsed+1e-8>=ENEMY_ARRIVAL&&!e.active){e.active=true;this.notify('Unknown drone detected. Red aiming line means incoming fire!',4);}
    if(!e.active)return;
    e.x=this.world.width-76;e.y=clamp(this.rover.y-240+Math.sin((this.elapsed-ENEMY_ARRIVAL)*.65)*170,130,this.world.height-130);
    if(e.warning>0){e.warning=Math.max(0,e.warning-dt);if(e.warning===0){const a=Math.atan2(e.target.y-e.y,e.target.x-e.x);const spreads=this.elapsed+1e-8>=FOUR_SHOT_TIME?[-.1275,-.0425,.0425,.1275]:[-.085,0,.085];for(const spread of spreads)this.projectiles.push({x:e.x,y:e.y,vx:Math.cos(a+spread)*240,vy:Math.sin(a+spread)*240,life:6});this.shotsFired+=spreads.length;e.shotTimer=3.8;}}
    else{e.shotTimer-=dt;if(e.shotTimer<=0){e.warning=.8;const lead=clamp(.8+distance(this.rover,e)/240,.8,3);e.target={x:clamp(this.rover.x+Math.cos(this.rover.angle)*this.rover.speed*lead,130,this.world.width-130),y:this.rover.y+Math.sin(this.rover.angle)*this.rover.speed*lead};}}
    this.projectiles=this.projectiles.filter(p=>{
      const before={x:p.x,y:p.y};p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
      const block=this.shotBlocker(before,p),hit=segmentHit(before,p,this.rover,24);
      if(block&&block.t<=hit){this.coverFlash={...block.point,life:.22};return false;}
      if(Number.isFinite(hit)){if(this.cooldown<=0&&this.shield<=0)this.damage('Rival drone hit.');return false;}
      return p.life>0&&p.x>30&&p.x<this.world.width-30&&p.y>0&&p.y<this.world.height;
    });
  }
  get activeHeartZone(){return this.isFinal?this.heartZones.find(z=>z.shieldRemaining>0&&distance(this.rover,z)<z.r):undefined;}
  updateHeartZones(dt){
    this.furthestY=Math.min(this.furthestY,this.rover.y);
    for(const z of this.heartZones){
      z.shieldRemaining=Math.max(0,z.shieldRemaining-dt);
      const inside=distance(this.rover,z)<z.r;
      if(!inside)z.shieldRemaining=0;
      if(!z.passed&&this.furthestY<z.y-z.r){z.passed=true;z.shieldRemaining=0;if(!z.collected)this.notify('Heart zone passed. This heart can no longer be collected.',2);}
      if(z.passed)continue;
      if(inside&&!z.activated&&!z.collected){
        z.activated=true;z.shieldRemaining=3;
        this.electric.warning=0;this.electric.target=null;this.electric.flash=0;this.electric.timer=Math.max(this.electric.timer,1.2);
        this.notify('Heart zone. Drone holding fire — drive over the heart to restore +1.',2);
      }
      if(!z.collected&&inside&&distance(this.rover,z)<45){
        z.collected=true;z.shieldRemaining=Math.max(z.shieldRemaining,2);this.electric.warning=0;this.electric.target=null;this.electric.flash=0;this.electric.timer=Math.max(this.electric.timer,1.2);this.heartPickups++;const before=this.lives;this.lives=Math.min(5,this.lives+1);this.heartsRestored+=this.lives-before;
        this.notify(before<5?`+1 heart recovered. ${this.lives}/5 hearts. Drone holding fire during the shield.`:'Hearts already full. Heart zone used; drone holding fire during the shield.',2.5);
      }
    }
  }
  updateElectric(dt){
    const e=this.electric;e.flash=Math.max(0,e.flash-dt);
    if(!e.active&&this.elapsed+1e-8>=ELECTRIC_ARRIVAL){e.active=true;this.notify('Hunter drone detected. Leave the marked ring before the electric strike!',3);}
    if(!e.active)return;
    e.x=clamp(this.rover.x+Math.sin(this.elapsed*.7)*210,180,this.world.width-180);e.y=clamp(this.rover.y-330,150,this.world.height-150);
    if(!e.relief&&this.elapsed+1e-8>=ELECTRIC_RELIEF_TIME){e.relief=true;e.timer=Math.max(e.timer,2.4);this.notify('Final stretch. Hunter recharge slowing — keep moving!',2.5);}
    if(this.activeHeartZone){e.warning=0;e.target=null;e.flash=0;e.timer=Math.max(e.timer,1.2);return;}
    if(e.warning>0){
      e.warning=Math.max(0,e.warning-dt);
      if(e.warning===0){e.flash=.25;e.strikes++;e.timer=e.relief?4.5:3.5;if(distance(this.rover,e.target)<e.target.r+22&&this.cooldown<=0)this.damage('Electric capture.');}
    }else{
      e.timer-=dt;
      if(e.timer<=0){const windup=this.rover.speed<120?1.35:.95;e.warning=windup;e.target={x:clamp(this.rover.x+Math.cos(this.rover.angle)*this.rover.speed*(windup+.05),145,this.world.width-145),y:clamp(this.rover.y+Math.sin(this.rover.angle)*this.rover.speed*(windup+.05),90,this.world.height-90),r:72,duration:windup};}
    }
  }
  damage(reason){
    if(this.mode!=='playing'||this.cooldown>0||this.shield>0)return false;
    this.sandPull=0;this.lives--;this.totalHits++;this.cooldown=2;this.stun=this.isFinal?1.05:.8;this.notify(`${reason} One life lost. Cargo retained.`,3.5);
    if(this.lives<=0){this.mode='gameover';this.rover.speed=0;this.event={type:'gameover'};return true;}
    if(this.isDrone){this.rover.angle=-Math.PI/2;this.rover.speed=0;this.flightState='airborne';this.altitude=1;this.transition=0;this.landingTarget=null;this.enemy.shotTimer=Math.max(this.enemy.shotTimer,2);}
    else this.rover={...this.safe,angle:this.isFinal?-Math.PI/2:this.safe.angle+Math.PI,speed:0};return true;
  }
  deliver(){
    if(this.mode!=='playing')return false;
    if(!this.nearStation){this.notify('Bring the cargo to the cyan service station, then press Enter.');return false;}
    if(!this.complete){this.notify(`Collect all ${this.required} mission items before delivery. ${this.cargo.length}/${this.required} secured.`);return false;}
    if(this.isDrone&&this.flightState!=='landed'){this.notify('Press Enter to land at the Earth service station.');return false;}
    this.totalDelivered+=this.cargo.length;this.mode=this.level===2?'ending':'complete';this.rover.speed=0;this.event={type:this.mode};return true;
  }
  next(){if(this.mode==='complete'&&this.level<2)this.load(this.level+1);}
  retry(){if(this.mode==='gameover')this.load(this.level);}
  restart(){this.totalDelivered=0;this.totalHits=0;this.load(0);}
}
