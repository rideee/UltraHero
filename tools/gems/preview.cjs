const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { setTimeout: wait } = require('node:timers/promises');
const test = process.argv.includes('--check');
const folder = path.resolve(__dirname, '../../local/gems');
fs.mkdirSync(folder,{recursive:true});
app.setPath('userData',path.join(folder,test?'check-data':'preview-data'));
// The parent terminal may be gone by the time Electron captures a frame.
function log(message){
  try { fs.appendFileSync(path.join(folder,'preview.log'),String(message)+'\n'); }
  catch { /* A logging failure must never interrupt the preview. */ }
}
app.on('window-all-closed',()=>app.quit());
app.whenReady().then(async()=>{
  const win = new BrowserWindow({width:1280,height:720,useContentSize:true,show:!test,
    autoHideMenuBar:true,backgroundColor:'#070915',webPreferences:{backgroundThrottling:false}});
  const page = win.webContents;
  const errors = [];
  page.on('console-message',msg=>{
    if(msg.level==='error'){errors.push(msg.message); log(msg.message);}
  });
  await win.loadURL('http://127.0.0.1:5187/tools/gems/');
  if(!test) return;
  const js = code=>page.executeJavaScript(code);
  for(let i=0;i<80;i++){
    if(await js('document.body.dataset.ready')) break;
    await wait(150);
  }
  if(!await js('document.body.dataset.ready')) throw Error(await js('document.body.innerText'));
  const presets=await js("Array.from(document.querySelector('#sparks').options, o=>o.value).filter(Boolean)");
  const tracks=await js("Array.from(document.querySelector('#track').options, o=>o.value).filter(Boolean)");
  if(tracks.length<20) throw Error('Missing track options');
  if(presets.length<16) throw Error('Missing spark options');
  await js("document.querySelector('#sample').click()");
  for(let i=0;i<Math.max(presets.length,tracks.length);i++){
    const id=presets[i]??'default', track=tracks[i]??'default';
    await js(`document.querySelector('#sparks').value=${JSON.stringify(id)};document.querySelector('#track').value=${JSON.stringify(track)}`);
    await js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
    const data=await js('({...document.body.dataset})');
    if(data.sparks!==id || data.particles!==(id==='default'?'15':'66')) throw Error('Preset: '+id);
    if(data.track!==track) throw Error('Track: '+track);
    const moving=true;
    if(Boolean(Number(data.scroll))!==moving) throw Error('Scroll: '+track);
  }
  for (const m of [2,3,4,1]) {
    await js(`document.querySelector('#combo').value='${m}'`);
    for (let frame=0;frame<60;frame++) {
      if (Math.abs(Number(await js('document.body.dataset.charge'))-(m-1)/3)<.03) break;
      if (frame===59) throw Error('Combo: '+m);
      await wait(60);
    }
  }
  log('Tracks: '+tracks.join(', '));
  log('Spark presets: '+presets.join(', '));
  await js("document.querySelector('#sparks').value='';document.querySelector('#track').value=''");
  const styles={21.44:'trackGrid',22.19:'trackIce',0.38:'trackForest',0.16:'trackWood',15.10:'trackSpace',15.8:'trackCrt',12.67:'trackLava',8.05:'trackGold',15.51:'trackWaves',22.4:'trackCheck',2.7:'default',10.58:'trackNeon',10.82:'trackNeon'};
  for(const [w,h,t] of [[1280,720,21.43],[1280,720,21.44],[1280,720,22.19],[1280,720,.38],[1280,720,.16],[1280,720,15.10],[1280,720,15.8],[1280,720,12.67],[1280,720,8.05],[1600,450,15.51],[960,720,22.4],[1280,720,2.7],[1280,720,10.58],[1280,720,10.82]]){
    if(t===21.43) await js(`new BroadcastChannel('uh-preview-ultra').postMessage({theme:{fill:0x3fa9ff,light:0x8ff0ff},sparks:'sparksRainbow',track:'trackOcean'})`);
    else await js(`document.querySelector('#track').value=${JSON.stringify(styles[t])}`);
    if(t===10.82) await js("document.querySelector('#power').click()");
    if(t===21.44) await js("document.querySelector('#sparks').value='sparksBolts'");
    if(t===.38 || t===.16) await js("document.querySelector('#hit').click()");
    if(t===10.82) await js(`new BroadcastChannel('uh-preview-ultra').postMessage({theme:{fill:0xf0a91f,light:0xffe58a}})`);
    win.setContentSize(w,h);
    await js(`document.querySelector('#seek').value=${t}; document.querySelector('#seek').dispatchEvent(new Event('input'))`);
    await js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))');
    await wait(250);
    const pic = await page.capturePage();
    if(await js('document.body.dataset.track')!==(styles[t]??'trackOcean')) throw Error('Profile track');
    log([w,h,t,await js('document.querySelector("#kind").textContent')]);
    if(t===21.43 || t===21.44){
      const {sparks,particles}=await js('({...document.body.dataset})');
      if(sparks!==(t===21.43?'sparksRainbow':'sparksBolts') || Number(particles)!==66) throw Error('Sparks: '+sparks+' / '+particles);
    }
    if(t===.38 && await js('Number(document.body.dataset.particles)')) throw Error('Miss emitted particles');
    if(t===10.58 || t===10.82){
      const actual=await js('document.body.dataset.whammyColor');
      if(actual!==(t===10.58?'3fa9ff':'f0a91f')) throw Error('Whammy: '+actual);
    }
    if(pic.isEmpty()) throw Error('Empty frame');
    fs.writeFileSync(path.join(folder,'track-'+t+'.png'),pic.resize({width:960}).toPNG());
  }
  await js("document.querySelector('#wave').click(); document.querySelector('#hit').click(); document.querySelector('#play').click()");
  await js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  if(!await js("Number(document.querySelector('#seek').value)>10.82 && document.querySelectorAll('[aria-pressed=false]').length===2")) throw Error('Playback');
  log('Finished, errors: '+errors.length);
  app.exit(errors.length?1:0);
}).catch(e=>{log(e.stack);app.exit(1);});
