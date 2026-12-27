'use strict';
// Ambient edition distributed with the optional Windows wallpaper.
// Contacts, weather and sprite physics are the same as the local preview.
window.SceneEvents={
 lyricButton(button,on){
  button.textContent=on?'歌词陪伴 · 开':'歌词陪伴 · 关';
  button.setAttribute('aria-pressed',String(on));button.title=on?'关闭歌词陪伴':'开启歌词陪伴';
 },
 bind({models}){
  document.body.dataset.buildEdition='wallpaper';
  const {fish,lyrics}=models;
  return {
   restEligible:eligible=>eligible,
   prepare(){},
   stepFish:(dt,view)=>fish.step(dt,view),
   stepLyrics:dt=>lyrics.step(dt),
   nextLyric(source){
    const enable=!lyrics.enabled||lyrics.source!==source;
    lyrics.setSource(source);lyrics.setEnabled(enable);
   }
  };
 }
};

