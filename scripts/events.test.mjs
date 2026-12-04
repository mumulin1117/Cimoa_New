import test from 'node:test'
import assert from 'node:assert/strict'
import { createPinia } from 'pinia'
import { use_app_store, configure_store_runtime } from '../src/stores/store.js'
import { create_seed, clone_data, TEST_USER_ID } from '../src/stores/seed.js'
import { ensure_account_defaults, session_for } from '../src/stores/accountDefaults.js'
import { upgrade_additive_data } from '../src/stores/migration.js'
import { events_destination, event_report_fallback, require_events_destination_ready, EVENTS_DEFERRED_ROUTES } from '../src/utils/eventsNavigation.js'

const now = Date.UTC(2026, 9, 13, 1) // Tuesday 09:00 Hong Kong, deliberately not device-local time.
const make = transform => {
  let disk = create_seed(now), writes = 0; transform?.(disk)
  const store = use_app_store(createPinia())
  const persistence = { read: () => clone_data(disk), write: (_, data) => { disk = clone_data(data); writes++ } }
  configure_store_runtime(store, { clock: () => now, persistence }); assert.equal(store.hydrate().success, true)
  return { store, persistence, writes: () => writes, disk: () => disk }
}
test('Events real date/attendance filters, source featured ordering and no read-side writes', () => {
  const f = make(), before = JSON.stringify(f.store.data)
  assert.deepEqual(f.store.event_feed.slice(0, 3).map(e => e.event_id), ['event_picnic', 'event_mic', 'event_yoga'])
  assert.equal(f.store.event_feed[0].date_label, 'Today · 5:30 PM')
  assert.equal(f.store.event_feed[0].participant_count, 3); assert.equal(f.store.event_feed[0].available_count, 17)
  assert.equal(JSON.stringify(f.store.data), before); assert.equal(f.writes(), 0)
  assert.equal(f.store.select_event_tab('This week').success, true); assert.equal(f.store.event_feed[0].event_id, 'event_film')
  assert.ok(!f.store.event_feed.some(e => e.event_id === 'event_study'))
  assert.equal(f.store.select_event_tab('Joined').success, true); assert.deepEqual(f.store.event_feed, [])
  f.store.data.users[0].university = 'Stanford'; assert.deepEqual(f.store.event_feed, [])
})
test('活动学校、列表地点与主办方在新装和旧存档中一致', () => {
  const seed = create_seed(now)
  const old = clone_data(seed)
  old.organizers = old.organizers.filter(row => row.organizer_id === 'organizer_hkust')
  for (const event of old.events) {
    event.university = 'HKUST'
    event.organizer_id = 'organizer_hkust'
  }
  const upgraded = upgrade_additive_data(old)
  assert.deepEqual(upgraded, upgrade_additive_data(seed))
  assert.deepEqual(upgrade_additive_data(upgraded), upgraded)
  const { store } = make()
  assert.equal(new Set(store.events.map(event => event.university)).size, 6)
  assert.deepEqual(store.event_feed.slice(0, 3).map(event => event.university), ['HKUST', 'HKBU', 'PolyU'])
  for (const card of store.events) {
    const detail = store.event_detail(card.event_id)
    assert.equal(card.location_label, card.university + ' · ' + card.location)
    assert.equal(detail.location_label, card.location_label)
    assert.equal(detail.organizer.name, card.university + ' Student Union')
  }

  old.events.find(event => event.event_id === 'event_mic').university = 'Custom campus'
  old.events.find(event => event.event_id === 'event_study').location = 'Custom venue'
  old.event_preferences[0].blocked_organizer_ids = ['organizer_hkust']
  old.event_preferences[0].reminder_by_event = { event_sketch: true }
  const saved = upgrade_additive_data(old)
  assert.equal(saved.events.find(event => event.event_id === 'event_mic').university, 'Custom campus')
  assert.equal(saved.events.find(event => event.event_id === 'event_study').location, 'Custom venue')
  for (const field of ['event_preferences', 'memberships', 'conversations', 'messages']) {
    assert.deepEqual(saved[field], old[field])
  }
})
test('Joined reads only active own attendance and synchronizes join, leave and fresh hydration', () => {
  const f = make(), { store } = f
  store.select_event_tab('Joined'); assert.deepEqual(store.event_feed, [])
  assert.equal(store.join_event('event_picnic').success, true)
  assert.deepEqual(store.event_feed.map(e => e.event_id), ['event_picnic'])
  assert.equal(store.event_feed[0].joined, true); assert.equal(store.event_feed[0].conversation_id, 'group_picnic')
  const restored = use_app_store(createPinia()); configure_store_runtime(restored, { clock: () => now, persistence: f.persistence })
  const writes = f.writes(); assert.equal(restored.hydrate().success, true)
  assert.equal(restored.active_event_tab, 'Joined'); assert.deepEqual(restored.event_feed.map(e => e.event_id), ['event_picnic'])
  assert.equal(f.writes(), writes)
  assert.equal(restored.leave_event('event_picnic').success, true); assert.deepEqual(restored.event_feed, [])
  store.hydration_status = 'idle'; assert.equal(store.hydrate().success, true); assert.deepEqual(store.event_feed, [])
  assert.equal(store.data.memberships.find(m => m.user_id === TEST_USER_ID && m.event_id === 'event_picnic').status, 'left')
})
test('Joined retains joined other-campus and blocked-organizer events, with past attendance in My Events only', () => {
  const { store } = make()
  store.select_event_tab('Joined'); store.join_event('event_picnic'); store.join_event('event_mic')
  store.data.events.find(e => e.event_id === 'event_picnic').university = 'HKU'
  store.data.users.find(u => u.user_id === TEST_USER_ID).university = ''
  assert.equal(store.block_organizer('organizer_hkust').success, true)
  const before = clone_data(store.data)
  assert.deepEqual(store.event_feed.map(e => e.event_id), ['event_mic', 'event_picnic'])
  assert.equal(store.event_feed.every(e => e.joined && e.conversation_id), true); assert.deepEqual(store.data, before)
  Object.assign(store.data.events.find(e => e.event_id === 'event_picnic'), { starts_at: now - 7200000, ends_at: now })
  assert.deepEqual(store.event_feed.map(e => e.event_id), ['event_mic'])
  assert.deepEqual(store.my_event_groups.sections.find(s => s.label === 'Past').events.map(e => e.event_id), ['event_picnic'])
})
test('Joined attendance and filter restore are isolated between accounts', () => {
  const f = make(data => {
    data.accounts.push({ ...clone_data(data.accounts[0]), account_id: 'account_chloe', user_id: 'user_chloe', email: 'chloe@campus.edu' })
    ensure_account_defaults(data, 'user_chloe')
  }), { store } = f
  store.select_event_tab('Joined'); store.join_event('event_mic')
  assert.deepEqual(store.event_feed.map(e => e.event_id), ['event_mic'])
  store.data.session = session_for(store.data.accounts.find(a => a.account_id === 'account_chloe'), now)
  assert.equal(store.active_event_tab, 'Today'); store.select_event_tab('Joined')
  assert.deepEqual(store.event_feed.map(e => e.event_id), ['event_picnic'])
  store.data.session = session_for(store.data.accounts.find(a => a.user_id === TEST_USER_ID), now)
  assert.equal(store.active_event_tab, 'Joined'); assert.deepEqual(store.event_feed.map(e => e.event_id), ['event_mic'])
  assert.equal(store.event_feed.some(e => e.event_id === 'event_picnic'), false)
})
test('failed join or cancellation never adds or removes Joined attendance', () => {
  const f = make(), { store } = f; store.select_event_tab('Joined')
  configure_store_runtime(store, { persistence: { ...f.persistence, write() { throw Error('Storage full') } } })
  const before = clone_data(store.data)
  assert.equal(store.join_event('event_picnic').success, false); assert.deepEqual(store.event_feed, []); assert.deepEqual(store.data, before)
  configure_store_runtime(store, { persistence: f.persistence }); assert.equal(store.join_event('event_picnic').success, true)
  configure_store_runtime(store, { persistence: { ...f.persistence, write() { throw Error('Storage full') } } })
  const joined = clone_data(store.data)
  assert.equal(store.leave_event('event_picnic').success, false); assert.deepEqual(store.event_feed.map(e => e.event_id), ['event_picnic']); assert.deepEqual(store.data, joined)
})
test('Today and Monday-week boundaries use event timezone, with UTC fallback for old saves', () => {
  const f = make(data => { Object.assign(data.events[0], { starts_at: Date.UTC(2026, 9, 12, 17), ends_at: now + 3600000 }) })
  const contains = () => f.store.event_feed.some(e => e.event_id === 'event_picnic')
  assert.equal(contains(), true) // UTC Monday = HK Tuesday.
  delete f.store.data.events[0].time_zone; assert.equal(contains(), false)
  f.store.select_event_tab('This week'); assert.equal(contains(), true)
  f.store.data.events[0].starts_at = Date.UTC(2026, 9, 11, 23); assert.equal(contains(), false)
  f.store.data.events[0].starts_at = Date.UTC(2026, 9, 19, 0); assert.equal(contains(), false)
})
test('tab preference persists without overwriting old filters/media; errors are atomic and account scoped', () => {
  const f = make(), old = clone_data(f.store.data.event_preferences[0]); assert.equal(f.store.select_event_tab('Joined').success, true)
  assert.deepEqual(f.store.data.event_preferences[0], { ...old, active_tab: 'Joined' })
  f.store.hydration_status = 'idle'; f.store.hydrate(); assert.equal(f.store.active_event_tab, 'Joined')
  const before = JSON.stringify(f.store.data)
  assert.equal(f.store.select_event_tab('invalid').success, false); assert.equal(JSON.stringify(f.store.data), before)
  configure_store_runtime(f.store, { persistence: { ...f.persistence, write() { throw Error('Storage full') } } })
  assert.equal(f.store.select_event_tab('Today').success, false); assert.equal(JSON.stringify(f.store.data), before)
  const legacy = make(d => { delete d.events[0].time_zone; d.events[0].image_url = ''; d.events[0].title = 'My saved event' })
  assert.equal(legacy.store.event_by_id('event_picnic').image_url, ''); assert.equal(legacy.store.event_by_id('event_picnic').title, 'My saved event'); assert.equal(legacy.writes(), 0)
  const no_row = make(d => { d.event_preferences = [] }); assert.equal(no_row.store.select_event_tab('This week').success, true); assert.equal(no_row.store.data.event_preferences[0].owner_user_id, TEST_USER_ID)
})
test('joining and cancelling atomically synchronize cards, My Events, counts and group permissions', () => {
  const f = make(), id = 'event_picnic', coins = f.store.coin_balance
  assert.equal(f.store.join_event(id).success, true); assert.equal(f.store.join_event(id).success, false); assert.equal(f.writes(), 1)
  const event = f.store.event_feed.find(e => e.event_id === id)
  assert.equal(event.participant_count, 4); assert.equal(event.available_count, 16); assert.equal(event.joined, true)
  assert.equal(f.store.my_events.length, 1); assert.equal(event.conversation_id, 'group_picnic'); assert.equal(f.store.coin_balance, coins)
  assert.equal(f.store.leave_event(id).success, true); assert.equal(f.store.event_by_id(id).available_count, 17)
  assert.equal(f.store.event_by_id(id).conversation_id, null); assert.equal(f.store.my_events.length, 0)
  assert.equal(f.store.messages_for_conversation('group_picnic').length, 0)
  assert.equal(f.store.join_event(id).success, true); assert.equal(f.store.data.memberships.filter(m => m.event_id === id && m.user_id === TEST_USER_ID).length, 1)
})
test('eligibility is shared by entry and commit; capacity/expiry/paid/unverified/stale IDs fail without writes', () => {
  for (const [transform, id, pattern] of [[null, 'event_badminton', /full/], [d => { Object.assign(d.events[0], { starts_at: now - 7200000, ends_at: now }) }, 'event_picnic', /ended/], [d => { d.events[0].price = 10 }, 'event_picnic', /Paid/], [d => { d.users[0].verification_status = 'pending' }, 'event_picnic', /verification/], [null, 'missing', /no longer/], [d => { d.session.expires_at = now }, 'event_picnic', /session/]]) {
    const f = make(transform), before = JSON.stringify(f.store.data)
    assert.match(f.store.event_join_blocker(id), pattern); assert.equal(f.store.join_event(id).success, false)
    assert.equal(JSON.stringify(f.store.data), before); assert.equal(f.writes(), 0)
  }
  const f = make(); configure_store_runtime(f.store, { persistence: { ...f.persistence, write() { throw Error('Full disk') } } })
  assert.equal(f.store.join_event('event_picnic').success, false); assert.equal(f.store.my_events.length, 0)
})
test('blocked users do not appear in previews but keep their seat; getters return isolated copies', () => {
  const f = make(); f.store.block_user('user_chloe')
  const event = f.store.event_by_id('event_picnic'); assert.equal(event.participant_count, 2); assert.equal(event.available_count, 17)
  assert.ok(event.participants.every(p => p.user_id !== 'user_chloe'))
  event.participants[0].user_name = 'Changed'; assert.notEqual(f.store.event_by_id('event_picnic').participants[0].user_name, 'Changed')
})
test('source navigation carries exact event and group IDs, never autojoins or enters unrestored targets', () => {
  const f = make(), before = JSON.stringify(f.store.data)
  assert.equal(events_destination(f.store, 'upcoming'), '/pages/events/upcoming')
  assert.equal(events_destination(f.store, 'detail', 'event_mic'), '/pages/events/detail?event_id=event_mic')
  assert.equal(events_destination(f.store, 'participants', 'event_picnic'), '/pages/events/participants?event_id=event_picnic')
  assert.throws(() => events_destination(f.store, 'group', 'event_picnic'), /Join/)
  for (const route of EVENTS_DEFERRED_ROUTES) assert.throws(() => require_events_destination_ready(route), /not been restored/)
  assert.equal(JSON.stringify(f.store.data), before)
  f.store.join_event('event_picnic'); assert.equal(events_destination(f.store, 'group', 'event_picnic'), '/pages/events/group?event_id=event_picnic&conversation_id=group_picnic')
  assert.equal(events_destination(f.store, 'report', 'event_picnic', 'group_picnic'), '/pages/events/report?event_id=event_picnic&origin_conversation_id=group_picnic')
  assert.equal(event_report_fallback(f.store, 'event_picnic', 'group_picnic'), '/pages/events/group?event_id=event_picnic&conversation_id=group_picnic')
  assert.throws(() => events_destination(f.store, 'report', 'event_mic', 'group_picnic'), /origin/)
  assert.equal(event_report_fallback(f.store, 'event_mic', 'group_picnic'), '/pages/events/detail?event_id=event_mic')
  f.store.leave_event('event_picnic'); assert.equal(event_report_fallback(f.store, 'event_picnic', 'group_picnic'), '/pages/events/detail?event_id=event_picnic')
})
test('malformed event metadata is a recoverable read error; failed cancellation retains membership', () => {
  for (const transform of [d => { d.events[0].time_zone = 'Invalid/Timezone' }, d => { d.event_preferences[0].active_tab = 'unknown' }]) {
    const saved = create_seed(now); transform(saved)
    const store = use_app_store(createPinia())
    configure_store_runtime(store, { clock: () => now, persistence: { read: () => saved, write() { throw Error('Must not overwrite') } } })
    assert.equal(store.hydrate().success, false); assert.equal(store.hydration_status, 'error'); assert.deepEqual(store.event_feed, [])
  }
  const f = make(); f.store.join_event('event_picnic'); const before = JSON.stringify(f.store.data)
  configure_store_runtime(f.store, { persistence: { ...f.persistence, write() { throw Error('Full disk') } } })
  assert.equal(f.store.leave_event('event_picnic').success, false); assert.equal(JSON.stringify(f.store.data), before)
  assert.equal(f.store.event_by_id('event_picnic').conversation_id, 'group_picnic')
})
