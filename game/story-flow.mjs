// Deliberately page-local: a fresh document starts the stories again.
export class StoryFlow {
  constructor(stories){this.stories=stories;this.seen=new Set();this.active=null;}
  beginFor(mode,level){
    if(this.active)return true;
    if(mode!=='story'&&mode!=='ending')return false;
    const id=mode==='ending'?3:!this.seen.has(0)?0:level;
    if(this.seen.has(id))return false;
    this.seen.add(id);this.active={id,index:0};return true;
  }
  get story(){return this.active?this.stories[this.active.id]:null;}
  get card(){return this.active?this.story.cards[this.active.index]:null;}
  get isLast(){return !!this.active&&this.active.index===this.story.cards.length-1;}
  next(){if(!this.active)return false;if(this.isLast)return false;this.active.index++;return true;}
  back(){if(this.active&&this.active.index>0){this.active.index--;return true;}return false;}
  finish(){const id=this.active?.id;this.active=null;return id;}
}
