import test from 'node:test'
import assert from 'node:assert/strict'
import { createPinia, setActivePinia } from 'pinia'
import { use_app_store, configure_store_runtime } from '../src/stores/store.js'
import { create_seed } from '../src/stores/seed.js'
import { discover_destination, profile_greeting_action } from '../src/utils/discoverNavigation.js'
import { voice_feed } from '../src/stores/voiceFeed.js'
import { coin_source_route, coin_center_route } from '../src/utils/coinReturnContext.js'
import { ACTIVE_COIN_PACKAGES } from '../src/stores/coinPackages.js'
const make = change => {
  setActivePinia(createPinia()); const store = use_app_store(), data = create_seed(); change?.(data)
  configure_store_runtime(store, { persistence: { read: () => data, write() {} } }); store.hydrate()
  const pack = ACTIVE_COIN_PACKAGES.find(row => row.package_id === 'pkg_60')
  store.purchase_products = [{ package_id: pack.package_id, product_id: pack.product_id, display_price: '$0.99', currency_code: 'USD' }]
  return store
}
test('Discover 按账号排除双方的匹配记录、已连接和屏蔽对象，个人主页仍可读取有效资料', () => {
  const store = make()
  const owner = store.session.current_user_id
  const listed = (rows, id) => rows.some(row => row.user_id === id)
  const check = (id, expected) => {
    assert.equal(listed(store.discover_voices, id), expected, id)
    if (Number.isInteger(store.data.users.find(row => row.user_id === id).discover_order)) {
      assert.equal(listed(store.discover_people, id), expected, id)
    }
  }
  for (const id of ['user_chloe', 'user_liam', 'user_jordan']) {
    check(id, false)
    store.requested_voice = id
    assert.notEqual(store.current_discover_voice?.user_id, id)
  }
  assert.ok(listed(voice_feed(store.data, store.clock_ms), 'user_liam'))
  assert.equal(store.introduction_context('user_chloe').primary.kind, 'chat')
  const match = store.data.match_sessions[0]
  match.owner_user_id = 'user_zane'
  match.candidate_id = owner
  for (const status of ['found', 'waiting', 'passed', 'expired', 'left']) {
    match.status = status
    check('user_zane', false)
  }
  match.candidate_id = 'user_evan'
  check('user_zane', true)
  check('user_evan', true)
  store.data.relationships.push({ from_user_id: owner, to_user_id: 'user_zane' })
  check('user_zane', true)
  store.data.relationships.push({ from_user_id: 'user_zane', to_user_id: owner })
  check('user_zane', false)
  store.data.blocked_users.push({ owner_user_id: 'user_evan', user_id: owner })
  check('user_evan', false)
})
test('deck/profile next action is one canonical read-only decision for unconnected, pending and connected', async () => {
  const store = make(), original = JSON.stringify(store.data), context = store.introduction_context('user_zane')
  assert.equal(context.user.user_name, 'Zane'); assert.equal(context.questions.length, 3); assert.equal(context.primary.label, 'Say hi')
  assert.equal(discover_destination(store,'primary','user_zane'), '/pages/discover/icebreaker/select?user_id=user_zane')
  assert.equal(JSON.stringify(store.data),original)
  const sent = await store.send_introduction({ user_id:'user_zane', question_id:context.questions[0].question_id, text:'What is your favourite campus court?', operation_id:'deck-request' })
  assert.ok(sent.success); assert.equal(store.introduction_context('user_zane').primary.label,'Waiting for reply'); assert.equal(store.introduction_context('user_zane').primary.disabled,true)
  assert.equal(discover_destination(store,'primary','user_zane'),`/pages/connections/sent?request_id=${sent.data}`)
  assert.equal(store.introduction_context('user_chloe').primary.label,'Chat'); assert.match(discover_destination(store,'primary','user_chloe'),/conversation_chloe/)
})
test('人物卡和他人主页共用实听、本人介绍和已有关系的打招呼规则', async () => {
  const store = make()
  const voice = voice_feed(store.data, store.clock_ms).find(row => row.user_id === 'user_zane')
  const context = store.introduction_context(voice.user_id)
  assert.equal(profile_greeting_action(store, context, voice).notice, 'Take a moment to listen, then decide.')
  const receipt = JSON.stringify([store.auth_context, voice.user_id, voice.question_id, voice.audio_id])
  assert.ok(store.remember_voice_listen(receipt, store.auth_context).success)
  assert.equal(profile_greeting_action(store, context, voice).destination, context.primary.destination)
  assert.ok((await store.save_my_voice_intro({ audio_id: null })).success)
  assert.equal(profile_greeting_action(store, context, voice).destination, '/pages/profile/voice-intro')
  const contact = store.introduction_context('user_chloe')
  assert.equal(profile_greeting_action(store, contact, null).destination, contact.primary.destination)
})
test('missing chat, account isolation, blocked/expired/error states do not leak a private destination', () => {
  assert.equal(make(d=>{d.conversations=d.conversations.filter(r=>r.conversation_id!=='conversation_chloe');d.messages=d.messages.filter(r=>r.conversation_id!=='conversation_chloe')}).introduction_context('user_chloe').primary.destination,'')
  for(const change of [d=>{d.session.expires_at=1},d=>{d.blocked_users.push({block_id:'test',owner_user_id:'user_zane',user_id:'user_cimoa',created_at:Date.now()})}])assert.equal(make(change).introduction_context('user_zane').primary,null)
  const store=make();store.hydration_status='error';assert.equal(store.introduction_context('user_zane').primary,null)
})
test('preparing the same target keeps one draft and stable operation; valid updates restore on hydration', () => {
  const store=make(),q=store.questions_for_user('user_zane')[0].question_id,first=store.prepare_introduction('user_zane',q)
  assert.ok(first.success);const operation=store.introduction_context('user_zane',first.data).draft.payload.operation_id
  assert.ok(store.update_introduction_draft(first.data,{text:'Coffee after your match?',mode:'voice'}).success)
  assert.equal(store.prepare_introduction('user_zane',q,'text').data,first.data)
  const c=store.introduction_context('user_zane',first.data);assert.equal(c.draft.payload.text,'Coffee after your match?');assert.equal(c.draft.payload.operation_id,operation)
  assert.equal(store.data.drafts.filter(r=>r.kind==='introduction'&&r.target_id==='user_zane').length,1)
  assert.equal(store.update_introduction_draft(first.data,{text:'a'.repeat(301)}).success,false)
  assert.equal(store.update_introduction_draft(first.data,{audio_id:'invented'}).success,false)
  const saved=JSON.parse(JSON.stringify(store.data));setActivePinia(createPinia());const reloaded=use_app_store();configure_store_runtime(reloaded,{persistence:{read:()=>saved,write(){}}});reloaded.hydrate();assert.equal(reloaded.introduction_context('user_zane',first.data).draft.payload.text,c.draft.payload.text)
})
test('draft writes reject wrong question, other owner, expired session and pending request atomically', async () => {
  const store=make(),q=store.questions_for_user('user_zane')[0].question_id,id=store.prepare_introduction('user_zane',q).data
  assert.equal(store.prepare_introduction('user_zane',store.questions_for_user('user_linden')[0].question_id).success,false)
  assert.equal(store.update_introduction_draft('not-mine',{text:'no'}).success,false)
  await store.send_introduction({user_id:'user_zane',question_id:q,text:'Would you like coffee?',operation_id:'already-pending'})
  const bytes=JSON.stringify(store.data);assert.equal(store.update_introduction_draft(id,{text:'duplicate'}).success,false);assert.equal(JSON.stringify(store.data),bytes)
  store.data.session.expires_at=1;const expired=JSON.stringify(store.data);assert.equal(store.prepare_introduction('user_linden',store.data.users.find(r=>r.user_id==='user_linden').icebreaker_ids[0]).success,false);assert.equal(JSON.stringify(store.data),expired)
})
test('saved audio and draft reference publish together; discard clears its draft and stale coin context', async () => {
  const store=make(),files=new Map();configure_store_runtime(store,{media:{get:async id=>files.get(id),put:async(id,blob)=>files.set(id,blob),delete:async id=>files.delete(id)},inspect_media:async()=>({duration_ms:1000})})
  const id=store.prepare_introduction('user_zane',store.questions_for_user('user_zane')[0].question_id,'voice').data,blob=new Blob(['recorded test sample'],{type:'audio/wav'})
  const saved=await store.save_media(blob,'audio',1000,{introduction_draft_id:id});assert.ok(saved.success);assert.equal(store.introduction_context('user_zane',id).audio.media_id,saved.data.media_id)
  store.save_draft('coin_spend',id,{kind:'voice_introduction',audio_id:saved.data.media_id})
  assert.ok((await store.discard_media(saved.data.media_id)).success);assert.equal(store.introduction_context('user_zane',id).audio,null);assert.equal(store.data.drafts.filter(d=>d.kind==='coin_spend').length,0);assert.equal(files.size,0)
  const bytes=JSON.stringify(store.data);const failed=await store.save_media(blob,'audio',1000,{introduction_draft_id:'invalid'});assert.equal(failed.success,false);assert.equal(files.size,0);assert.equal(JSON.stringify(store.data),bytes)
})
test('cancelled media deletion compensates the Blob without clearing the saved draft', async () => {
  const store=make(),files=new Map();let current=true
  configure_store_runtime(store,{media:{get:async id=>files.get(id),put:async(id,blob)=>files.set(id,blob),delete:async id=>{files.delete(id);current=false}},inspect_media:async()=>({duration_ms:1000})})
  const id=store.prepare_introduction('user_zane',store.questions_for_user('user_zane')[0].question_id,'voice').data
  const saved=await store.save_media(new Blob(['test recording'],{type:'audio/wav'}),'audio',1000,{introduction_draft_id:id}),before=JSON.stringify(store.data)
  const result=await store.discard_media(saved.data.media_id,{is_current:()=>current})
  assert.equal(result.reason,'cancelled');assert.equal(JSON.stringify(store.data),before);assert.ok(files.get(saved.data.media_id) instanceof Blob);assert.equal(store.introduction_context('user_zane',id).audio.media_id,saved.data.media_id)
})
test('voice confirmation is account/draft/audio bound and transaction retry never doubles a debit', async () => {
  const store=make(),files=new Map();configure_store_runtime(store,{media:{get:async id=>files.get(id),put:async(id,blob)=>files.set(id,blob),delete:async id=>files.delete(id)},inspect_media:async()=>({duration_ms:1000})})
  const id=store.prepare_introduction('user_zane',store.questions_for_user('user_zane')[0].question_id,'voice').data
  assert.equal(store.prepare_voice_introduction_spend(id).success,false)
  const media=await store.save_media(new Blob(['recorded sample'],{type:'audio/wav'}),'audio',1000,{introduction_draft_id:id}),coin=store.prepare_voice_introduction_spend(id);assert.ok(coin.success)
  assert.equal(store.prepare_voice_introduction_spend(id).data,coin.data);assert.equal(store.data.requests.filter(r=>r.recipient_id==='user_zane').length,0);assert.equal(store.coin_balance,260)
  assert.ok(media.success);assert.equal(coin_source_route(store,id),`/pages/discover/icebreaker/voice?user_id=user_zane&draft_id=${encodeURIComponent(id)}&question_id=user_zane_q_0`);assert.match(coin_center_route(store,id),/return_context_id=/)
  const before=JSON.stringify(store.data);configure_store_runtime(store,{persistence:{read:()=>null,write(){throw Error('Storage full')}}});assert.equal((await store.complete_coin_spend(coin.data)).success,false);assert.equal(JSON.stringify(store.data),before)
  configure_store_runtime(store,{persistence:{read:()=>null,write(){}}});const sent=await store.complete_coin_spend(coin.data);assert.ok(sent.success);assert.equal(store.coin_balance,250);assert.equal((await store.complete_coin_spend(coin.data)).repeated,true);assert.equal(store.coin_balance,250)
})
test('replaced recording makes an old confirmed context stale without sending or charging', async () => {
  const store=make(),files=new Map();configure_store_runtime(store,{media:{get:async id=>files.get(id),put:async(id,blob)=>files.set(id,blob),delete:async id=>files.delete(id)},inspect_media:async()=>({duration_ms:1000})});const id=store.prepare_introduction('user_zane',store.questions_for_user('user_zane')[0].question_id,'voice').data
  await store.save_media(new Blob(['first recording'],{type:'audio/wav'}),'audio',1000,{introduction_draft_id:id});const coin=store.prepare_voice_introduction_spend(id).data;await store.save_media(new Blob(['second recording'],{type:'audio/wav'}),'audio',1000,{introduction_draft_id:id});const before=JSON.stringify(store.data);assert.equal((await store.complete_coin_spend(coin)).success,false);assert.equal(JSON.stringify(store.data),before)
})
test('purchase return context remains an owned draft reference and never grants coins or sends on navigation', async () => {
  const store=make(),id=store.prepare_introduction('user_zane',store.questions_for_user('user_zane')[0].question_id,'voice').data
  assert.equal(store.begin_purchase(store.coin_packages[0].package_id,'no-audio',id).success,false)
  const files=new Map();configure_store_runtime(store,{media:{get:async id=>files.get(id),put:async(id,blob)=>files.set(id,blob),delete:async id=>files.delete(id)},inspect_media:async()=>({duration_ms:1000})});await store.save_media(new Blob(['draft sample'],{type:'audio/wav'}),'audio',1000,{introduction_draft_id:id})
  const purchase=store.begin_purchase(store.coin_packages[0].package_id,'owned-return',id);assert.ok(purchase.success);assert.equal(store.purchase_by_id(purchase.data).return_context_id,id);assert.equal(store.coin_balance,260);assert.equal(store.data.requests.filter(r=>r.recipient_id==='user_zane').length,0);assert.equal(coin_source_route(store,'other-owner'),'/pages/profile/index')
})
