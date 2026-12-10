const fs=require('fs'),path=require('path');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:390,height:884},deviceScaleFactor:1});
 const measures={};
 for(const file of fs.readdirSync(__dirname).filter(x=>x.endsWith('.html'))){
  await page.goto('file:///'+path.join(__dirname,file).replaceAll('\\','/'));
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(__dirname,file.replace('.html','.png')),fullPage:true});
  measures[file.replace('.html','')]=await page.evaluate(()=>[...document.querySelectorAll('header,main,section,article,h1,h2,h3,nav,input,textarea,button')].map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {tag:el.tagName,id:el.id,text:el.innerText?.trim().slice(0,90),x:r.x,y:r.y,w:r.width,h:r.height,bg:s.backgroundColor,color:s.color,radius:s.borderRadius,padding:s.padding,font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,line:s.lineHeight,gap:s.gap};}));
 }
 fs.writeFileSync(path.join(__dirname,'measurements.json'),JSON.stringify(measures,null,2));
 await browser.close();console.log('Rendered '+Object.keys(measures).length+' reference pages');
})();
