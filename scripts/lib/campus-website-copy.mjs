// 在导出时写入双语文案，离线页面和搜索引擎均可直接读取。
export function renderCampusCopy({ html, lang, name, content }) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const copy = content.campus[lang]
  const marketing = content.marketing[lang]
  const about = content.legal[lang]
  const one = selector => doc.querySelector(selector)
  // 只替换直接文本节点，保留标题配色、按钮编号、图标和换行。
  function write(selector, ...values) {
    const element = one(selector)
    if (!element) throw new Error('Missing website element: ' + selector)
    const nodes = [...element.childNodes].filter(node => node.nodeType === 3 && node.textContent.trim())
    if (nodes.length !== values.length) throw new Error('Unexpected text layout: ' + selector)
    nodes.forEach((node, i) => { node.textContent = values[i] })
  }
  function section(selector, title, body, heading = 'h2') {
    write(selector + ' ' + heading, title)
    write(selector + ' p', body)
  }

  write('.footer-top > p', copy.footer)
  if (name === 'index') {
    if (lang === 'fr') {
      for (const image of doc.querySelectorAll('main img[src]')) {
        const src = image.getAttribute('src')
        image.setAttribute('src', src.replace(/\/(friends|discover|profile|icebreaker|events)\.png$/, '/$1-fr.png'))
      }
    }
    doc.title = marketing.pageTitle
    one('meta[name="description"]').content = marketing.description
    one('meta[property="og:title"]').content = marketing.pageTitle
    one('meta[property="og:description"]').content = marketing.description
    write('.meet-copy h1', copy.headline)
    const lead = one('.meet-copy .campus-lead') || doc.createElement('p')
    lead.className = 'campus-lead'
    lead.textContent = copy.lead
    one('.meet-copy h1').after(lead)
    const imageDir = lang === 'fr' ? 'assets/images/' : '../assets/images/'
    const suffix = lang === 'fr' ? '-fr' : ''
    function setPoster(image, screen, alt) {
      image.setAttribute('src', imageDir + 'campus-' + screen + suffix + '.webp')
      image.width = 840
      image.height = 1821
      image.alt = alt
    }
    const cover = one('.meet-section')
    cover.querySelectorAll('.meet-background,.meet-avatars,.meet-fade,.meet-motion,.meet-status').forEach(node => node.remove())
    const poster = cover.querySelector('.campus-cover') || doc.createElement('img')
    poster.className = 'campus-cover'
    poster.setAttribute('fetchpriority', 'high')
    setPoster(poster, 'listen', copy.posterAlt)
    cover.append(poster)
    for (const [i, screen] of ['friends', 'discover', 'events'].entries()) {
      const image = doc.querySelectorAll('.screen-stage .screen img')[i]
      image.setAttribute('src', imageDir + screen + suffix + '.png')
      image.alt = marketing.images[screen]
    }
    write('.hero-copy h2', copy.heroHeading[0])
    write('.hero-copy h2 span', copy.heroHeading[1])
    write('.hero-copy > p', ...copy.heroLines)
    const stage = doc.querySelectorAll('.screen-stage .scribble span')
    if (stage.length !== copy.stage.length) throw new Error('Unexpected hero labels')
    stage.forEach((el, i) => { el.textContent = copy.stage[i] })
    write('.promise h2', copy.promiseHeading[0] + ' ')
    write('.promise h2 span', copy.promiseHeading[1])
    write('.promise p', copy.promiseBody)
    write('.about .eyebrow', copy.featureEyebrow)
    write('.about .section-heading h2', copy.featureHeading)
    write('.about .section-description', copy.featureIntro)
    for (const [i, panel] of copy.panels.entries()) {
      const prefix = '#panel-' + i
      write('#tab-' + i, panel.tab)
      write(prefix + ' .eyebrow', panel.label)
      write(prefix + ' h3', panel.title)
      write(prefix + ' .feature-content > p:not(.eyebrow)', panel.body)
      panel.points.forEach((point, j) => write(prefix + ' li:nth-child(' + (j + 1) + ')', point))
      setPoster(one(prefix + ' img'), ['home', 'reply', 'events'][i], panel.alt)
    }
    write('.safety-section .eyebrow', copy.safetyEyebrow)
    write('.safety-section .section-heading h2', copy.safetyHeading)
    write('.safety-section .section-description', marketing.safetyText)
    marketing.safetyItems.forEach((item, i) => section('.safety-grid article:nth-child(' + (i + 1) + ')', item.title, item.body, 'h3'))
    write('.student-copy .eyebrow', copy.studentEyebrow)
    copy.studentHeading.forEach((line, i) => write('.student-copy h2 span:nth-child(' + (i + 1) + ')', line))
    write('.student-copy > p:not(.eyebrow)', copy.studentBody)
    write('.student-caption span', copy.studentCaption)
    setPoster(one('.student-visual > img'), 'intro', copy.studentCaption)
    write('.free-note h3', marketing.freeTitle)
    write('.free-note p', marketing.freeText)
    write('.faq-section h2', copy.faqHeading)
    marketing.faqs.forEach(([q, a], i) => section('.faq-list details:nth-child(' + (i + 1) + ')', q, a, 'summary'))
    copy.download.forEach((line, i) => write('.download-inner h2 span:nth-child(' + (i + 1) + ')', line))
    write('.download-inner > p:not(.availability)', copy.downloadBody)
    html = html.replace(/<head>[\s\S]*?<\/head>/i, () => doc.head.outerHTML)
  }
  if (name === 'about') {
    write('.info-intro', copy.aboutIntro)
    write('.about-story p:first-child', about.about)
    write('.about-story h2', copy.missionHeading)
    write('.about-story p:last-child', about.missionText)
    about.values.forEach(([title, body], i) => section('.about-values section:nth-child(' + (i + 1) + ')', title, body))
  }
  if (name === 'support') {
    marketing.faqs.forEach(([q, a], i) => section('#section-' + (i + 2), q, a))
  }
  if (name === 'safety') {
    marketing.safetyItems.forEach((item, i) => section('#section-' + (i + 1), item.title, item.body))
  }
  if (['index', 'about', 'support', 'safety'].includes(name)) {
    html = html.replace(/<main\b[\s\S]*?<\/main>/i, () => one('main').outerHTML)
  }
  return html.replace(/<footer\b[\s\S]*?<\/footer>/i, () => one('footer').outerHTML)
}
