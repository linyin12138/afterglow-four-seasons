'use strict';
class MobileViewCycle {constructor(){this.state='portrait';}next(){return this.state={portrait:'four-seasons','four-seasons':'landscape-single','landscape-single':'portrait'}[this.state];}}
if(typeof module!=='undefined')module.exports={MobileViewCycle};else window.MobileViewCycle=MobileViewCycle;
