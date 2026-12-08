import test from 'node:test';
import assert from 'node:assert/strict';
import {createSearchServer} from '../server.js';
test('deployed launcher serves every local stylesheet, script and icon without login',async t=>{
 const server=createSearchServer({verifyIdentity:async()=>{throw new Error('No account handoff expected');}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const base='http://127.0.0.1:'+server.address().port;
 const response=await fetch(base+'/');assert.equal(response.status,200);const html=await response.text();
 assert.doesNotMatch(html,/<iframe[^>]+src="https:/);
 assert.match(html,/id="site"/);
 const assets=[...html.matchAll(/<(?:link|script)\\b[^>]*(?:href|src)="(\\/[^"]+)"[^>]*>/g)].map(m=>m[1]);
 assert.ok(assets.some(path=>path.split('?')[0].endsWith('.css')));assert.ok(assets.some(path=>path.split('?')[0].endsWith('.js')));
 for(const path of assets){const asset=await fetch(base+path);assert.equal(asset.status,200,path);
  if(path.split('?')[0].endsWith('.css'))assert.match(asset.headers.get('content-type'),/text\\/css/);
  if(path.split('?')[0].endsWith('.js'))assert.match(asset.headers.get('content-type'),/javascript/);
  assert.ok((await asset.arrayBuffer()).byteLength>0,path);
 }
 // The Chrome-style browser is a first-party document route, not a proxied destination.
 const browser=await fetch(base+'/browser');
 assert.equal(browser.status,200);
 assert.match(browser.headers.get('content-type'),/text\\/html/);
 const browserHtml=await browser.text();
 assert.ok(browserHtml.includes('<title>Orbit Search</title>'));
 assert.ok(browserHtml.includes('src="/search.js'));
 assert.doesNotMatch(browserHtml,/<iframe[^>]+src="\\/service\\//);
 assert.equal((await fetch(base+'/auth-config.js')).status,404);
});
