import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { detect_device_locale, get_locale, initialize_locale, locale_label, set_locale, t, format_number } from '../src/i18n/index.js'
import { computed } from 'vue'
import { create_seed } from '../src/stores/seed.js'
import { event_card } from '../src/stores/eventSelectors.js'
import { format_coin_date } from '../src/utils/coinHistory.js'

const values = new Map()
const env = (languages) => ({
  navigator: { languages, language: languages[0] },
  uni: {
    getStorageSync: key => values.get(key) || '',
    setStorageSync: (key, value) => values.set(key, value),
  },
})

assert.equal(detect_device_locale(env(['fr-FR', 'en-US'])), 'fr-FR')
assert.equal(detect_device_locale(env(['de-DE'])), 'en-US')
assert.equal(initialize_locale(env(['fr-CA'])), 'fr-FR')
assert.equal(t('Settings'), 'Réglages')
assert.equal(locale_label('en-US'), 'Anglais')

set_locale('en-US', { persist: true, env: env(['fr-FR']) })
assert.equal(get_locale(), 'en-US')
assert.equal(initialize_locale(env(['fr-FR'])), 'en-US', 'explicit selection must win over the device language')
assert.equal(t('Settings'), 'Settings')

values.clear()
assert.equal(initialize_locale(env(['fr-FR'])), 'fr-FR', 'cleared installation data must follow the device language again')

const web_values = new Map()
const web_env = {
  navigator: { languages: ['en-US'], language: 'en-US' },
  localStorage: {
    getItem: key => web_values.get(key) ?? null,
    setItem: (key, value) => web_values.set(key, value),
  },
}
set_locale('fr-FR', { persist: true, env: web_env })
assert.equal(initialize_locale(web_env), 'fr-FR', 'H5 and WKWebView keep an explicit French preference without a uni storage global')
assert.throws(() => set_locale('zh-Hant'), /Unsupported language/)

const rendered = computed(() => t('People you’ve met'))
set_locale('en-US')
assert.equal(rendered.value, 'People you’ve met')
const seed = create_seed(), before = JSON.stringify(seed)
const event = seed.events[0]
const english_date = format_coin_date(event.starts_at)
set_locale('fr-FR')
assert.equal(rendered.value, 'Vos rencontres', 'display values must react in Vue without rewriting DOM')
assert.equal(t('  Campus events  '), '  Événements du campus  ')
assert.equal(t('Write your reply to Zane…'), 'Écrivez votre réponse à Zane…')
assert.equal(t('📚 Study buddy'), '📚 Partenaire d’études')
assert.equal(t('Send text introduction?'), 'Envoyer la présentation écrite ?')
assert.equal(t('Zane: profile photo'), 'Zane : photo de profil')
assert.equal(t('Write your reply to Coffee…'), 'Écrivez votre réponse à Coffee…', 'a display name must not be translated as a catalog label')
assert.equal(t('You get 3 free matches every day — 2 left today. After that, each match costs 10 coins. You can pause or leave at any time. A match doesn’t unlock chat — you both have to accept first.').includes('You get'), false)
assert.equal(t('How would you spend your ideal weekend?'), 'Comment passerais-tu ton week-end idéal ?')
assert.equal(t(event.title), 'Pique-nique au coucher du soleil')
assert.ok(!event_card(seed, event, Date.now()).date_label.includes('PM'))
assert.notEqual(format_coin_date(event.starts_at), english_date, 'coin dates must be recomputed for the active locale')
assert.equal(format_number(1600), '1\u202f600')
assert.equal(t(2027), '2027', 'years and numeric input labels must not gain grouping separators')
assert.equal(JSON.stringify(seed), before, 'display translation must not change entities, IDs, preferences or user-authored data')
set_locale('en-US')
assert.equal(rendered.value, 'People you’ve met', 'switching back must restore source English, not retain translated DOM copy')
assert.equal(t('How would you spend your ideal weekend?'), 'How would you spend your ideal weekend?')

const bilingual_copy = [
  ['Listen to campus stories, take your time', 'Écoutez les histoires du campus à votre rythme'],
  ['Take a moment to listen, then decide.', 'Prenez le temps d’écouter, puis décidez.'],
  ['4 of 20 going', '4 participants sur 20'],
  ['0 of 20 going', 'Aucun participant sur 20'],
  ['1 of 20 going', '1 participant sur 20'],
  ['1 going · joining an event does not connect you automatically', '1 participant · participer à un événement ne vous met pas automatiquement en contact'],
  ['Join the event to say hi', 'Participez à l’activité pour dire bonjour'],
  ['Answer an Icebreaker', 'Répondre à une question brise-glace'],
  ['Send Request', 'Envoyer la demande'],
  ['10 coins', '10 pièces'],
  ['to Coffee · HKUST', 'à Coffee · HKUST'],
  ['Optional reason: No reason selected', 'Motif facultatif : Aucun motif sélectionné'],
  ['View Chloe Lin’s connection goals', 'Voir les objectifs de rencontre de Chloe Lin'],
  ['Choose Coffee by Summer', 'Choisir « Coffee » de Summer'],
  ['No photos yet', 'Aucune photo pour le moment'],
  ['Choose your avatar', 'Choisissez votre photo de profil'],
  ['12s voice introduction', 'Présentation vocale de 12 s'],
]
for (const [english, french] of bilingual_copy) {
  set_locale('fr-FR')
  assert.equal(t(english), french)
  set_locale('en-US')
  assert.equal(t(english), english)
}

// 检查随应用发布的文字，跳过开发注释和用户运行时输入的内容。
const { parse, babelParse } = createRequire(import.meta.resolve('@dcloudio/vite-plugin-uni'))('@vue/compiler-sfc')
const han = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u
function check_literals(node, file) {
  if (!node || typeof node !== 'object') return
  if (node.type === 'StringLiteral') assert.doesNotMatch(node.value, han, file)
  if (node.type === 'TemplateElement') assert.doesNotMatch(node.value.cooked || '', han, file)
  for (const child of Object.values(node)) {
    if (Array.isArray(child)) child.forEach(item => check_literals(item, file))
    else if (child && typeof child === 'object') check_literals(child, file)
  }
}
for (const name of fs.readdirSync('src', { recursive: true })) {
  if (!/\.(vue|js|json)$/.test(name)) continue
  const file = path.join('src', name)
  const source = fs.readFileSync(file, 'utf8')
  if (!han.test(source)) continue
  if (name.endsWith('.json')) {
    assert.doesNotMatch(JSON.stringify(JSON.parse(source)), han, file)
  } else if (name.endsWith('.vue')) {
    const { descriptor } = parse(source, { filename: file })
    const markup = (descriptor.template?.content || '').replace(/<!--[\s\S]*?-->/g, '')
    assert.doesNotMatch(markup, han, file)
    for (const block of [descriptor.script, descriptor.scriptSetup]) {
      if (block) check_literals(babelParse(block.content, { sourceType: 'module' }).program, file)
    }
  } else {
    check_literals(babelParse(source, { sourceType: 'module' }).program, file)
  }
}

console.log('localization tests passed')
