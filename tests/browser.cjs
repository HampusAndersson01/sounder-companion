const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
  const root=path.join(__dirname,'..','public');
  const server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const f=path.join(root,pathname==='/'?'index.html':pathname.replace(/^\//,''));
    if(!f.startsWith(root)||!fs.existsSync(f)){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':mime[path.extname(f)]||'text/plain'});res.end(fs.readFileSync(f))
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch({...(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
    const origin='http://127.0.0.1:'+server.address().port;
    const external=[];
    const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,locale:'sv-SE'});
    await context.route('**/*',route=>{if(!route.request().url().startsWith(origin)){external.push(route.request().url());route.abort()}else route.continue()});
    const page=await context.newPage();
    const switchLanguage=async(name)=>{
      await page.locator('#language-trigger').click();
      assert.equal(await page.locator('#language-trigger').getAttribute('aria-expanded'),'true');
      await page.getByRole('button',{name,exact:true}).click();
      assert.equal(await page.locator('#language-trigger').getAttribute('aria-expanded'),'false');
    };
    await page.goto(origin);
    const ctaBefore=await page.locator('#home .primary').boundingBox();
    await page.locator('#language-trigger').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator('#language-options').isVisible(),true);
    assert.deepEqual(await page.locator('#home .primary').boundingBox(),ctaBefore);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#language-options').isVisible(),false);
    assert.equal(await page.locator('#language-trigger').evaluate(el=>el===document.activeElement),true);
    await page.locator('#language-trigger').click();
    await page.locator('#home-title').click();
    assert.equal(await page.locator('#language-options').isVisible(),false);
    assert.equal(await page.locator('html').getAttribute('lang'),'sv');
    await switchLanguage('English');
    await page.getByRole('heading',{name:'Scan a card'}).waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('#current-flag').getAttribute('href'),'#flag-en');
    await page.reload();
    await page.getByRole('heading',{name:'Scan a card'}).waitFor();
    await page.getByRole('button',{name:'Use a link instead'}).click();
    await page.getByLabel('Card link').fill('https://evil.example/v/ftfoy');
    await page.getByRole('button',{name:'Check link'}).click();
    await page.getByText('Enter a valid HTTPS link',{exact:false}).waitFor();
    await switchLanguage('Svenska');
    await page.getByText('Ange en giltig HTTPS-länk',{exact:false}).waitFor();
    assert.equal(await page.getByLabel('Länk till kortet').inputValue(),'https://evil.example/v/ftfoy');
    await page.locator('#manual .top button').click();
    
    await page.getByRole('button',{name:'Använd en länk i stället'}).click();
    await page.getByLabel('Länk till kortet').fill('https://evil.example/v/ftfoy');
    await page.getByRole('button',{name:'Kontrollera länk'}).click();
    await page.getByText('Ange en giltig HTTPS-länk',{exact:false}).waitFor();
    await page.getByLabel('Länk till kortet').fill('https://game.sounder.se/v/ftfoy?utm_source=x');
    await page.getByRole('button',{name:'Kontrollera länk'}).click();
    await page.getByText('Dags att gissa').waitFor();
    assert.equal(await page.locator('#open-card').getAttribute('href'),'https://game.sounder.se/v/ftfoy');
    assert.equal(await page.locator('iframe,audio').count(),0);
    await page.getByRole('button',{name:'Till startsidan'}).click();
    await page.locator('#photo-input').setInputFiles(path.join(__dirname,'fixtures','blank.png'));
    await page.getByText('Ingen giltig Sounder-kod',{exact:false}).waitFor();
    await page.locator('#invalid [data-action=home]').click();
    await page.locator('#photo-input').setInputFiles(path.join(__dirname,'fixtures','card.png'));
    await page.getByText('Dags att gissa').waitFor();
    assert.equal(await page.locator('#open-card').getAttribute('href'),'https://game.sounder.se/v/ftfoy');
    await page.getByRole('button',{name:'Skanna nästa kort'}).click();
    await page.locator('#denied').waitFor();
    await switchLanguage('English');
    assert.match(await page.locator('#denied-status').textContent(),/camera/i);
    await switchLanguage('Svenska');
    assert.match(await page.locator('#denied-status').textContent(),/Kameran|kamera/);
    await page.locator('#denied [data-action=home]').click();
    for(const [w,h] of [[320,568],[360,800],[390,844],[768,1024],[1440,900]]){
      await page.setViewportSize({width:w,height:h});
      const result=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,cta:document.querySelector('#home button.primary').getBoundingClientRect().bottom}));
      assert.equal(result.scroll,result.w,w+' horizontal scroll');
      assert.ok(result.cta<=h,w+' CTA below fold '+result.cta);
    }
    await switchLanguage('English');
    for(const [w,h] of [[320,568],[360,800],[390,844],[768,1024],[1440,900]]){
      await page.setViewportSize({width:w,height:h});
      const result=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,cta:document.querySelector('#home button.primary').getBoundingClientRect().bottom}));
      assert.equal(result.scroll,result.w,w+' English horizontal scroll');
      assert.ok(result.cta<=h,w+' English CTA below fold '+result.cta);
    }
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:'/tmp/sounder-mobile.png',fullPage:true});
    await page.setViewportSize({width:1440,height:900});
    await page.screenshot({path:'/tmp/sounder-desktop.png',fullPage:true});
    assert.deepEqual(external,[]);
    console.log('PASS: manual valid/invalid URLs; actual local QR photo decoding; invalid photo; camera unavailable path; reset; 5 viewports; no external requests or embedded audio');
  }finally{if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
