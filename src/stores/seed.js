// Independent, normalized fixture entities transcribed from the source detail screens.
// These records are test data, not claims of live users, payments or services.
import { ONBOARDING_FLOW } from '../utils/onboardingFlow.js'
import { AVATAR_PROFILES } from './peopleCatalog.js'
import { generated_match_distances } from './matchingCatalog.js'
import { EVENT_COVERS } from './eventCovers.js'
import { ACTIVE_COIN_PACKAGES } from './coinPackages.js'
export const SCHEMA_VERSION = 2
export const TEST_USER_ID = 'user_cimoa'
export const ETHAN_INTRO = Object.freeze({
  media_id: 'voice_ethan_weekend', owner_user_id: TEST_USER_ID, kind: 'audio', mime: 'audio/mpeg',
  media_url: '/static/assets/discover/ethan/voice-intro.mp3', duration_ms: 13824, byte_size: 221184,
  question_id: TEST_USER_ID + '_q_0', synthetic: true,
  transcript: "My ideal weekend starts with my camera and a coffee. I'd walk across campus before everyone wakes up, find a new angle on the old library, and meet a friend for breakfast. Where would you take the first photo?"
})
export const TEST_ACCOUNT_ID = 'account_cimoa'
export const TEST_EMAIL = 'cimoa@connect.edu'
export const HOME_REQUEST_ID = 'request_lina'
export const HOME_REQUEST_USER_ID = 'user_grace'
export const HOME_REQUEST_AUDIO = Object.freeze({
  media_id: 'voice_grace_weekend_invite', owner_user_id: HOME_REQUEST_USER_ID, kind: 'audio',
  media_url: '/static/assets/requests/grace-weekend.mp3', mime: 'audio/mpeg',
  duration_ms: 7053, byte_size: 56424, synthetic: true,
})
export const clone_data = (value) => JSON.parse(JSON.stringify(value))
export const QUOTA_POLICY = Object.freeze({ timezone: 'UTC', free_daily_limit: 3, standard_cost: 10 })
const head = (name) => `/static/assets/head/${name}.png`
const make_options = (rows) => rows.map(([item_id, emoji, label]) => ({ item_id, emoji, label }))
export const GOALS = make_options([
  ['friends', '🤝', 'New friends'], ['study', '📚', 'Study buddy'], ['coffee', '☕', 'Coffee chats'],
  ['campus', '🎉', 'Campus events'], ['language', '🗣️', 'Language exchange'],
  ['activity', '🏃', 'Activity Buddies'], ['music', '🎸', 'Music & Gigs'], ['food', '🍜', 'Food Explorers'],
])
export const INTERESTS = make_options([
  ['kpop', '🇰🇷', 'K-pop'], ['photography', '📷', 'Photography'], ['coffee', '☕', 'Coffee'],
  ['music', '🎵', 'Live Music'], ['hiking', '🥾', 'Hiking'], ['gaming', '🎮', 'Gaming'],
  ['travel', '✈️', 'Travel'], ['art', '🎨', 'Art'], ['films', '🎬', 'Films'], ['books', '📚', 'Books'],
  ['fitness', '💪', 'Fitness'], ['cooking', '🍳', 'Cooking'], ['dance', '💃', 'Dance'],
  ['sports', '🏀', 'Sports'], ['volunteering', '🤝', 'Volunteering'], ['study', '📝', 'Study Groups'], ['food', '🍜', 'Food'],
])
export const ONBOARDING_STEPS = ONBOARDING_FLOW
export const PICKER_OPTIONS = {
  majors: ['Business', 'Computer Science', 'Engineering', 'Medicine', 'Finance', 'Sciences', 'Data Science', 'Economics', 'Information Technology', 'Design', 'Law', 'Architecture', 'Psychology', 'Media', 'Education'],
  countries: ['China', 'Hong Kong', 'Singapore', 'Malaysia', 'Korea', 'Japan', 'Taiwan', 'India', 'Indonesia', 'Vietnam', 'Thailand', 'Philippines', 'United States', 'United Kingdom', 'Canada', 'Australia', 'France', 'Germany'],
  mbti: ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'],
  religion: ['Prefer not to say', 'Non-religious', 'Atheist', 'Christian', 'Catholic', 'Buddhist', 'Islam', 'Hindu', 'Taoism'],
  drinking: ['Never', 'Occasionally', 'Socially', 'Regularly'],
  smoking: ['Never', 'Occasionally', 'Socially', 'Regularly', 'Trying to quit'],
  clubs: ['Photo Society', 'Sports Team', 'Music Club', 'Debate Society', 'Volunteer Group', 'Hiking Club', 'None'],
  bio_fonts: ['Poppins', 'Playfair Display', 'Caveat', 'Permanent Marker', 'Anton'],
}
const songs = [
  ['beautiful-things', 'Beautiful Things', 'Benson Boone'], ['espresso', 'Espresso', 'Sabrina Carpenter'],
  ['birds', 'BIRDS OF A FEATHER', 'Billie Eilish'], ['good-luck-babe', 'Good Luck, Babe!', 'Chappell Roan'],
  ['training-season', 'Training Season', 'Dua Lipa'], ['risk-it-all', 'Risk It All', 'Bruno Mars'],
  ['love-me-not', 'Love Me Not', 'Ravyn Lenae'], ['stupid-song', 'stupid song', 'Olivia Rodrigo'],
  ['stateside', 'Stateside', 'PinkPantheress'], ['beauty-beat', 'Beauty And A Beat', 'Justin Bieber'],
].map(([song_id, title, artist]) => ({ song_id, title, artist, cover_url: `/static/assets/songs/${song_id}.jpg`, audio_id: null }))
const profile = (user_id, user_name, university, avatar, extra = {}) => ({
  user_id, user_name, university, avatar_url: head(avatar), age: null, major: '', mbti: '', height_cm: null,
  country: [], degree: '', year: '', graduation_year: '', gender: '', pronouns: '', languages: [], clubs: '',
  religion: '', drinking: '', smoking: '', location: '', bio: '', bio_font: 'Caveat', bio_audio_id: null,
  photo_ids: [], goal_ids: [], interest_ids: [], icebreaker_ids: [], song_id: null,
  verification_status: 'verified', discoverable: false, deleted: false, ...extra,
})
const discover_asset = (slug, filename) => `/static/assets/discover/${slug}/${filename}`
// 三位活动参加者使用虚构测试资料、独立合成录音和已有授权的校园照片。
const CAMPUS_PARTICIPANTS = [
  {
    slug: 'jordan', name: 'Jordan Ellis', avatar: 'jordan-av', age: 23, university: 'HKU', major: 'Architecture', height_cm: 179,
    languages: ['English'], goal_ids: ['activity', 'friends'], interest_ids: ['art', 'photography'],
    album: [discover_asset('jordan', 'photo-1.jpg'), discover_asset('jordan', 'photo-2.jpg'), discover_asset('jordan', 'photo-3.jpg')],
    duration_ms: 10416,
    transcript: "On Sunday I take my sketchbook to the steps by the library. Last week a sparrow sat still long enough for a whole drawing. Where would you stop to sketch?",
  },
  {
    slug: 'alex', name: 'Alex', avatar: 'participant-38b22b41', age: 21, university: 'CityU', major: 'Engineering', height_cm: 174,
    languages: ['English', 'Cantonese'], goal_ids: ['activity', 'food'], interest_ids: ['sports', 'food'],
    album: [discover_asset('alex', 'photo-1.jpg'), discover_asset('alex', 'photo-2.jpg'), discover_asset('alex', 'photo-3.jpg')],
    duration_ms: 12936,
    transcript: "My ideal Sunday starts with doubles on the badminton court. I usually bring extra rackets, and afterwards we split dumplings by the lawn. Would you join the game or just come for lunch?",
  },
  {
    slug: 'zoe', name: 'Zoe', avatar: 'participant-92ddcb8c', age: 22, university: 'PolyU', major: 'Design', height_cm: 166,
    languages: ['English', 'Mandarin'], goal_ids: ['activity', 'friends'], interest_ids: ['cooking', 'photography'],
    album: [discover_asset('zoe', 'photo-1.jpg'), discover_asset('zoe', 'photo-2.jpg'), discover_asset('zoe', 'photo-3.jpg')],
    duration_ms: 11760,
    transcript: "On Sunday I pick a recipe from my grandmother's notebook and pack a picnic. The sesame noodles travel best. What would you bring to share on the lawn?",
  },
]
export const CAMPUS_PARTICIPANT_IDS = CAMPUS_PARTICIPANTS.map(person => 'user_' + person.slug)
const DISCOVER_PROFILE_CONFIGS = [
  {
    user_id: 'user_zane', slug: 'zane', user_name: 'Zane', age: 22, university: 'HKUST', major: 'Engineering', mbti: 'ESTP', height_cm: 184,
    country: ['United States'], year: 'Year 3', graduation_year: '2027', gender: 'Man', pronouns: 'he / him', languages: ['English'], clubs: 'Sports Team',
    religion: 'Prefer not to say', drinking: 'Socially', smoking: 'Never', location: 'Clear Water Bay',
    bio: 'Basketball, running, weekend hikes, and the search for the best post-workout meal.',
    goal_ids: ['activity', 'food', 'friends'], interest_ids: ['sports', 'fitness', 'hiking', 'food'],
    questions: ['What hidden food spot should I try next?', 'What is your ideal weekend hike?', 'Which sport could you play all afternoon?'],
    duration_ms: 14328,
    byte_size: 229248,
    transcript: "You have to try the little dai pai dong down the hill from the sports hall. Plastic stools, no menu in English, but the fish ball noodles after training are unreal. I go there every Friday. What is your post-workout spot?",
    focal_points: ['50% 50%', '50% 50%', '50% 50%'],
  },
  {
    user_id: 'user_linden', slug: 'linden', user_name: 'Linden', age: 21, university: 'HKU', major: 'Design', mbti: 'INFP', height_cm: 181,
    country: ['United Kingdom'], year: 'Year 2', graduation_year: '2028', gender: 'Man', pronouns: 'he / him', languages: ['English'], clubs: 'Photo Society',
    religion: 'Non-religious', drinking: 'Occasionally', smoking: 'Never', location: 'Pok Fu Lam',
    bio: 'Usually carrying a camera, a pair of headphones, and no reason to rush sunset.',
    goal_ids: ['coffee', 'music', 'friends'], interest_ids: ['photography', 'music', 'art', 'travel'],
    questions: ['What song have you had on repeat lately?', 'Where is your favorite place to watch sunset?', 'What would you photograph on a free afternoon?'],
    duration_ms: 15600,
    byte_size: 249600,
    transcript: "Lately it is \"Birds of a Feather\" on repeat. I put it on every sunset walk and somehow it still hits the same. I have probably played it forty times this week. What song are you stuck on right now?",
    focal_points: ['50% 50%', '50% 50%', '50% 50%'],
  },
  {
    user_id: 'user_evan', slug: 'evan', user_name: 'Evan', age: 22, university: 'CUHK', major: 'Media', mbti: 'ENTP', height_cm: 179,
    country: ['United Kingdom'], year: 'Year 3', graduation_year: '2027', gender: 'Man', pronouns: 'he / him', languages: ['English'], clubs: 'Film Society',
    religion: 'Prefer not to say', drinking: 'Occasionally', smoking: 'Never', location: 'Sha Tin',
    bio: 'Movie nights, improvised recipes, and spontaneous plans are my favorite combination.',
    goal_ids: ['food', 'friends', 'activity'], interest_ids: ['films', 'cooking', 'travel', 'food'],
    questions: ['Which film never gets old for you?', 'What dish should everyone know how to cook?', 'Are you more stay-in or spontaneous-day-out?'],
    duration_ms: 13560,
    byte_size: 216960,
    transcript: "For me it is Spirited Away. I have watched it maybe six times and I still notice something new every time. The train scene gets me without fail. Which film could you watch on repeat?",
    focal_points: ['50% 50%', '50% 50%', '50% 50%'],
  },
  {
    user_id: 'user_coco', slug: 'coco', user_name: 'Coco', age: 20, university: 'HKBU', major: 'Design', mbti: 'ESFP', height_cm: 166,
    country: ['Singapore'], year: 'Year 2', graduation_year: '2028', gender: 'Woman', pronouns: 'she / her', languages: ['English'], clubs: 'Photography Club',
    religion: 'Prefer not to say', drinking: 'Socially', smoking: 'Never', location: 'Kowloon Tong',
    bio: 'Always ready for a new exhibition, a photo walk, or a place with something delicious.',
    goal_ids: ['campus', 'food', 'friends'], interest_ids: ['art', 'photography', 'food', 'travel'],
    questions: ['What is the funniest thing that happened to you lately?', 'Which exhibition would you visit twice?', 'Where should we go for a photo walk?'],
    duration_ms: 13944,
    byte_size: 223104,
    transcript: "Last week I laughed so hard at an exhibition that security actually came over to check on me. It was just a banana taped to a wall. I know, I know. What is the funniest thing that happened to you lately?",
    focal_points: ['50% 50%', '50% 50%', '50% 50%'],
  },
  {
    user_id: 'user_anna', slug: 'anna', user_name: 'Anna', age: 21, university: 'UC Berkeley', major: 'Psychology', mbti: 'ISFJ', height_cm: 165,
    country: ['Canada'], year: 'Year 3', graduation_year: '2027', gender: 'Woman', pronouns: 'she / her', languages: ['English'], clubs: 'Book Club',
    religion: 'Christian', drinking: 'Never', smoking: 'Never', location: 'Berkeley',
    bio: 'A quiet-day person who is happiest with a book, a playlist, and a good cup of coffee.',
    goal_ids: ['coffee', 'friends', 'study'], interest_ids: ['books', 'music', 'coffee', 'study'],
    questions: ['Which book stayed with you after you finished it?', 'What makes a conversation feel easy?', 'How do you spend a perfect quiet afternoon?'],
    duration_ms: 15480,
    byte_size: 247680,
    transcript: "The Midnight Library stayed with me for weeks. I kept thinking about all the lives I did not choose, and it made me look at my own choices differently. Have you read a book that changed how you see things?",
    focal_points: ['50% 50%', '50% 50%', '50% 50%'],
  },
  {
    user_id: 'user_bella', slug: 'bella', user_name: 'Bella', age: 22, university: 'UCLA', major: 'International Business', mbti: 'ISTP', height_cm: 170,
    country: ['United Kingdom'], year: 'Year 3', graduation_year: '2027', gender: 'Woman', pronouns: 'she / her', languages: ['English'], clubs: 'Travel Club',
    religion: 'Non-religious', drinking: 'Occasionally', smoking: 'Never', location: 'Los Angeles',
    bio: 'Equally happy planning the next trip or wandering through town with nowhere to be.',
    goal_ids: ['activity', 'friends', 'language'], interest_ids: ['travel', 'photography', 'food', 'hiking'],
    questions: ['What new thing would you try this month?', 'Which city would you happily get lost in?', 'What deserves your full attention every time?'],
    duration_ms: 15312,
    byte_size: 244992,
    transcript: "This month I want to try surfing. I have never even stood on a board, but I keep watching videos and thinking, why not. If I fall off ten times, at least it will be a good story. What new thing would you try?",
    focal_points: ['50% 50%', '50% 50%', '50% 50%'],
  },
]
export const DISCOVER_PROFILE_IDS = Object.freeze(DISCOVER_PROFILE_CONFIGS.map((item) => item.user_id))
export function create_seed(now = Date.now()) {
  const me = TEST_USER_ID
  const common_goals = ['friends', 'study', 'coffee', 'language', 'campus']
  const users = [
    profile(me, 'Ethan', 'HKUST', 'me', { bio_audio_id: ETHAN_INTRO.media_id, age: 22, major: 'Interaction Design', mbti: 'INFP', height_cm: 178,
      country: ['China'], year: 'Year 3', graduation_year: '2027', gender: 'Man', pronouns: 'he / him', languages: ['English'], clubs: 'Photo Society',
      religion: 'Prefer not to say', drinking: 'Occasionally', smoking: 'Never',
      bio: 'Always looking for good coffee, new photo spots, and people to explore campus with.',
      goal_ids: common_goals, interest_ids: ['photography', 'coffee', 'music'], song_id: 'espresso' }),
    profile('user_chloe', 'Chloe Lin', 'HKUST', 'maya-av', { voice_intro: { audio_id: 'voice_chloe_sunday', question_id: 'user_chloe_q_0', audio_url: discover_asset('chloe', 'voice-intro.mp3'), duration_ms: 10475, synthetic: true,
        transcript: "Hey, I'm Chloe. My ideal Sunday starts with an iced coffee by the window. Give me ten minutes and I'll have twelve photos of the light on my cup. Where would you take the photo club next?" },
      age: 21, major: 'Business', mbti: 'ENFP', height_cm: 168,
      country: ['Singapore'], drinking: 'Socially', smoking: 'Never', religion: 'Buddhist', clubs: 'Photography Club', location: 'Clear Water Bay',
      goal_ids: common_goals, interest_ids: ['photography', 'coffee', 'music'], song_id: 'birds', discoverable: true,
      bio: 'Design student who loves quiet cafés. Looking for genuine campus friendships.' }),
    profile('user_liam', 'Liam Park', 'Stanford', 'liam-av', { voice_intro: { audio_id: 'voice_liam_sunday', question_id: 'user_liam_q_0', audio_url: discover_asset('liam', 'voice-intro.mp3'), duration_ms: 10266, synthetic: true,
        transcript: "I'm Liam. On Sunday I'd take my film camera up the trail behind campus. I've got one shot left on this roll, so I'd save it for the ridge. After that? Noodles. Definitely noodles." },
      age: 22, height_cm: 181, languages: ['English'], major: 'Comp Sci', mbti: 'INTJ', bio: 'Film photographer, weekend hiker, always down for a late-night noodle run.',
      goal_ids: ['activity', 'music', 'food'], interest_ids: ['photography', 'hiking', 'films'], discoverable: true }),
    profile('user_lina', 'Lina', 'HKU', 'maya-full', { voice_intro: { audio_id: 'voice_lina_sunday', question_id: 'user_lina_q_0', audio_url: discover_asset('lina', 'voice-intro.mp3'), duration_ms: 10867, synthetic: true,
        transcript: "Hi, I'm Lina. I'd put on a podcast and walk down to Kennedy Town for an egg tart. I always pause the episode for that first bite. What's the one dessert you'd cross town for?" },
      age: 21, major: 'Psychology', mbti: 'INFJ', height_cm: 165,
      country: ['Malaysia'], drinking: 'Never', smoking: 'Never', religion: 'Christian', clubs: 'Psychology Society',
      goal_ids: common_goals, interest_ids: ['photography', 'coffee', 'music'], song_id: 'good-luck-babe', discoverable: true,
      location: 'Pok Fu Lam', bio: 'Psych student who loves long walks, podcasts, and trying every dessert place in Kennedy Town.' }),
    ...CAMPUS_PARTICIPANTS.map(person => {
      const id = 'user_' + person.slug
      return profile(id, person.name, person.university, person.avatar, {
        age: person.age, major: person.major, height_cm: person.height_cm, languages: person.languages,
        goal_ids: person.goal_ids, interest_ids: person.interest_ids, discoverable: true,
        voice_intro: {
          audio_id: id + '_sunday', question_id: id + '_q_0', audio_url: discover_asset(person.slug, 'voice-intro.mp3'),
          duration_ms: person.duration_ms, transcript: person.transcript, synthetic: true, published_at: Date.UTC(2026, 11, 2),
        },
      })
    }),
    ...DISCOVER_PROFILE_CONFIGS.map((item, discover_order) => profile(item.user_id, item.user_name, item.university, 'me', {
      age: item.age, major: item.major, mbti: item.mbti, height_cm: item.height_cm, country: item.country, year: item.year, graduation_year: item.graduation_year,
      gender: item.gender, pronouns: item.pronouns, languages: item.languages, clubs: item.clubs, religion: item.religion, drinking: item.drinking, smoking: item.smoking,
      location: item.location, bio: item.bio, goal_ids: item.goal_ids, interest_ids: item.interest_ids, discoverable: true, discover_order,
      avatar_url: discover_asset(item.slug, 'avatar.jpg'),
      voice_intro: {
        audio_id: `voice_${item.slug}_q_0`,
        question_id: `${item.user_id}_q_0`,
        audio_url: discover_asset(item.slug, 'voice-intro.mp3'),
        duration_ms: item.duration_ms,
        byte_size: item.byte_size,
        transcript: item.transcript,
        synthetic: true,
      },
    })),
    ...AVATAR_PROFILES.map(({ questions, ...item }, index) => profile(item.user_id, item.user_name, item.university, 'me', {
      ...item, discoverable: true, discover_order: DISCOVER_PROFILE_CONFIGS.length + index,
    })),
  ]
  const profile_photos = []
  const icebreakers = []
  for (const user of users) {
    const discover_config = DISCOVER_PROFILE_CONFIGS.find((item) => item.user_id === user.user_id)
    const avatar_config = AVATAR_PROFILES.find((item) => item.user_id === user.user_id)
    const classic_slug = { user_chloe: 'chloe', user_liam: 'liam', user_lina: 'lina' }[user.user_id]
    if (classic_slug) user.avatar_url = discover_asset(classic_slug, 'avatar.jpg')
    const participant = CAMPUS_PARTICIPANTS.find(person => 'user_' + person.slug === user.user_id)
    let images = [user.avatar_url]
    if (participant) {
      images = participant.album
    } else if (classic_slug || discover_config) {
      const slug = classic_slug || discover_config.slug
      images = [1, 2, 3].map(index => discover_asset(slug, `photo-${index}.jpg`))
    }
    user.photo_ids = images.map((media_url, position) => {
      const photo_id = `${user.user_id}_photo_${position}`
      profile_photos.push({ photo_id, user_id: user.user_id, media_url, position, ...(discover_config ? { focal_point: discover_config.focal_points[position] } : {}) })
      return photo_id
    })
    user.icebreaker_ids = (discover_config?.questions || avatar_config?.questions || ['What’s your ideal Sunday?', 'Which song is on repeat?', 'Best hidden spot on campus?']).map((text, position) => {
      const question_id = `${user.user_id}_q_${position}`
      icebreakers.push({ question_id, user_id: user.user_id, text: user.user_id === me && position === 0 ? 'How would you spend your ideal weekend?' : text, position })
      return question_id
    })
  }
  const event_rows = [
    ['picnic', 'Sunset Picnic', 'Central Lawn', 'Social', 'HKUST'],
    ['sketch', 'Coffee & Sketch', 'Art Studio', 'Arts', 'PolyU'],
    ['badminton', 'Beginner Badminton', 'Sports Hall', 'Sports', 'CityU'],
    ['mic', 'Open Mic Night', 'Student Center', 'Music', 'HKBU'],
    ['yoga', 'Sunset Yoga', 'Seafront Deck', 'Sports', 'PolyU'],
    ['language', 'Language Exchange', 'Library Café', 'Social', 'HKU'],
    ['games', 'Board Game Social', 'Common Room', 'Social', 'CUHK'],
    ['hike', 'Hiking: Clear Water Bay', 'North Gate', 'Outdoors', 'HKUST'],
    ['film', 'Rooftop Film Night', 'LG7 Rooftop', 'Arts', 'HKUST'],
    ['dumpling', 'Dumpling Workshop', 'Hall 5 Kitchen', 'Food', 'CityU'],
    ['photowalk', 'Campus Photo Walk', 'Main Gate', 'Arts', 'HKU'],
    ['karaoke', 'Karaoke Night', 'Red Bird', 'Music', 'HKUST'],
    ['startup', 'Startup Coffee Chat', 'Entrepreneurship Ctr', 'Career', 'CUHK'],
    ['football', 'Pickup Football', 'Main Field', 'Sports', 'CUHK'],
    ['market', 'HKUST Night Market', 'Atrium Piazza', 'Social', 'HKUST'],
    ['study', 'Study Jam: Finals Prep', 'Library L3', 'Study', 'HKU'],
    ['run', 'Campus Run Club', 'Seafront Track', 'Sports', 'HKUST'],
    ['food-fair', 'Cultural Food Fair', 'Atrium', 'Food', 'HKBU'],
    ['robotics', 'Robotics Demo Day', 'Academic Bldg', 'Tech', 'CityU'],
    ['jazz', 'Jazz on the Piazza', 'Piazza', 'Music', 'HKBU'],
    ['volunteer', 'Volunteer Beach Clean', 'Clear Water Bay', 'Volunteering', 'HKUST'],
    ['chess', 'Chess Club Meetup', 'Room 2404', 'Social', 'PolyU'],
  ]
  // Concrete fixture dates in the source campus timezone. Existing saves are never reseeded.
  const campus_midnight = Math.floor((now + 8 * 3600000) / 86400000) * 86400000 - 8 * 3600000
  const source_times = { picnic: [0, 17.5], mic: [0, 20], yoga: [0, 18.5], sketch: [1, 14] }
  const weekdays = { badminton: 5, language: 5, games: 6, hike: 0, film: 4, dumpling: 3, photowalk: 5, karaoke: 5, startup: 4, football: 6, market: 6, study: 1, run: 2, 'food-fair': 0, robotics: 3, jazz: 3, volunteer: 6, chess: 4 }
  const hours = { film: 20, dumpling: 19, photowalk: 16.5, market: 18, 'food-fair': 12, robotics: 15 }
  // Shared events use the first source detail lookup; badminton retains the existing full-capacity fixture.
  const capacities = { picnic: 20, mic: 34, yoga: 20, sketch: 20, badminton: 2, language: 30, games: 37, hike: 44, film: 46, dumpling: 26, photowalk: 29, karaoke: 30, startup: 37, football: 44, market: 72, study: 20, run: 23, 'food-fair': 120, robotics: 55, jazz: 30, volunteer: 37, chess: 44 }
  const events = event_rows.map(([key, title, location, category, university], index) => {
    const [offset, hour] = source_times[key] || [(weekdays[key] - new Date(campus_midnight + 8 * 3600000).getUTCDay() + 7) % 7, hours[key] || 17]
    const starts_at = campus_midnight + offset * 86400000 + hour * 3600000
    return { event_id: `event_${key}`, title, location, category, organizer_id: 'organizer_' + university.toLowerCase(), description: '', image_url: EVENT_COVERS[`event_${key}`].image_url,
      starts_at, ends_at: starts_at + 7200000, time_zone: 'Asia/Hong_Kong', feed_order: key === 'mic' ? 1 : key === 'yoga' ? 2 : index + 3,
      featured_tab: key === 'picnic' ? 'Today' : key === 'film' ? 'This week' : key === 'market' ? 'Joined' : null,
      capacity: capacities[key], university, price: 0, address: location,
      latitude: null, longitude: null, schedule: [], notes: '', accessibility: '', weather_plan: '' }
  })
  const universities = new Set(events.map(event => event.university))
  const organizers = Array.from(universities, university => ({
    organizer_id: 'organizer_' + university.toLowerCase(), name: university + ' Student Union',
    avatar_url: '', description: '', update_text: '',
  }))
  Object.assign(events[0], { description: 'Bring a snack, meet someone new, and watch the sunset together.',
    schedule: [{ label: 'Meet & mingle', offset_minutes: 0, description: 'Grab a spot on the lawn and say hi' }, { label: 'Icebreaker games', offset_minutes: 30, description: 'Small groups of 4–5, mixed faculties' }, { label: 'Sunset', offset_minutes: 65, description: 'Golden hour over Clear Water Bay' }],
    notes: 'Free to join. Bring a picnic mat. English & Cantonese.', accessibility: 'Step-free access', weather_plan: 'Moves indoors if it rains' })
  const memberships = ['user_chloe', 'user_alex', 'user_zoe'].map((user_id) => ({ membership_id: `member_picnic_${user_id}`, event_id: 'event_picnic', user_id, status: 'joined', joined_at: now - 86400000 }))
  memberships.push(...['user_alex', 'user_zoe'].map((user_id) => ({ membership_id: `member_badminton_${user_id}`, event_id: 'event_badminton', user_id, status: 'joined', joined_at: now })))
  const campus_event_ids = ['event_sketch', 'event_photowalk', 'event_language', 'event_mic', 'event_yoga', 'event_games', 'event_hike', 'event_film', 'event_dumpling', 'event_run']
  memberships.push(...AVATAR_PROFILES.map((person, index) => ({ membership_id: `member_catalog_${person.user_id}`, event_id: campus_event_ids[index % campus_event_ids.length], user_id: person.user_id, status: 'joined', joined_at: now - (index + 1) * 3600000 })))
  return clone_data({
    schema_version: SCHEMA_VERSION, revision: 0, updated_at: now, environment: 'fixture',
    app_consent: { revision: null, accepted_at: null },
    accounts: [{ account_id: TEST_ACCOUNT_ID, user_id: me, email: TEST_EMAIL, status: 'active', auth_provider: 'fixture', credential_hash: '1048c6721624beee8dee35c9f99a8024b9d7fa1272b7d5d5246296f85032f9a2' }],
    session: { account_id: TEST_ACCOUNT_ID, current_user_id: me, expires_at: now + 30 * 86400000 }, users,
    goals: GOALS, interests: INTERESTS, songs, picker_options: PICKER_OPTIONS, onboarding_steps: ONBOARDING_STEPS,
    profile_photos, icebreakers, media_files: [{ ...ETHAN_INTRO, created_at: now }, { ...HOME_REQUEST_AUDIO, created_at: now - 3600000 }],
    relationships: [[me, 'user_chloe'], ['user_chloe', me]].map(([from_user_id, to_user_id], index) => ({ relationship_id: `rel_seed_${index}`, from_user_id, to_user_id, created_at: now })),
    // The source-shaped request ID stays stable for route/interaction traceability;
    // its normalized sender is Grace, who owns an independent portrait fixture.
    requests: [{ request_id: HOME_REQUEST_ID, sender_id: HOME_REQUEST_USER_ID, recipient_id: me, question_id: `${me}_q_0`, question_text: 'How would you spend your ideal weekend?', kind: 'voice', text: '', audio_id: HOME_REQUEST_AUDIO.media_id, status: 'pending', created_at: now - 3600000, resolved_at: null }],
    match_sessions: [{ match_id: 'match_liam', owner_user_id: me, candidate_id: 'user_liam', status: 'found', created_at: now, started_at: now, expires_at: now + 45000, priority_until: null, paused_at: null, self_accepted: false, peer_accepted: false, queue_position: null, estimated_wait_seconds: null, fixture: true }],
    match_preferences: [{ owner_user_id: me, age_min: 18, age_max: 30, height_min: 100, height_max: 250, distance_max: 100, university: 'All', major: 'All', interest_ids: ['photography'], must_share_interest: false, interest_mode: 'Similar interests', mbti: 'All', religion: 'All', drinking: 'All', gender: 'Everyone', language: 'English', goal_id: 'activity' }],
    quota_policy: QUOTA_POLICY, match_quota: [], match_distances: generated_match_distances(),
    events, memberships, organizers,
    event_preferences: [{ owner_user_id: me, reminder_by_event: {}, blocked_organizer_ids: [] }],
    call_sessions: [],
    conversations: [{ conversation_id: 'conversation_chloe', kind: 'direct', participant_ids: [me, 'user_chloe'], event_id: null }, { conversation_id: 'group_picnic', kind: 'group', participant_ids: [], event_id: 'event_picnic' }],
    messages: ['Hey! Your photowalk answer made me smile.', 'We should find a new spot on campus.', 'The garden near the library is underrated.', 'Tomorrow after class?', 'I’m in ✨'].map((body, index) => ({ message_id: `message_chloe_${index}`, conversation_id: 'conversation_chloe', sender_id: index % 2 ? me : 'user_chloe', kind: 'text', body, media_id: null, sent_at: now - (5 - index) * 60000, read_by: index === 4 ? ['user_chloe'] : [me, 'user_chloe'] })),
    coin_packages: ACTIVE_COIN_PACKAGES.map(pack => ({ ...pack })),
    coin_transactions: [300, -20, -10, -10].map((amount, index) => ({ transaction_id: `txn_seed_${index}`, owner_user_id: me, business_key: `seed_${index}`, amount, kind: amount > 0 ? 'purchase' : 'spend', status: 'completed', created_at: now - (4 - index) * 86400000, related_id: null, fixture: true })),
    purchase_requests: [], blocked_users: [{ block_id: 'block_jordan', owner_user_id: me, user_id: 'user_jordan', created_at: now }], reports: [], drafts: [], support_requests: [], operation_receipts: [],
    settings: [{ owner_user_id: me, language: 'en-US', muted_direct_user_ids: [], notifications: { master: true, requests: true, accepted: true, messages: true, auto_match: true, events: true, organizer: true, calls: true, product: false }, privacy: { discover_visible: true, auto_match_visible: true, show_online: true, show_year: true, show_field: true, show_mutual: true, allow_voice: true, allow_video: true, event_visible: true } }],
    auth_flow: { flow_id: 'auth_flow_fixture', step: 'welcome', email: '', verification_request_id: null, pending_registration_account_id: null, password_reset: null, agreements: { age: false, student: false, terms: false, privacy: false, community: false }, profile_draft: {} },
    legacy_archive: null,
  })
}
