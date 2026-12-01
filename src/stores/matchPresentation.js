import { get_locale } from '../i18n/index.js'
import { matching_context } from './autoMatching.js'
import { voice_feed } from './voiceFeed.js'
import { match_candidates } from './localMatching.js'
import { MATCH_UNIVERSITIES, MATCH_MAJORS, MATCH_MBTI, MATCH_RELIGION, MATCH_DRINKING } from './matchingCatalog.js'
import { match_route } from './matchState.js'
import * as s from './selectors.js'
const token=name=>`var(--cimoa-${name})`
const chip=(value,label,selected,key)=>({value,label,key,bg:token(selected?'gradient-primary':'surface-card'),ink:token(selected?'text-inverse':'text-title'),border:`1px solid ${token(selected?'surface-transparent':'surface-border')}`})
const pct=(value,min,max)=>Math.max(0,Math.min(100,(value-min)/(max-min)*100))
const timer=ms=>{const seconds=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`}
export function match_presentation(data,id,now,hydration,draft=null,query='') {
  const context=matching_context(data,id,now,hydration)
  if(context.error)return {...context,access_error:context.error,history_rows:[]}
  const me=s.user_by_id(data,s.owner_id(data)),m=context.match,p=draft||context.preferences,candidate=context.candidate,pool=match_candidates(data,now,id),quota=data.match_quota.find(q=>q.owner_user_id===me.user_id&&q.date_key===s.utc_date_key(now)),free=Math.max(0,data.quota_policy.free_daily_limit-(quota?.used_count||0)),balance=s.balance(data),priority=!!m&&m.priority_until>now
  const my_voice = voice_feed(data, now, { mine: true })[0] || null
  const voice_entry = candidate ? voice_feed(data, now).find(row => row.user_id === candidate.user_id) : null
  const shared_event_names = data.events.filter(event => voice_entry?.event_ids.includes(event.event_id) &&
    s.joined(data, event.event_id, me.user_id)).map(event => event.title)
  const shared=candidate?data.interests.filter(i=>me.interest_ids.includes(i.item_id)&&candidate.interest_ids.includes(i.item_id)):[]
  const shared_chips=shared.map((i,index)=>({...i,bg:token(['surface-settings-blue','surface-settings-purple','surface-event-people'][index%3]),ink:token(['text-settings-blue','text-settings-purple','text-event-people'][index%3])}))
  const person_name=candidate?.user_name||'',snapshot=m?.preference_snapshot||p
  return {...context,access_error:!s.social_eligible(data)?'Complete account verification and profile setup before joining Meet someone new.':s.privacy_for(data,me.user_id).auto_match_visible===false?'Enable Meet someone new visibility in Privacy before joining the pool.':'',
    voice_entry, voice_audio_url: voice_entry?.audio_url, voice_audio_id: voice_entry?.audio_id, voice_duration_ms: voice_entry?.duration_ms,
    voice_question_text: voice_entry?.question_text, voice_time: timer(voice_entry?.duration_ms || 0), shared_event_names,
    my_voice, my_voice_ready: !!my_voice, my_voice_audio_url: my_voice?.audio_url, my_voice_question_text: my_voice?.question_text,
    me,person_name,me_img:me.avatar_url,am_img:candidate?data.profile_photos.find(photo=>photo.photo_id===candidate.photo_ids[0])?.media_url||candidate.avatar_url:'',candidate_avatar:candidate?.avatar_url||'',
    am_name:candidate?`${person_name}, ${candidate.age}`:'',am_uni:candidate?.university||'',am_major:candidate?.major||'',am_mbti:candidate?.mbti||'',am_bio:candidate?.bio||'',candidate_verified:candidate?.verification_status==='verified',
    join_pool_label:context.active?'Open Active Match':'Join Meet someone new',join_pool_tag:context.active?'Resume':free?`Free · ${free}/3 left`:'10 coins',
    am_cost_note:free?`You get 3 free matches every day — ${free} left today. After that, each match costs 10 coins.`:'You’ve used today’s 3 free matches. Each match now costs 10 coins; free matches reset tomorrow.',
    entry_wait:'About 9 seconds',available_now:`${pool.length} ${pool.length===1?'student':'students'}`,balance_text:`${balance} coins`,balance,standard_cost:data.quota_policy.standard_cost,priority_cost:20,boost_cost:'20 coins',boost_after:`${Math.max(0,balance-20)} coins`,
    insufficient_feature:'Priority Match',insufficient_missing:`${Math.max(0,20-balance)} coins missing`,insufficient_required:'20 coins',free_alt_label:'Continue Standard Match',
    queue_pos:m?.queue_position??'—',wait_text:m?.engine==='device'?`About ${Math.ceil(Math.max(0,m.status==='paused'?m.search_remaining_ms||0:m.search_ready_at-now)/1000)} sec`:m?.estimated_wait_seconds==null?'Wait time unavailable':`About ${m.estimated_wait_seconds<60?`${Math.ceil(m.estimated_wait_seconds)} sec`:`${Math.ceil(m.estimated_wait_seconds/60)} min`}`,
    priority_on:priority,priority_off:!priority,priority_timer:`Priority active · ${timer((m?.priority_until||0)-now).padStart(5,'0')}`,found_timer:timer((m?.expires_at||now)-now),
    search_options_title:m?.status==='searching'?'Your search is still in progress':m?.status==='paused'?'Your search is paused':'No compatible matches are available right now',
    search_options_copy:m?.status==='searching'?'Return to your search, or adjust your preferences to explore more people.':m?.status==='paused'?'Your search is paused. Return when you’re ready to resume, or adjust your preferences.':'You can stay in the pool, adjust your preferences, or try again later.',
    search_options_return:m?.status==='searching'?'Return to search':m?.status==='paused'?'View paused search':'Stay in Pool',
    pref_summary:`${snapshot.age_min}–${snapshot.age_max} · ${snapshot.university} · ${snapshot.interest_ids.length} interests`,goal_label:data.goals.find(g=>g.item_id===snapshot.goal_id)?.label||'All goals',university_label:snapshot.university,interest_label:snapshot.interest_ids.length?'Shared interests':'All interests',
    shared_chips,
    waiting_title:`Waiting for ${person_name}`,waiting_copy:`We’ll let you know when ${person_name} responds. You can leave this screen — your request stays active.`,connected_copy:`You and ${person_name} can now start a conversation.`,connect_title:`Connect with ${person_name}?`,connect_copy:`If ${person_name} also accepts, you’ll be able to message and video call each other.`,leave_copy:`You won’t connect with ${person_name} this time. This can’t be undone.`,
    age_label:`${Math.round(p.age_min)}–${Math.round(p.age_max)}`,age_min_pct:pct(p.age_min,18,35),age_max_pct:pct(p.age_max,18,35),age_max_pct_inv:100-pct(p.age_max,18,35),height_label:`${Math.round(p.height_min)}–${Math.round(p.height_max)} cm`,height_min_pct:pct(p.height_min,100,250),height_max_pct:pct(p.height_max,100,250),height_max_pct_inv:100-pct(p.height_max,100,250),distance_label:p.distance_max>=99.5?'100+ km':`${Math.round(p.distance_max)} km`,distance_pct:p.distance_max,distance_pct_inv:100-p.distance_max,
    pref_university:p.university,interest_count2:p.interest_ids.length,uni_search:query,selected_interest_chips:data.interests.filter(i=>p.interest_ids.includes(i.item_id)),
    major_chips:MATCH_MAJORS.map(([v,e])=>chip(v,`${e?e+' ':''}${v}`,p.major===v,'major')),mbti_chips:MATCH_MBTI.map(v=>chip(v,v,p.mbti===v,'mbti')),religion_chips:MATCH_RELIGION.map(v=>chip(v,v,p.religion===v,'religion')),drink_chips:MATCH_DRINKING.map(v=>chip(v,v,p.drinking===v,'drinking')),
    uni_chips:MATCH_UNIVERSITIES.filter(v=>v.toLowerCase().includes(query.trim().toLowerCase())).map(v=>chip(v,v,p.university===v,'university')),interest_picker_chips:data.interests.map(i=>({...i,...chip(i.item_id,i.label,p.interest_ids.includes(i.item_id),'interest_ids')})),
    history_rows:context.history.sort((a,b)=>b.created_at-a.created_at||a.match_id.localeCompare(b.match_id)).map(row=>{const person=row.candidate_id?s.user_by_id(data,row.candidate_id):null;return {match_id:row.match_id,img:person?.avatar_url||'',no_img:!person?.avatar_url,name:person?.user_name||'Meet someone new',meta:`${new Date(row.created_at).toLocaleDateString(get_locale(),{month:'short',day:'numeric'})}${person?' · '+person.university:''}`,pill:token(row.status==='connected'?'status-connected-bg':'surface-connection-waiting'),pill_ink:token(row.status==='connected'?'status-connected-ink':'text-connection-status'),pill_text:{searching:'Searching',paused:'Paused',found:'Decision pending',waiting:'Pending',connected:'Connected',passed:'Skipped',expired:'Expired',no_match:'No match',left:'Left'}[row.status],route:match_route(row)}}),
  }
}
