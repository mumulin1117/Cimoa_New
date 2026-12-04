import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {create_seed} from '../src/stores/seed.js'
import {STATE_KEY} from '../src/utils/statePersistence.js'
import {serve_h5,context_for,set_safe_area,write_comparison} from './lib/pixel-acceptance.mjs'
import {auto_match_reference} from './lib/auto-match-reference.mjs'
const require=createRequire(import.meta.url),{chromium}=require(process.env.CIMOA_BROWSER_MODULE||'playwright'),pageName=process.argv.find(s=>s.startsWith('--page='))?.slice(7)||'index',folder=path.resolve(`docs/ui-restoration/auto-match-${pageName}`),now=Date.now()
const data=create_seed(now)
if(!['index','preferences','history'].includes(pageName))data.match_sessions.push({match_id:'match_pixel',owner_user_id:'user_cimoa',candidate_id:pageName==='no-match'?null:'user_zane',status:pageName==='no-match'?'no_match':pageName,created_at:now,started_at:now,paused_at:pageName==='paused'?now:null,expires_at:['found','waiting'].includes(pageName)?now+45000:pageName==='expired'?now-1:now+3600000,priority_until:null,self_accepted:pageName==='waiting'||pageName==='connected',peer_accepted:pageName==='connected',queue_position:null,estimated_wait_seconds:9,fixture:false,search_revision:0})
if(pageName==='connected'){
  const id='match_pixel';data.relationships.push({relationship_id:'pixel_a',from_user_id:'user_cimoa',to_user_id:'user_zane',status:'connected',source_match_id:id,created_at:now},{relationship_id:'pixel_b',from_user_id:'user_zane',to_user_id:'user_cimoa',status:'connected',source_match_id:id,created_at:now});data.conversations.push({conversation_id:'pixel_chat',kind:'direct',participant_ids:['user_cimoa','user_zane'],created_at:now})
}
const route=`/pages/auto-match/${pageName}${data.match_sessions.some(m=>m.match_id==='match_pixel')?'?match_id=match_pixel':''}`
fs.writeFileSync(path.join(folder,'native-fixture.json'),JSON.stringify({data,route},null,2)+'\n')
const server=await serve_h5(),browser=await chromium.launch({channel:process.env.CIMOA_BROWSER_CHANNEL||'chrome',headless:true})
console.log(`Temporary H5 test server PID ${server.pid}: ${server.origin}`)
try{
  const context=await context_for(browser,STATE_KEY,data),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(now);await page.goto(server.origin+'/#'+route);await page.locator('.auto-match-'+pageName).waitFor();await set_safe_area(page,54,0);await page.waitForTimeout(350)
  const settle=async p=>p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));for(const a of document.getAnimations()){if(a.effect.getComputedTiming().iterations===Infinity){a.pause();a.currentTime=0}else a.finish()}await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
  await settle(page);await page.screenshot({path:path.join(folder,'actual-browser.png')})
  const sheet_shot=async(name,condition)=>{await set_safe_area(page,54,0);await page.waitForTimeout(300);await settle(page);const dir=path.join(folder,name);fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,'actual-browser.png')});const r=await browser.newPage({viewport:{width:393,height:852}});await r.setContent(auto_match_reference(pageName,data,server.origin,condition,now));const scroll=await page.evaluate(()=>Math.max(0,...[...document.querySelectorAll('.secondary-page-scroll *')].map(e=>e.scrollTop||0)));await r.locator('[data-reference-scroll]').evaluate((e,top)=>e.scrollTop=top,scroll);await settle(r);await r.screenshot({path:path.join(dir,'reference.png')});await write_comparison(browser,dir,path.join(dir,'reference.png'),path.join(dir,'actual-browser.png'));await r.close()}
  const reference=await browser.newPage({viewport:{width:393,height:852}});await reference.setContent(auto_match_reference(pageName,data,server.origin,'',now));await settle(reference);await reference.screenshot({path:path.join(folder,'reference.png')})
  const metrics=await write_comparison(browser,folder,path.join(folder,'reference.png'),path.join(folder,'actual-browser.png'))
  const geometry=async p=>p.evaluate(()=>{const result={};for(const e of document.querySelectorAll('[data-source-line]')){const r=e.getBoundingClientRect();if(r.height>0&&!result[e.dataset.sourceLine])result[e.dataset.sourceLine]={x:r.x,y:r.y,width:r.width,height:r.height,text:e.textContent.trim().replace(/\s+/g,' ')}}return result})
  const expected=await geometry(reference),actual=await geometry(page),differences=[]
  for(const[line,a]of Object.entries(actual)){const b=expected[line];if(!b)continue;for(const k of['x','y','width','height'])if(Math.abs(a[k]-b[k])>1)differences.push({line,dimension:k,expected:b[k],actual:a[k]})}
  fs.writeFileSync(path.join(folder,'browser-geometry.json'),JSON.stringify({viewport:{width:393,height:852},safe:[54,0],expected,actual,differences,pixels:metrics},null,2)+'\n')
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  assert.deepEqual(differences,[], 'Source geometry differs by more than one CSS pixel; see browser-geometry.json')
  if(pageName==='index'){
    const before=await page.evaluate(key=>localStorage.getItem(key),STATE_KEY);await page.locator('[data-interaction="amEntry.openHistory.click.1"]').click();await page.locator('[data-interaction="amHistory.goBack.click.1"]').waitFor();assert.equal(await page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before);await page.goBack();await page.locator('.auto-match-index').waitFor();await page.waitForTimeout(250);await page.locator('[data-interaction="amEntry.openPrefs.click.1"]').click();await page.locator('[data-interaction="amPrefs.savePrefs.click.1"]').waitFor();assert.equal(await page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before);await page.goBack();await page.locator('.auto-match-index').waitFor();await page.waitForTimeout(250)
    await page.locator('[data-interaction="amEntry.joinPool.click.1"]').click();await page.waitForTimeout(100);assert.equal(await page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before);await page.locator('[data-interaction="amSearching.pauseQueue.click.1"]').waitFor();const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).data,STATE_KEY);assert.equal(saved.match_quota.find(q=>q.owner_user_id==='user_cimoa'&&q.date_key===new Date().toISOString().slice(0,10)).used_count,1)
    const poor=structuredClone(data);poor.match_quota.push({owner_user_id:'user_cimoa',date_key:new Date().toISOString().slice(0,10),used_count:3});poor.coin_transactions=poor.coin_transactions.filter(t=>t.owner_user_id!=='user_cimoa');const second=await context_for(browser,STATE_KEY,poor),p=await second.newPage();await p.goto(server.origin+'/#/pages/auto-match/index');await p.locator('.auto-match-index').waitFor();await p.waitForTimeout(300);const original=await p.evaluate(key=>localStorage.getItem(key),STATE_KEY);await p.locator('[data-interaction="amEntry.joinPool.click.1"]').click();await p.locator('.match-confirm .event-dialog--open').waitFor();await p.waitForTimeout(280);await p.locator('[data-interaction="sheetInsufficient.closeSheet.click.2"]').click();assert.equal(await p.evaluate(key=>localStorage.getItem(key),STATE_KEY),original);await second.close()
    const compact=await context_for(browser,STATE_KEY,data,{width:320,height:568}),small=await compact.newPage();await small.goto(server.origin+'/#/pages/auto-match/index');await small.locator('.auto-match-index').waitFor();await set_safe_area(small,20,20);assert.equal(await small.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await small.locator('[data-interaction="amEntry.joinPool.click.1"]').waitFor({state:'visible'});await compact.close()
  }
  if(pageName==='preferences'){
    const read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before=await read()
    const click=id=>page.locator(`[data-interaction="${id}"]:visible`).first().click()
    await click('amPrefs.openInterestsPicker.click.1');await page.getByRole('dialog',{name:'Interests',exact:true}).waitFor();await sheet_shot('interests','sheetInterestsPicker');await click('sheetInterestsPicker.closeSheet.click.2');await page.waitForTimeout(280)
    await click('amPrefs.openUniPicker.click.1');await page.getByRole('dialog',{name:'University',exact:true}).waitFor();await sheet_shot('university','sheetUniPicker');await page.locator('.match-picker-search input').fill('HKU');await page.locator('[data-interaction="sheetUniPicker.o.pick.click.1"]').filter({hasText:/^HKU$/}).click();await page.waitForTimeout(260);assert.equal(await read(),before)
    await click('amPrefs.clearInterests.click.1');await click('amPrefs.openInterestsPicker.click.1');await page.waitForTimeout(280);const options=page.locator('[data-interaction="sheetInterestsPicker.o.pick.click.1"]');for(let i=0;i<5;i++)await options.nth(i).click();await options.nth(5).click();await page.getByText('Choose up to five interests.',{exact:true}).waitFor();assert.equal(await read(),before);await click('sheetInterestsPicker.closeSheet.click.2');await page.waitForTimeout(280)
    assert.equal(await page.locator('[data-range="age"], [data-range="distance"], [data-interaction^="match.preference."]').count(), 0)
    const height = page.locator('[data-range="height"]')
    const drag_height = async (bound, value) => {
      await height.scrollIntoViewIfNeeded()
      const rail = await height.locator('.am-1553-46').boundingBox()
      const handle = await height.locator('[data-range-bound="' + bound + '"]').boundingBox()
      assert.ok(rail && handle)
      await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
      await page.mouse.down()
      await page.mouse.move(rail.x + rail.width * (value - 100) / 150, rail.y + rail.height / 2, {steps: 8})
      await page.mouse.up()
    }
    await drag_height('min', 155)
    await drag_height('max', 185)
    await page.getByText('155–185 cm', {exact: true}).waitFor()
    await click('amPrefs.savePrefs.click.1')
    await page.waitForTimeout(100)
    assert.equal(await read(), before)
    await page.locator('.auto-match-index').waitFor()
    const original = JSON.parse(before).data.match_preferences.find(p => p.owner_user_id === 'user_cimoa')
    const saved = JSON.parse(await read()).data.match_preferences.find(p => p.owner_user_id === 'user_cimoa')
    assert.equal(saved.interest_ids.length, 5)
    assert.deepEqual(saved, {...original, university: 'HKU', height_min: 155, height_max: 185, interest_ids: saved.interest_ids})
    await click('amEntry.openPrefs.click.1')
    await page.locator('.auto-match-preferences').waitFor()
    await page.reload()
    await page.getByText('155–185 cm', {exact: true}).waitFor()
    const current = await read()
    await click('amPrefs.clearInterests.click.1')
    await click('amPrefs.goBack.click.1')
    await page.locator('.auto-match-index').waitFor()
    assert.equal(await read(), current)
  }
  if(pageName==='searching'){
    const click=id=>page.locator(`[data-interaction="${id}"]:visible`).first().click(),read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before=await read()
    await click('amSearching.openAmHelp.click.1');await sheet_shot('help','sheetAmHelp');await click('sheetAmHelp.closeSheet.click.2');await page.waitForTimeout(280);assert.equal(await read(),before)
    await click('amSearching.openBoost.click.1');await sheet_shot('boost','sheetBoost');await click('sheetBoost.standardMatch.click.1');await page.waitForTimeout(280);assert.equal(await read(),before)
    await click('amSearching.askLeave.click.1');await sheet_shot('leaving','sheetLeaving');await click('sheetLeaving.stayInPool.click.1');await page.waitForTimeout(280);assert.equal(await read(),before)
    await click('amSearching.openBoost.click.1');await page.waitForTimeout(280);await click('sheetBoost.confirmBoost.click.1');await page.waitForTimeout(100);assert.equal(await read(),before);await page.locator('.auto-match-searching').waitFor();await page.getByText(/Priority active/).waitFor();const after=JSON.parse(await read()).data;assert.equal(after.coin_transactions.filter(t=>t.owner_user_id==='user_cimoa'&&t.related_id==='match_pixel'&&t.amount===-20).length,1);const until=after.match_sessions.find(m=>m.match_id==='match_pixel').priority_until;await page.reload();await page.locator('.auto-match-searching').waitFor();assert.equal(JSON.parse(await read()).data.match_sessions.find(m=>m.match_id==='match_pixel').priority_until,until)
    await click('amSearching.askLeave.click.1');await page.waitForTimeout(280);await click('sheetLeaving.confirmLeave.click.1');await page.locator('.home-header').waitFor();assert.equal(JSON.parse(await read()).data.match_sessions.find(m=>m.match_id==='match_pixel').status,'left');assert.equal(await page.locator('.main-tab-frame').getAttribute('data-page-depth'),'1')
  }
  if(pageName==='paused'){
    const read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),click=id=>page.locator(`[data-interaction="${id}"]:visible`).first().click(),before=await read()
    await click('amPaused.openPrefs.click.1');await page.locator('.auto-match-preferences').waitFor();await click('amPrefs.goBack.click.1');await page.locator('.auto-match-paused').waitFor();assert.equal(await read(),before)
    await click('amPaused.resumeQueue.click.1');await page.waitForTimeout(100);assert.equal(await read(),before);await page.locator('.auto-match-searching').waitFor();const after=JSON.parse(await read()).data;assert.equal(after.match_sessions.find(m=>m.match_id==='match_pixel').status,'searching');assert.deepEqual(after.match_quota,data.match_quota);assert.deepEqual(after.coin_transactions,data.coin_transactions)
    await click('amSearching.pauseQueue.click.1');await page.locator('.auto-match-paused').waitFor();await page.reload();await page.locator('.auto-match-paused').waitFor();const saved=await read();await click('amPaused.askLeave.click.1');await page.waitForTimeout(280);await click('sheetLeaving.stayInPool.click.1');assert.equal(await read(),saved)
  }
  if(pageName==='found'){
    await page.locator('.answer-card [data-interaction="voice.feed.play"]').click()
    await page.locator('.unlocked-photo').waitFor({timeout:22000})
    const read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),click=id=>page.locator(`[data-interaction="${id}"]:visible`).first().click(),before=await read()
    await click('amFound.openLimitedProfile.click.2');await page.locator('.expanded-profile-page').waitFor();assert.ok(page.url().includes('user_zane'));await page.locator('[data-interaction="expanded.collapse.click.1"]').click();await page.locator('.auto-match-found').waitFor();assert.equal(await read(),before)
    await click('amFound.askLeaveMatch.click.1');await sheet_shot('leave-match','sheetAmFoundLeave');await click('sheetAmFoundLeave.closeSheet.click.2');await page.waitForTimeout(280);assert.equal(await read(),before)
    await click('amFound.connectAsk.click.1');await sheet_shot('accepting','sheetAccepting');await click('sheetAccepting.closeSheet.click.2');await page.waitForTimeout(280);assert.equal(await read(),before)
    await click('amFound.connectAsk.click.1');await page.waitForTimeout(280);await click('sheetAccepting.confirmConnect.click.1');await page.waitForTimeout(100);assert.equal(await read(),before);await page.locator('[data-interaction="amWaiting.cancelRequest.click.1"]').waitFor();const saved=JSON.parse(await read()).data.match_sessions.find(m=>m.match_id==='match_pixel');assert.equal(saved.status,'waiting');assert.equal(saved.self_accepted,true);assert.equal(saved.peer_accepted,false);assert.equal(JSON.parse(await read()).data.conversations.some(c=>c.participant_ids?.includes('user_zane')),false)
  }
  if(pageName==='waiting'){
    const click=id=>page.locator(`[data-interaction="${id}"]:visible`).first().click(),read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before=await read()
    await page.clock.setFixedTime(now+120000);await page.waitForTimeout(1100);assert.equal(await read(),before);await click('amWaiting.returnHome.click.1');await page.locator('.home-header').waitFor();assert.equal(await read(),before);await click('home.amCardGo.click.1');await page.locator('.auto-match-waiting').waitFor();await page.reload();await page.locator('.auto-match-waiting').waitFor();assert.equal(await read(),before)
    await click('amWaiting.cancelRequest.click.1');await page.locator('[data-interaction="amWaiting.confirmCancel.click.1"]').waitFor();await sheet_shot('cancel','cancel');await page.waitForTimeout(280);await page.locator('[data-interaction="sheetAmFoundLeave.closeSheet.click.2"]:visible').click();assert.equal(await read(),before);await page.waitForTimeout(280);await click('amWaiting.cancelRequest.click.1');await page.waitForTimeout(280);await click('amWaiting.confirmCancel.click.1');await page.locator('.home-header').waitFor();assert.equal(JSON.parse(await read()).data.match_sessions.find(m=>m.match_id==='match_pixel').status,'left');assert.equal(await page.locator('.main-tab-frame').getAttribute('data-page-depth'),'1')
  }
  if(pageName==='history'){
    const read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before=await read();await page.locator('[data-interaction="amHistory.h.go.click.1"]').first().click();await page.locator('.auto-match-found').waitFor();assert.ok(page.url().includes('match_liam'));assert.equal(await read(),before);await page.goBack();await page.locator('.auto-match-history').waitFor();await page.locator('[data-interaction="amHistory.goBack.click.1"]').click();await page.locator('.auto-match-index').waitFor();assert.equal(await read(),before);await page.locator('[data-interaction="amEntry.openHistory.click.1"]').click();await page.locator('.auto-match-history').waitFor();assert.equal(await read(),before)
    const empty=structuredClone(data);empty.match_sessions=[];const second=await context_for(browser,STATE_KEY,empty),p=await second.newPage();await p.goto(server.origin+'/#/pages/auto-match/history');await p.getByText('No Voice Match history in the last 30 days.',{exact:true}).waitFor();await second.close()
    const blocked=structuredClone(data);blocked.blocked_users.push({block_id:'pixel_block',owner_user_id:'user_cimoa',user_id:'user_liam',created_at:now});const third=await context_for(browser,STATE_KEY,blocked),q=await third.newPage();await q.goto(server.origin+'/#/pages/auto-match/history');await q.getByText('No Voice Match history in the last 30 days.',{exact:true}).waitFor();await third.close()
  }
  if(['passed','expired','no-match'].includes(pageName)){
    const prefix={'passed':'amPassed','expired':'amExpired','no-match':'amNoMatch'}[pageName],read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before=await read()
    await page.reload();await page.locator('.auto-match-'+pageName).waitFor();assert.equal(await read(),before)
    if(pageName==='no-match'){await page.locator('[data-interaction="amNoMatch.adjustPrefs.click.1"]').click();await page.locator('.auto-match-preferences').waitFor();await page.locator('[data-interaction="amPrefs.goBack.click.1"]').click();await page.locator('.auto-match-no-match').waitFor();assert.equal(await read(),before)}
    await page.locator('[data-interaction="'+prefix+'.findAnother.click.1"]').click();await page.waitForTimeout(100);assert.equal(await read(),before);await page.locator('.auto-match-searching').waitFor();const saved=JSON.parse(await read()).data,next=saved.match_sessions.find(m=>m.retry_of_match_id==='match_pixel');assert.ok(next);assert.equal(next.pool_id,'match_pixel');assert.deepEqual(saved.match_quota,data.match_quota);assert.deepEqual(saved.coin_transactions,data.coin_transactions)
    await page.reload();await page.locator('.auto-match-searching').waitFor();assert.equal(JSON.parse(await read()).data.match_sessions.find(m=>m.match_id===next.match_id).search_ready_at,next.search_ready_at)
  }
  if(pageName==='connected'){
    const click=id=>page.locator(`[data-interaction="${id}"]:visible`).first().click(),read=()=>page.evaluate(key=>localStorage.getItem(key),STATE_KEY),before=await read()
    await click('amConnected.startChat.click.1');await page.locator('.direct-chat-page').waitFor();assert.ok(page.url().includes('conversation_id=pixel_chat'));await click('chat.goBack.click.1');await page.locator('.auto-match-connected').waitFor();assert.equal(await read(),before)
    await click('amConnected.viewProfile.click.1');await page.locator('.expanded-profile-page').waitFor();assert.ok(page.url().includes('user_zane'));await page.locator('[data-interaction="expanded.sayHi.click.1"]').filter({hasText:'Chat'}).waitFor();await click('expanded.collapse.click.1');await page.locator('.auto-match-connected').waitFor();assert.equal(await read(),before);await page.reload();await page.locator('.auto-match-connected').waitFor()
  }
  fs.writeFileSync(path.join(folder,'browser-acceptance.json'),JSON.stringify({passed:true,page:pageName,route,errors,geometry_passed:differences.length===0,differences,source:'Offline source AST, approved data/safe-area/fixed-frame transformations only',server_pid:server.pid,cleaned_up:true},null,2)+'\n')
  console.log(JSON.stringify({page:pageName,geometry_differences:differences.length,pixels:metrics},null,2));await context.close()
}finally{await browser.close();await server.close();console.log(`Stopped temporary server PID ${server.pid}`)}
