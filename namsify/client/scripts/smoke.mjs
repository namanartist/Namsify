import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 const page=await browser.newPage({viewport,serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const track={id:'test-track',title:'Regression test track',user:{name:'Test artist'},duration:120,genre:'Electronic',is_streamable:true};
 await page.route('https://api.audius.co/**',r=>r.fulfill({json:{data:[track]},headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://archive.org/**',r=>r.fulfill({json:{response:{docs:[]}},headers:{'access-control-allow-origin':'*'}}));
 await page.route('https://musicbrainz.org/**',r=>r.fulfill({json:{recordings:[]},headers:{'access-control-allow-origin':'*'}}));
 await page.goto(process.env.SMOKE_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:/Good morning|Good afternoon|Good evening/}).waitFor();await page.getByRole('heading',{name:'Regression test track'}).waitFor();
 await page.getByRole('button',{name:'Profile and settings'}).click();await page.getByRole('heading',{name:'Settings.'}).waitFor();
 await page.locator('.ns-global-search').click();await page.getByRole('textbox',{name:'Search music'}).fill('Regression test track');await page.getByText('1 results for', {exact:false}).waitFor();
 await page.getByRole('button',{name:'Like',exact:true}).first().click();
 await page.locator(viewport.width<650?'.ns-mobile-nav':'.ns-sidebar nav').getByRole('button',{name:'Library',exact:true}).click();await page.getByRole('button',{name:/Liked songs/}).click();await page.locator('.ns-track').getByText('Regression test track').waitFor();
 await page.reload({waitUntil:'domcontentloaded'});await page.locator(viewport.width<650?'.ns-mobile-nav':'.ns-sidebar nav').getByRole('button',{name:'Library',exact:true}).click();await page.getByRole('button',{name:/Liked songs/}).click();await page.locator('.ns-track').getByText('Regression test track').waitFor();
 assert.deepEqual(errors,[]);await page.close();
 }console.log('Desktop and mobile browser regression passed (mock provider responses; no live audio test).');
}finally{await browser.close()}
