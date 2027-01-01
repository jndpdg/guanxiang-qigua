/**
 * 观象起卦 — browser half.
 *
 * Contributes a left-sidebar entry (`sidebar.panellist`, id `qigua`) and the
 * main-column panel it opens (`main`, key `qigua`). Everything is computed in
 * the page: no Host service, no network, no session data.
 *
 * Hand-written ModuleLoader bundle: no build step, no dependency beyond the
 * `react` the shell already provides. Colour comes from theme tokens.
 */
window.__ModuleLoader__.load({
  id: '@local/qigua',
  factory: require => {
    const React = require('react')
    const { createElement: h, useCallback, useEffect, useMemo, useRef, useState } = React

    const HEXAGRAMS = __HEXAGRAMS__
    const STROKES = __STROKES__
    const READINGS = __READINGS__
    const COMMENTARY = __COMMENTARY__
    const TRAD_MAP = __TRAD_MAP__
    const SOLAR_TERMS = __SOLAR_TERMS__
    const LUNAR = __LUNAR__
    const ENGLISH = __ENGLISH__
    const READINGS_EN = __READINGS_EN__
    const REGIONS = __REGIONS__
    const CASE_LIBRARY = __CASES__
    const VIDEO_RESOURCES = __VIDEOS__
    const NI_METHOD = __NI_METHOD__
    const SOURCES = __SOURCES__
    const RULES = __RULES__
    const CEZI_POEMS = __CEZI_POEMS__
    const CEZI_TABLE = __CEZI_TABLE__

    function findRegion(name) {
      const normalize = value => String(value || '').replace(/[市省区县]/g, '').trim()
      return REGIONS.find(region => region.name === name) ||
        REGIONS.find(region => normalize(region.name) === normalize(name))
    }
    const TRAD_REVERSE = Object.fromEntries(Object.entries(TRAD_MAP).map(([simp, trad]) => [trad, simp]))

    const NS = 'qigua'
    const PANEL_ID = 'qigua'
    const HISTORY_KEY = 'dsh.qigua.history.v1'
    const REMINDER_KEY = 'dsh.qigua.reminders.v1'
    const AUTO_KEY = 'dsh.qigua.auto.v1'
    const USER_CASES_KEY = 'dsh.qigua.user-cases.v1'
    const CORRECTIONS_KEY = 'dsh.qigua.corrections.v1'
    const QA_KEY = 'dsh.qigua.qa-library.v1'
    const SETTINGS_KEY = 'dsh.qigua.settings.v1'
    const HISTORY_MAX = 50
    const TEXT_MAX = 60

    // 先天八卦数：乾一、兑二、离三、震四、巽五、坎六、艮七、坤八。
    // bits are bottom → top.
    const TRIGRAMS = [
      { n: 1, name: '乾', pinyin: 'qián', symbol: '☰', nature: '天', element: '金', bits: [1, 1, 1], family: '父', body: '首', animal: '马', direction: '西北', season: '秋' },
      { n: 2, name: '兑', pinyin: 'duì', symbol: '☱', nature: '泽', element: '金', bits: [1, 1, 0], family: '少女', body: '口', animal: '羊', direction: '西', season: '秋' },
      { n: 3, name: '离', pinyin: 'lí', symbol: '☲', nature: '火', element: '火', bits: [1, 0, 1], family: '中女', body: '目', animal: '雉', direction: '南', season: '夏' },
      { n: 4, name: '震', pinyin: 'zhèn', symbol: '☳', nature: '雷', element: '木', bits: [1, 0, 0], family: '长男', body: '足', animal: '龙', direction: '东', season: '春' },
      { n: 5, name: '巽', pinyin: 'xùn', symbol: '☴', nature: '风', element: '木', bits: [0, 1, 1], family: '长女', body: '股', animal: '鸡', direction: '东南', season: '春夏' },
      { n: 6, name: '坎', pinyin: 'kǎn', symbol: '☵', nature: '水', element: '水', bits: [0, 1, 0], family: '中男', body: '耳', animal: '豕', direction: '北', season: '冬' },
      { n: 7, name: '艮', pinyin: 'gèn', symbol: '☶', nature: '山', element: '土', bits: [0, 0, 1], family: '少男', body: '手', animal: '狗', direction: '东北', season: '冬春' },
      { n: 8, name: '坤', pinyin: 'kūn', symbol: '☷', nature: '地', element: '土', bits: [0, 0, 0], family: '母', body: '腹', animal: '牛', direction: '西南', season: '夏秋' },
    ]

    const CATEGORIES = [
      { id: 'general', key: 'category.general', advice: 'category.generalAdvice', useGod: '' },
      { id: 'career', key: 'category.career', advice: 'category.careerAdvice', useGod: '官鬼' },
      { id: 'wealth', key: 'category.wealth', advice: 'category.wealthAdvice', useGod: '妻财' },
      { id: 'love', key: 'category.love', advice: 'category.loveAdvice', useGod: '妻财' },
      { id: 'health', key: 'category.health', advice: 'category.healthAdvice', useGod: '官鬼' },
      { id: 'study', key: 'category.study', advice: 'category.studyAdvice', useGod: '父母' },
      { id: 'travel', key: 'category.travel', advice: 'category.travelAdvice', useGod: '父母' },
      { id: 'lost', key: 'category.lost', advice: 'category.lostAdvice', useGod: '妻财' },
      { id: 'legal', key: 'category.legal', advice: 'category.legalAdvice', useGod: '官鬼' },
    ]

    const BAGUA_LAYOUTS = {
      xiantian: [['巽', '乾', '兑'], ['坎', '☯', '离'], ['艮', '坤', '震']],
      houtian: [['巽', '离', '坤'], ['震', '☯', '兑'], ['艮', '坎', '乾']],
    }

    const GLOSSARY = [      ['本卦', '当下所得的卦，看事情的起点与现状。'],
      ['互卦', '由本卦二至五爻组成，看事情中段的隐情与转折。'],
      ['变卦', '动爻变化后所得的卦，看事情的归宿与后续。'],
      ['错卦', '六爻全部阴阳互换，看事情的对立面与另一面可能。'],
      ['综卦', '六爻上下颠倒，看从对方或相反角度看同一件事。'],
      ['体卦', '不动、代表自己或主体的那一卦。'],
      ['用卦', '含动爻、代表事情或对方的那一卦。'],
      ['动爻', '发生变化的爻，是全卦的“机”，提示事情的关键。'],
      ['先天数', '乾一、兑二、离三、震四、巽五、坎六、艮七、坤八。'],
      ['应期', '依动爻、卦数与五行推的参考时间，不是确定日期。'],
    ]

    const MESSAGE_GUA = [
      { branch: '子', name: '复' }, { branch: '丑', name: '临' }, { branch: '寅', name: '泰' },
      { branch: '卯', name: '大壮' }, { branch: '辰', name: '夬' }, { branch: '巳', name: '乾' },
      { branch: '午', name: '姤' }, { branch: '未', name: '遁' }, { branch: '申', name: '否' },
      { branch: '酉', name: '观' }, { branch: '戌', name: '剥' }, { branch: '亥', name: '坤' },
    ]

    const CASES = [      { title: '乾 · 初九', text: '潜龙勿用。时机未到，才德再高也宜藏锋养晦；不是不用，而是等待可用之时。' },
      { title: '坤 · 六二', text: '直方大，不习无不利。守住正直、方正、厚实，不必刻意造作，自然无往不利。' },
      { title: '屯 · 初九', text: '磐桓，利居贞，利建侯。开局受阻时先立根基、找帮手，不宜孤军硬闯。' },
      { title: '蒙 · 卦辞', text: '匪我求童蒙，童蒙求我。求学、问事要主动且诚；反复轻慢地问，反而得不到真答案。' },
      { title: '泰 · 九三', text: '无平不陂，无往不复。顺境里要预留回旋，盛极必转，居安思危。' },
      { title: '否 · 上九', text: '倾否，先否后喜。闭塞到尽头会翻转；守住底线，等通道重新打开。' },
      { title: '谦 · 九三', text: '劳谦，君子有终，吉。有功而不自居，肯做实事的人，最后会有好结果。' },
      { title: '复 · 初九', text: '不远复，无祗悔，元吉。走偏不久就能回头，是最大的吉；怕的是不肯回头。' },
      { title: '既济 · 卦辞', text: '初吉终乱。事情做成之后最容易松懈；收尾、制度、交接比开局更考验人。' },
      { title: '未济 · 卦辞', text: '小狐汔济，濡其尾。差最后一步时最危险；越接近成功，越要慎终如始。' },
      { title: '咸 · 九四', text: '贞吉悔亡，憧憧往来，朋从尔思。感情与合作贵在真诚专一，反复算计只会扰乱人心。' },
      { title: '恒 · 九三', text: '不恒其德，或承之羞。三天打鱼两天晒网，难以成事；守常比聪明更重要。' },
    ]

    const QUESTION_TEMPLATES = [
      { category: 'career', text: '这个工作机会该不该接？' },
      { category: 'career', text: '这次晋升/考核能否通过？' },
      { category: 'wealth', text: '这笔钱/这笔投资能否收回或获利？' },
      { category: 'love', text: '对方真实态度是什么？关系会怎么发展？' },
      { category: 'health', text: '这个病/这次治疗会如何发展？' },
      { category: 'study', text: '这次考试/申请能否通过？' },
      { category: 'travel', text: '这次出行是否顺利？' },
      { category: 'lost', text: '失物还能不能找回？大概在什么方向？' },
      { category: 'legal', text: '这场纠纷/官司会怎么发展？' },
    ]

    const TRIGRAM_BY_N = new Map(TRIGRAMS.map(t => [t.n, t]))
    const TRIGRAM_BY_BITS = new Map(TRIGRAMS.map(t => [t.bits.join(''), t]))
    const HEX_BY_BITS = new Map(HEXAGRAMS.map(g => [g.pattern.join(''), g]))

    const GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
    const OVERCOMES = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

    const NAYIN = {
      乾: { inner: ['甲子', '甲寅', '甲辰'], outer: ['壬午', '壬申', '壬戌'] },
      坤: { inner: ['乙未', '乙巳', '乙卯'], outer: ['癸丑', '癸亥', '癸酉'] },
      震: { inner: ['庚子', '庚寅', '庚辰'], outer: ['庚午', '庚申', '庚戌'] },
      巽: { inner: ['辛丑', '辛亥', '辛酉'], outer: ['辛未', '辛巳', '辛卯'] },
      坎: { inner: ['戊寅', '戊辰', '戊午'], outer: ['戊申', '戊戌', '戊子'] },
      离: { inner: ['己卯', '己丑', '己亥'], outer: ['己酉', '己未', '己巳'] },
      艮: { inner: ['丙辰', '丙午', '丙申'], outer: ['丙戌', '丙子', '丙寅'] },
      兑: { inner: ['丁巳', '丁卯', '丁丑'], outer: ['丁亥', '丁酉', '丁未'] },
    }

    const BRANCH_ELEMENT = {
      子: '水', 亥: '水',
      寅: '木', 卯: '木',
      巳: '火', 午: '火',
      申: '金', 酉: '金',
      辰: '土', 戌: '土', 丑: '土', 未: '土',
    }

    const GENERATION_NAMES = ['本宫', '一世', '二世', '三世', '四世', '五世', '游魂', '归魂']
    const SHI_YING = [[6, 3], [1, 4], [2, 5], [3, 6], [4, 1], [5, 2], [4, 1], [3, 6]]
    const JIAZI = Array.from({ length: 60 }, (_, index) =>
      '甲乙丙丁戊己庚辛壬癸'[index % 10] + '子丑寅卯辰巳午未申酉戌亥'[index % 12])
    const LIUSHOU = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武']
    const LIUSHOU_START = { 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5 }
    const TERM_NAMES = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
      '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至']
    const JIE_INDICES = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 0]
    const JIE_BRANCHES = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑']
    const MONTH_BRANCHES = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑']

    const PALACE_MAP = (() => {
      const map = {}
      for (const trigram of TRIGRAMS) {
        const lines = trigram.bits.concat(trigram.bits)
        const place = step => {
          const pattern = lines.join('')
          if (!map[pattern]) {
            map[pattern] = {
              palace: trigram.name, element: trigram.element,
              generation: GENERATION_NAMES[step],
              shi: SHI_YING[step][0], ying: SHI_YING[step][1],
            }
          }
        }
        place(0)
        for (let line = 0; line < 5; line += 1) {
          lines[line] = lines[line] ? 0 : 1
          place(line + 1)
        }
        lines[3] = lines[3] ? 0 : 1
        place(6)
        for (let line = 0; line < 3; line += 1) lines[line] = lines[line] ? 0 : 1
        place(7)
      }
      return map
    })()

    function sixRelative(palaceElement, branchElement) {
      if (palaceElement === branchElement) return '兄弟'
      if (GENERATES[branchElement] === palaceElement) return '父母'
      if (GENERATES[palaceElement] === branchElement) return '子孙'
      if (OVERCOMES[branchElement] === palaceElement) return '官鬼'
      if (OVERCOMES[palaceElement] === branchElement) return '妻财'
      return '兄弟'
    }

    function najiaLines(hexagram) {
      const lower = trigramOf(hexagram.pattern.slice(0, 3))
      const upper = trigramOf(hexagram.pattern.slice(3))
      return NAYIN[lower.name].inner.concat(NAYIN[upper.name].outer)
    }

    function dayGanZhi(date) {
      const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
      const anchor = Date.UTC(2024, 0, 1)
      const index = ((Math.round((day - anchor) / 86400000) % 60) + 60) % 60
      return JIAZI[index]
    }

    function xunKong(ganZhi) {
      const stemIndex = '甲乙丙丁戊己庚辛壬癸'.indexOf(ganZhi[0])
      const branchIndex = '子丑寅卯辰巳午未申酉戌亥'.indexOf(ganZhi[1])
      const start = ((branchIndex - stemIndex) % 12 + 12) % 12
      return [(start + 10) % 12, (start + 11) % 12].map(index => '子丑寅卯辰巳午未申酉戌亥'[index])
    }

    function spiritFor(ganZhi, position) {
      const start = LIUSHOU_START[ganZhi[0]] || 0
      return LIUSHOU[(start + position - 1) % 6]
    }

    function strengthByBranch(element, branch) {
      const seasonElement = BRANCH_ELEMENT[branch]
      if (element === seasonElement) return '旺'
      if (GENERATES[seasonElement] === element) return '相'
      if (GENERATES[element] === seasonElement) return '休'
      if (OVERCOMES[element] === seasonElement) return '囚'
      return '死'
    }

    const BRANCH_CLASH = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' }
    const BRANCH_COMBINE = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' }
    const STRENGTH_BONUS = { 旺: 30, 相: 20, 休: -10, 囚: -20, 死: -30 }
    const LIFE_STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养']
    const LIFE_START = { 木: '亥', 火: '寅', 金: '巳', 水: '申', 土: '申' }
    const YIMA = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' }
    const TAOHUA = { 申: '酉', 子: '酉', 辰: '酉', 寅: '卯', 午: '卯', 戌: '卯', 巳: '午', 酉: '午', 丑: '午', 亥: '子', 卯: '子', 未: '子' }
    const HUAGAI = { 申: '辰', 子: '辰', 辰: '辰', 寅: '戌', 午: '戌', 戌: '戌', 巳: '丑', 酉: '丑', 丑: '丑', 亥: '未', 卯: '未', 未: '未' }
    const JIANGXING = { 申: '子', 子: '子', 辰: '子', 寅: '午', 午: '午', 戌: '午', 巳: '酉', 酉: '酉', 丑: '酉', 亥: '卯', 卯: '卯', 未: '卯' }
    const TIANYI = {
      甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
      乙: ['子', '申'], 己: ['子', '申'],
      丙: ['亥', '酉'], 丁: ['亥', '酉'],
      壬: ['卯', '巳'], 癸: ['卯', '巳'],
      辛: ['寅', '午'],
    }

    function lifeStage(element, branch) {
      const start = LIFE_START[element]
      if (!start) return ''
      const index = ('子丑寅卯辰巳午未申酉戌亥'.indexOf(branch) - '子丑寅卯辰巳午未申酉戌亥'.indexOf(start) + 12) % 12
      return LIFE_STAGES[index]
    }

    function shenshaFor(dayGZ, branch) {
      const dayBranch = dayGZ[1]
      const list = []
      if (TIANYI[dayGZ[0]] && TIANYI[dayGZ[0]].includes(branch)) list.push('天乙')
      if (YIMA[dayBranch] === branch) list.push('驿马')
      if (TAOHUA[dayBranch] === branch) list.push('桃花')
      if (HUAGAI[dayBranch] === branch) list.push('华盖')
      if (JIANGXING[dayBranch] === branch) list.push('将星')
      return list
    }

    function filterShensha(list, mode) {
      if (mode === 'off') return []
      if (mode === 'minimal') return list.filter(name => ['天乙', '驿马', '桃花'].includes(name))
      return list
    }

    function pickUseGod(rows, triad = '') {
      if (!rows.length) return null
      return rows.map(row => ({
        ...row,
        pickScore: row.score +
          (row.shi ? 12 : 0) +
          (row.moving ? 10 : 0) +
          (row.void ? -18 : 0) +
          (row.monthClash || row.dayClash ? -12 : 0) +
          (row.monthCombine || row.dayCombine ? 6 : 0) +
          (triad && triad.includes(row.ganZhi.slice(-1)) ? 8 : 0),
      })).sort((a, b) =>
        (b.pickScore - a.pickScore) ||
        (Number(b.shi) - Number(a.shi)) ||
        (Number(b.moving) - Number(a.moving)) ||
        (Number(!b.void) - Number(!a.void)),
      )[0]
    }

    const SHENSHA_INFO = {
      天乙: '以日干查，主贵人、解厄、有人相助；落世应或用神更明显。',
      驿马: '以日支三合局查，主出行、迁移、奔波、动象；占行人、出行、调动常用。',
      桃花: '以日支三合局查，主人缘、情缘、审美、酒色；占感情可参，不可单断。',
      华盖: '以日支三合局查，主孤高、艺术、宗教、玄学；落空破则偏冷。',
      将星: '以日支三合局查，主统领、权柄、组织力；占事业、职位可参。',
    }

    function sixYaoRows(primary, changed, changing, date) {
      const palace = PALACE_MAP[primary.pattern.join('')]
      if (!palace) return null
      const dayGZ = dayGanZhi(date)
      const kong = xunKong(dayGZ)
      const dayBranch = dayGZ[1]
      const monthBranch = monthBranchPrecise(date)
      const primaryNajia = najiaLines(primary)
      const changedNajia = najiaLines(changed)
      const rows = primary.pattern.map((bit, index) => {
        const ganZhi = primaryNajia[index]
        const branch = ganZhi.slice(-1)
        const element = BRANCH_ELEMENT[branch]
        const moving = changing.includes(index + 1)
        const monthState = strengthByBranch(element, monthBranch)
        const dayState = strengthByBranch(element, dayBranch)
        const monthClash = BRANCH_CLASH[branch] === monthBranch
        const dayClash = BRANCH_CLASH[branch] === dayBranch
        const monthCombine = BRANCH_COMBINE[branch] === monthBranch
        const dayCombine = BRANCH_COMBINE[branch] === dayBranch
        const clash = monthClash || dayClash
        const combine = monthCombine || dayCombine
        const isVoid = kong.includes(branch)
        const changedBranch = moving ? changedNajia[index].slice(-1) : ''
        const changedElement = moving ? BRANCH_ELEMENT[changedBranch] : ''
        let changedTransform = ''
        if (moving) {
          if (changedElement === element) changedTransform = '化比'
          else if (GENERATES[changedElement] === element) changedTransform = '回头生'
          else if (GENERATES[element] === changedElement) changedTransform = '化泄'
          else if (OVERCOMES[changedElement] === element) changedTransform = '回头克'
          else if (OVERCOMES[element] === changedElement) changedTransform = '化耗'
        }
        const voidState = !isVoid ? '' : (branch === dayBranch || branch === monthBranch)
          ? '填实'
          : (BRANCH_CLASH[dayBranch] === branch ? '冲空' : '空')
        const transformBonus = changedTransform === '回头生' ? 12 : changedTransform === '回头克' ? -16
          : changedTransform === '化泄' || changedTransform === '化耗' ? -8 : 0
        const score = Math.max(5, Math.min(95, Math.round(
          50 + (STRENGTH_BONUS[monthState] + STRENGTH_BONUS[dayState]) / 2 +
          (combine ? 10 : 0) - (clash ? 8 : 0) - (isVoid ? 15 : 0) + transformBonus,
        )))
        return {
          position: index + 1,
          bit,
          ganZhi,
          element,
          relative: sixRelative(palace.element, element),
          shi: palace.shi === index + 1,
          ying: palace.ying === index + 1,
          moving,
          spirit: spiritFor(dayGZ, index + 1),
          void: isVoid,
          voidState,
          monthState,
          dayState,
          monthClash,
          dayClash,
          monthCombine,
          dayCombine,
          clash,
          combine,
          stage: lifeStage(element, branch),
          shensha: shenshaFor(dayGZ, branch),
          score,
          changedTransform,
          changedRelative: moving
            ? sixRelative(palace.element, BRANCH_ELEMENT[changedNajia[index].slice(-1)])
            : '',
        }
      })
      const pure = HEXAGRAMS.find(hexagram => hexagram.name === palace.palace)
      const fuShen = []
      if (pure) {
        const pureNajia = najiaLines(pure)
        pureNajia.forEach((ganZhi, index) => {
          const relative = sixRelative(palace.element, BRANCH_ELEMENT[ganZhi.slice(-1)])
          if (!rows.some(row => row.relative === relative) && !fuShen.some(item => item.relative === relative)) {
            fuShen.push({ relative, ganZhi, position: index + 1 })
          }
        })
      }
      const branches = rows.map(row => row.ganZhi.slice(-1))
      const triads = [
        { branches: ['申', '子', '辰'], name: '申子辰水局' },
        { branches: ['亥', '卯', '未'], name: '亥卯未木局' },
        { branches: ['寅', '午', '戌'], name: '寅午戌火局' },
        { branches: ['巳', '酉', '丑'], name: '巳酉丑金局' },
      ]
      const triad = triads.find(item => item.branches.every(branch => branches.includes(branch)))
      const sixPairs = []
      for (let index = 0; index < branches.length; index += 1) {
        for (let other = index + 1; other < branches.length; other += 1) {
          if (BRANCH_COMBINE[branches[index]] === branches[other]) {
            sixPairs.push(branches[index] + branches[other])
          }
        }
      }
      return {
        palace, rows, dayGZ, dayBranch, monthBranch, kong, fuShen,
        triad: triad ? triad.name : '',
        sixPairs,
        monthBreaks: rows.filter(row => row.monthClash).map(row => row.position),
        dayBreaks: rows.filter(row => row.dayClash).map(row => row.position),
      }
    }

    const CN_POS = ['', '初', '二', '三', '四', '五', '上']

    // ── copy ────────────────────────────────────────────────────────────────
    const DICT = {
      zh: {
        'entry.label': '起卦',
        'panel.title': '观象 · 起卦',
        'panel.subtitle': '先天数起卦，观象而知变',
        'panel.overline': '梅花易数 · 先天卦数',
        'panel.seal': '观',
        'tab.numbers': '三数起卦',
        'tab.text': '报字起卦',
        'form.question': '所问之事',
        'form.templates': '问事模板',
        'form.questionPlaceholder': '静心默念，写下所问（可不填）…',
        'form.num1': '第一数',
        'form.num2': '第二数',
        'form.num3': '第三数',
        'form.role1': '下卦',
        'form.role2': '上卦',
        'form.role3': '动爻',
        'form.divisor8': '÷ 8',
        'form.divisor6': '÷ 6',
        'form.text': '所报之字',
        'form.textPlaceholder': '输入想占的字或短句，如「春风得意」…',
        'form.cast': '起卦',
        'form.hintNumbers': '前两数各除以八，余数取卦，余零作八；第三数除以六，余数定动爻，余零作六。',
        'form.hintText': '只取汉字。上半字笔画取上卦，下半字笔画取下卦，总笔画定动爻。',
        'form.singleNote': '单字以笔画数同取上下卦。',
        'form.invalidNumbers': '请填写三个整数（0 或正整数）。',
        'form.invalidRange': '数字请控制在 999999999 以内。',
        'form.textEmpty': '请至少输入一个汉字。',
        'form.textUnknown': '这些字暂未收录笔画：{chars}。请替换后再试。',
        'form.textTooLong': '最多取前 {n} 个汉字。',
        'form.category': '问事分类',
        'form.categoryHint': '选一个方向，解读会更聚焦；不选则按通用解读。',
        'category.general': '通用',
        'category.career': '事业',
        'category.wealth': '财运',
        'category.love': '感情',
        'category.health': '健康',
        'category.study': '学业',
        'category.travel': '出行',
        'category.lost': '寻物',
        'category.legal': '官非',
        'category.generalAdvice': '先看整体趋势，再落到具体行动；别用卦象替代事实判断。',
        'category.careerAdvice': '事业看职责与权责：先定分工，再谈扩张；文书与承诺留痕。',
        'category.wealthAdvice': '财务看进出与信用：先保现金流，再谈收益；不碰看不懂的杠杆。',
        'category.loveAdvice': '感情看边界与回应：先确认彼此位置，再谈承诺；别用猜测代替沟通。',
        'category.healthAdvice': '健康看作息与情绪：及早就医、按医嘱，不要以卦代诊。',
        'category.studyAdvice': '学业看积累与节奏：先补短板，再谈冲刺；一次只抓一个重点。',
        'category.travelAdvice': '出行看准备与变通：证件、路线、备选方案都要有。',
        'category.lostAdvice': '寻物看方位与线索：先回溯最后使用地点，再按类象方位找。',
        'category.legalAdvice': '官非看证据与程序：先咨询专业人士，保留书面材料。',
        'mode.numbers': '数字',
        'mode.text': '报字',
        'mode.time': '时间',
        'mode.coin': '铜钱',
        'mode.manual': '手动',
        'mode.daily': '每日',
        'form.time': '起卦时间',
        'form.timeNow': '现在',
        'form.timeHint': '以公历年、月、日取上卦，再加时取下卦，总数定动爻；这是简化的时间取数法。',
        'form.coin': '掷六次铜钱',
        'form.castCoin': '摇卦',
        'form.coinHint': '三枚铜钱掷六次，自动记录老阴老阳；可能出现多个动爻。',
        'form.manual': '手动排卦',
        'form.manualHint': '点选每一爻的阴阳，再点「动」标记动爻；可以没有动爻。',
        'form.coinThrow': '第 {n} 爻',
        'form.coinValue': '{coins} = {value}',
        'form.daily': '今日一卦',
        'form.dailyHint': '以当天日期取卦，作为每日观象；同一台设备同一天结果一致。',
        'form.castDaily': '看今日卦',
        'form.castTime': '以此刻起卦',
        'form.random': '换一卦',
        'form.datetimeHint': '默认现在；也可以选一个具体时刻。',
        'result.emptyTitle': '卦未起，象未成',
        'result.emptyText': '报三个数，或写下一段字。心有所问，卦有所应。',
        'result.emptyHint': '起卦后，本卦、互卦、变卦与动爻会呈现在这里。',
        'result.primary': '本卦',
        'result.nuclear': '互卦',
        'result.changed': '变卦',
        'result.hexNo': '第 {n} 卦',
        'result.judgement': '卦辞',
        'result.tuan': '彖传',
        'result.tuanGist': 'English gist',
        'result.tuanGistNote': '（意译，不是彖传逐字翻译）',
        'result.moving': '动爻',
        'result.derivation': '起卦',
        'result.bodyUse': '体用',
        'result.body': '体卦',
        'result.use': '用卦',
        'result.changedUse': '变用',
        'nav.cast': '起卦',
        'nav.cezi': '测字',
        'cezi.title': '字有乾坤 · 测字断卦',
        'cezi.intro': '野生你盘叔的测字技能（作者声明免费开源；自撰部分 CC BY-NC-SA 4.0）。取一字笔画定百位数，事类定密钥，查表得 512 条断卦诗。',
        'cezi.char': '所测之字（一字）',
        'cezi.item': '所问之事（64 类）',
        'cezi.position': '字落纸上的位置（外应，可选）',
        'cezi.positionNone': '不报',
        'cezi.positionTop': '偏上', 'cezi.positionMid': '居中', 'cezi.positionBottom': '偏下',
        'cezi.size': '字的大小（外应，可选）',
        'cezi.sizeNone': '不报', 'cezi.sizeBig': '大', 'cezi.sizeSmall': '小',
        'cezi.run': '起一笺',
        'cezi.error': '请输入一个在笔画表中的汉字',
        'cezi.result': '测字笺',
        'nav.library': '卦库',
        'nav.records': '记录',
        'nav.settings': '设置',
        'result.related': '错综',
        'result.opposite': '错卦',
        'result.reversed': '综卦',
        'result.swapped': '交卦',
        'result.image': '类象',
        'result.upperImage': '上卦类象',
        'result.lowerImage': '下卦类象',
        'result.liuyao': '六爻排盘',
        'result.palace': '宫位',
        'result.generation': '世次',
        'result.shi': '世',
        'result.ying': '应',
        'result.relative': '六亲',
        'result.najia': '纳甲',
        'result.changedRelative': '变',
        'result.yin': '阴',
        'result.yang': '阳',
        'result.movingShort': '动',
        'result.staticShort': '静',
        'result.liuyaoHint': '以八宫纳甲排盘；六神、旬空、月建日辰需日辰数据，暂未列入。',
        'result.plain': '白话',
        'result.xiang': '小象',
        'result.intro': '卦体阐释',
        'library.lineDetail': '爻辞详解',
        'result.positionAnalysis': '当位：{proper}；得中：{center}；相应：{resonance}。',
        'result.noneText': '无',
        'result.sixSpirit': '六神',
        'result.void': '空',
        'result.monthDay': '月/日',
        'result.score': '强弱',
        'result.shensha': '神煞',
        'result.stage': '长生',
        'result.transform': '动化',
        'result.triad': '三合局',
        'result.sixHe': '六合',
        'result.exportSix': '导出盘 PNG',
        'result.exportSixPdf': '导出盘 PDF',
        'result.sixSaved': '六爻盘已保存',
        'result.monthBreak': '月破',
        'result.dayBreak': '日破',
        'result.day': '日辰',
        'result.xunKong': '旬空',
        'result.fuShen': '伏神',
        'result.fuShenNone': '无伏神',
        'result.astronomy': '天文',
        'result.fourPillars': '四柱',
        'result.yearPillar': '年柱',
        'result.monthPillar': '月柱',
        'result.dayPillar': '日柱',
        'result.hourPillar': '时柱',
        'result.currentTerm': '当前节气',
        'result.nextTerm': '下一节气',
        'result.monthBranch': '月建',
        'result.lunar': '农历',
        'result.solarTime': '真太阳时',
        'result.longitudeUsed': '经度 {n}°',
        'result.termLine': '{name} · {time}',
        'result.astroHint': '节气按设备时区显示；月建以“节”为界；四柱默认用真太阳时（可在设置中关闭）。',
        'result.termAlert': '近交节：{name}（{time}）后月建转入{nextBranch}月，断卦与应期请按新月建。',
        'result.timingCalendar': '应期日历',
        'result.timingMain': '主应',
        'result.timingSecondary': '次应',
        'result.timingReference': '参考',
        'result.timingIntro': '按“主应 → 次应 → 参考”排列；主应最可能兑现，参考只作观察。',
        'result.timingMainHint': '最可能兑现，优先安排',
        'result.timingSecondaryHint': '有动静，可顺势推进',
        'result.timingReferenceHint': '只作观察，不必强求',
        'result.timingEvent': '应',
        'result.timingReason': '依据',
        'result.timingAdvice': '宜',
        'result.remind': '提醒我',
        'result.reminderSet': '已加入应期提醒',
        'records.reminders': '应期提醒',
        'records.noReminders': '还没有应期提醒',
        'records.reminderToday': '今天',
        'records.enableNotifications': '开启通知',
        'records.notificationsOn': '已开启应期通知',
        'result.caseAnalysis': '本案分析',
        'result.caseAnalysisIntro': '先看本案结构，再对照古例；古例只作参照，不直接套结论。',
        'result.caseKey': '本案要点',
        'result.caseAnalog': '古例参照',
        'result.caseInfer': '个体推断',
        'result.caseWatch': '验证点',
        'result.caseNoMatch': '暂无高度相似古例，按本案用神与动爻单独判断。',
        'result.finalReading': '总解读',
        'result.overallScore': '综合分',
        'result.scoreHint': '综合本卦、互卦、变卦、体用、动爻与月日旺衰的参考分，不是概率。',
        'result.useGod': '用神',
        'result.useGodRow': '第 {pos} 爻 · {relative} · 评分 {score}',
        'result.useGodFu': '伏神 {relative} {gz}（第 {pos} 爻）',
        'result.useGodNone': '本卦不见用神，以世爻与卦辞为主。',
        'result.useGodGeneral': '通用问事以世爻与卦辞为主。',
        'result.useGodPick': '取第 {pos} 爻为主',
        'settings.shensha': '神煞范围',
        'settings.shenshaAll': '全部',
        'settings.shenshaMinimal': '常用',
        'settings.shenshaOff': '关闭',
        'form.voice': '语音输入',
        'form.voiceUnsupported': '当前浏览器不支持语音输入',
        'form.voiceError': '语音输入未成功，请直接键入',
        'qr.title': '离线迁移码',
        'qr.hint': '二维码只含这一卦的核心信息；在另一台设备扫描图片或粘贴迁移码即可导入。',
        'qr.copy': '复制迁移码',
        'qr.copied': '已复制',
        'qr.import': '导入迁移码',
        'qr.importPlaceholder': '粘贴迁移码…',
        'qr.importSuccess': '已导入这一卦',
        'qr.importFailed': '迁移码无法识别',
        'qr.scan': '选择二维码图片',
        'qr.camera': '扫一扫',
        'qr.cameraFailed': '无法打开相机；请用图片或粘贴迁移码',
        'qr.stopCamera': '停止扫码',
        'qr.scanFailed': '无法读取二维码；可改用复制/粘贴迁移码',
        'qr.close': '关闭',
        'result.reasonBranch': '值动爻之支',
        'result.reasonElement': '合用神五行',
        'result.timingNone': '未来 90 天没有明显的支/五行共振，宜守时待机。',
        'result.exportIcs': '导出日历',
        'result.timing': '应期',
        'result.timingText': '动爻第 {n}，用卦 {use} 数 {num}、五行 {element}；可留意 {n} 日/月或 {num} 数，以及 {element} 旺之季。',
        'result.timingStatic': '六爻皆静，以卦数 {num} 与卦气为参考。',
        'result.seasonQi': '时令 {season}（月建 {branch}，{seasonElement}旺）：体卦 {body}·{bodyElement} 处「{bodyStrength}」，用卦 {use}·{useElement} 处「{useStrength}」。',
        'result.seasonLabel': '时令',
        'result.share': '分享图',
        'result.wallpaper': '壁纸',
        'result.wallpaperPaper': '宣纸',
        'result.wallpaperInk': '墨色',
        'result.wallpaperNight': '夜',
        'result.wallpaperSaved': '壁纸已保存',
        'result.pdf': 'PDF',
        'result.pdfSaved': 'PDF 已保存',
        'result.qr': '二维码',
        'result.userCase': '存为案例',
        'result.userCaseSaved': '已存入我的卦例',
        'result.shareSaved': '分享图已保存',
        'result.shareFailed': '分享图生成失败',
        'result.speak': '朗读',
        'result.speaking': '正在朗读',
        'result.speakFailed': '此设备不支持朗读',
        'result.category': '问事',
        'result.rule': '取辞',
        'result.ruleNoMoving': '六爻皆静，以本卦卦辞为主。',
        'result.ruleOne': '一爻动，以该爻爻辞为主。',
        'result.ruleTwo': '两爻动，兼看两爻，以上爻为主。',
        'result.ruleThree': '三爻动，以本卦与变卦卦辞合看。',
        'result.ruleMany': '四爻以上动，以变卦卦辞为主。',
        'result.movingLines': '动爻：{lines}',
        'result.noMoving': '无动爻',
        'library.title': '六十四卦',
        'library.subtitle': '按卦名、卦辞、爻辞检索；点开看全卦。',
        'library.search': '搜索卦名、卦辞、爻辞',
        'library.daily': '今日一卦',
        'library.dailyHint': '以当天日期取卦，仅供每日观象。',
        'library.trigrams': '八卦类象',
        'library.palaces': '八宫卦序',
        'library.palaceHint': '按京房八宫排列：本宫、一世至五世、游魂、归魂。',
        'library.diagrams': '先后天八卦',
        'library.xiantian': '先天八卦',
        'library.houtian': '后天八卦',
        'library.matrix': '六十四卦上下卦矩阵',
        'library.matrixHint': '行为上卦，列为下卦；点卦名看详情。',
        'library.terms': '二十四节气',
        'library.messages': '十二消息卦',
        'library.messagesHint': '以十二消息卦配十二月建，看阴阳消长。当前月建高亮。',
        'library.cases': '占例',
        'library.caseSearch': '搜卦例、问事、断法…',
        'library.caseAll': '全部分类',
        'library.userCases': '我的卦例 {n} 条 · 已复盘 {done} · 应验 {hit}',
        'library.userCaseOutcome': '结果',
        'library.caseCount': '当前显示 {n} 条 · 内置 {built} · 我的 {mine}',
        'library.importCases': '导入案例',
        'library.exportCases': '导出我的案例',
        'library.casesImported': '已导入 {n} 条案例',
        'library.casesImportFailed': '案例文件无法读取',
        'library.syncAuthor': '同步作者完整 100 条（需联网）',
        'library.syncAuthorDone': '已同步 {n} 条作者案例，来源已标注',
        'library.syncAuthorFail': '同步失败：请检查网络后重试',
        'library.videos': '视频学习资料',
        'library.videosHint': '公开视频与课程链接，仅作学习索引；内容以原作者为准。',
        'library.method': '天纪方法论',
        'library.methodHint': '从倪海厦《天纪》课程笔记提炼的断卦原则：先辨象、再验证、分主次、看个体。',
        'library.methodSource': '资料来源：公开整理的天纪课程笔记',
        'library.sources': '资料来源与许可',
        'library.sourcesHint': '案例、英文译文、二维码库与天纪笔记的来源说明；使用前请自行核对原始权利。',
        'library.qa': 'AI 问答库',
        'library.qaEmpty': '还没有缓存问答；在解卦页点“主动补充问答库”生成。',
        'library.qaCount': '共 {n} 条',
        'library.rules': '古法规则库',
        'library.panshu': '盘叔命学开源技能库',
        'library.panshuCount': '共 {n} 项 · 野生你盘叔（作者视频声明全部免费开源；MIT 已核对，其余以原仓库为准）',
        'library.rulesStats': '共 {n} 条 · 来自《易隐》《卜筮正宗》《易冒》《火珠林》《增删卜易》',
        'library.rulesPlaceholder': '搜索用神、应期、旬空、月破、回头克…',
        'library.rulesFound': '找到 {n} 条（最多显示 50 条）',
        'library.rulesHint': '输入关键词搜索 1263 条古法原文；解卦页也会自动匹配 4 条作为依据。',
        'library.qaStats': '共 {n} 条 · 联网来源 {online} · 离线命中 {hits}',
        'library.quiz': '小测验',
        'library.quizStart': '出一道',
        'library.quizQuestion': '这是哪一卦？',
        'library.quizCorrect': '答对了',
        'library.quizWrong': '答错了，正确答案：{name}',
        'library.quizScore': '得分 {n}',
        'library.quizNext': '下一题',
        'library.mistakes': '错题本',
        'library.noMistakes': '暂无错题',
        'library.solarHex': '当前节气卦',
        'library.glossary': '术语',
        'library.basics': '基础',
        'library.detail': '卦详情',
        'library.close': '关闭',
        'library.noResult': '没有找到匹配的卦。',
        'library.view': '查看',
        'library.upper': '上卦',
        'library.lower': '下卦',
        'library.lines': '六爻',
        'library.hexagram': '卦',
        'library.dayHex': '今日 · 第 {n} 卦',
        'records.title': '起卦记录',
        'records.search': '搜索所问、卦名或备注',
        'records.all': '全部',
        'records.favorite': '收藏',
        'records.verified': '应验',
        'records.outcome': '结果',
        'records.outcomeDate': '实际日期',
        'records.outcomePending': '待验证',
        'records.outcomeHit': '应验',
        'records.outcomePartial': '部分应',
        'records.outcomeMiss': '未应',
        'records.outcomeStats': '已复盘 {done} 条：应验 {hit} · 部分 {partial} · 未应 {miss} · 应验率 {rate}%',
        'records.byCategory': '按分类统计',
        'records.byHexagram': '按卦统计',
        'records.outcomeEmpty': '还没有复盘记录',
        'records.correction': '纠错',
        'records.correctionPrompt': '这次哪里判断错了？写下偏差原因，之后同类卦会参考这条纠错。',
        'records.correctionSaved': '已记录纠错，同类判断会参考',
        'records.overdue': '待查证',
        'records.checkDate': '查证日',
        'records.overdueBanner': '有 {n} 条预测已到查证日或超过 30 天仍待验证，请及时标记结果或写纠错。',
        'records.corrections': '纠错记录',
        'records.noCorrections': '还没有纠错记录',
        'records.deleteCorrection': '删除',
        'records.reflection': '复盘',
        'records.compare': '两卦对照',
        'records.addCompare': '加入对照',
        'records.removeCompare': '移出对照',
        'records.clearCompare': '清空对照',
        'records.category': '分类',
        'records.empty': '还没有记录。起一卦，或恢复一份备份。',
        'records.note': '备注',
        'records.notePlaceholder': '写下后续发生了什么，或给这一卦加个标签…',
        'records.saveNote': '保存备注',
        'records.noteSaved': '备注已保存',
        'records.markVerified': '标记应验',
        'records.unmarkVerified': '取消应验',
        'records.favoriteOn': '已收藏',
        'records.favoriteOff': '收藏',
        'records.exportCsv': '导出 CSV',
        'records.count': '共 {n} 条',
        'records.noMatch': '没有匹配的记录。',
        'records.delete': '删除',
        'settings.title': '设置',
        'settings.appearance': '外观',
        'settings.theme': '主题',
        'settings.themeAuto': '跟随系统',
        'settings.themeLight': '浅色',
        'settings.themeDark': '深色',
        'settings.font': '字号',
        'settings.fontSmall': '小',
        'settings.fontNormal': '标准',
        'settings.fontLarge': '大',
        'settings.fontXLarge': '特大',
        'settings.script': '字形',
        'settings.scriptSimp': '简体',
        'settings.scriptTrad': '繁體',
        'settings.longitude': '经度',
        'settings.longitudeHint': '东经为正、西经为负；真太阳时按经度校正。',
        'settings.latitude': '纬度',
        'settings.region': '地区',
        'settings.regionPlaceholder': '输入城市名，如 杭州',
        'settings.regionHint': '内置离线城市表，选中后自动填入经纬度。',
        'settings.ai': '联网深度分析',
        'settings.aiHint': '可选：填写 OpenAI 兼容接口后，可把本卦结构发给你自己的模型做个体化分析。',
        'settings.aiEndpoint': '接口地址',
        'settings.aiModel': '模型',
        'settings.aiKey': 'API Key',
        'settings.aiKeyHint': 'Key 只保存在本机 localStorage，仅发送到你填写的接口；不上传到本项目。',
        'settings.localModel': '本地 Tianwen 模型（可选）',
        'settings.localModelHint': 'Tianwen · MiniCPM5-1B 是 Apache-2.0 的本地微调模型，适合白话解释，不负责排盘与事实计算。先运行 llama-server -m tianwen-minicpm1b-q4_k_m.gguf --port 8888，并允许本页 CORS；再点下面预设。',
        'settings.useTianwen': '使用 Tianwen 本地预设',
        'settings.search': '联网检索 API',
        'settings.searchHint': '可选：填写 SearXNG 等返回 JSON 的搜索接口，结果会显示在解卦页；留空则只用外链搜索。',
        'settings.searchEndpoint': '搜索接口',
        'settings.searchKey': '搜索 Key（可选）',
        'settings.qaAutoSave': '自动学习追问',
        'settings.qaAutoSaveHint': '每次追问的答案自动存入 AI 问答库，离线时优先命中；可关闭。',
        'settings.aiNoConfig': '请先在设置中填写接口地址、模型和 API Key。',
        'result.aiAnalyze': '联网分析',
        'result.deepReport': '生成深度报告',
        'result.deepReportTitle': '本案深度报告（离线）',
        'result.deepReportCopy': '复制报告',
        'result.deepReportSaved': '报告已复制',
        'result.direction': '问卦方向',
        'result.directionHint': '选择方向后，小 AI 会按该方向重新给出判断、依据与建议；也影响应期和案例匹配。',
        'result.onlineSearch': '联网查证',
        'result.onlineSearchHint': '用当前卦名和问题去公开搜索案例与应验记录；结果由外部网站提供，需自行核对。',
        'result.searchBing': 'Bing',
        'result.searchBaidu': '百度',
        'result.verifyTitle': '这次预测应验了吗？',
        'result.verifyHint': '每个卦都有独立的结果按钮：待验证 / 应验 / 部分应 / 未应。点一下立刻保存，之后可随时改。',
        'result.viewRecords': '查看全部记录',
        'records.verifyLabel': '是否应验',
        'result.ruleBasis': '古法规则依据',
        'result.ruleBasisHint': '从 1263 条公开古法规则中按当前卦、用神、应期等关键词检索；点击展开原文与出处。',
        'result.searchBilibili': 'B站',
        'result.searchZhihu': '知乎',
        'result.searchGithub': 'GitHub',
        'result.searchWikisource': '维基文库',
        'result.searchApi': '应用内检索',
        'result.searchNoConfig': '未配置搜索接口；可在设置里填写 SearXNG 等 JSON 搜索接口。',
        'result.searchLoading': '正在检索…',
        'result.searchNoResults': '没有检索到可用结果',
        'result.searchFailed': '检索失败：{msg}',
        'result.followUp': '追问小 AI',
        'result.followUpHint': '把具体的小问题写进来，小 AI 会按当前卦与方向单独回答。',
        'result.followUpPlaceholder': '例如：这份工作什么时候去谈合适？',
        'result.followUpAsk': '解读',
        'result.followUpOnline': '联网检索并生成回答…',
        'result.qaFill': '思考三轮并入库',
        'result.qaBuilding': '正在分三轮生成问题、联网/模型回答并入库…',
        'result.qaBuilt': '已补充 {n} 条到 AI 问答库',
        'result.qaFailed': '没有补充成功，请检查检索或 AI 配置',
        'result.qaHint': '小 AI 会按本卦分三轮生成用户可能问的问题（现状、行动、应期复盘），联网检索/模型回答后存入本机问答库，离线可直接命中。',
        'result.saveSearchCase': '存为案例',
        'result.searchCaseSaved': '检索结果已存为案例，待核对',
        'result.aiTitle': '联网深度分析',
        'result.aiLoading': '正在请求模型分析…',
        'result.aiFailed': '联网分析失败：{msg}',
        'result.aiCopy': '复制分析',
        'settings.latitudeHint': '北纬为正、南纬为负；用于日出日落与昼长。',
        'result.latitudeUsed': '纬度 {n}°',
        'result.sunrise': '日出',
        'result.sunset': '日落',
        'result.dayLength': '昼长',
        'settings.trueSolar': '真太阳时',
        'settings.utcOffset': '时区偏移',
        'settings.utcOffsetHint': '按 UTC 小时填写，如北京时间 8、纽约 -5；留空跟随本机。夏令时请手动加 1。',
        'settings.utcOffsetAuto': '跟随系统',
        'settings.trueSolarHint': '按经度与均时差校正时间，时间起卦与四柱更精确。',
        'settings.sound': '音效',
        'settings.printStyle': '打印样式',
        'settings.printCard': '一页卦笺',
        'settings.printDetail': '详细版',
        'settings.printStudy': '学习版',
        'settings.termReminder': '节气提醒',
        'settings.termReminderHint': '打开应用时检查未来 72 小时内的节气交接；浏览器关闭时不会后台推送。',
        'settings.termReminderBlocked': '浏览器未授权通知',
        'settings.termIcs': '导出节气日历',
        'settings.termIcsSaved': '节气日历已导出，可导入系统日历提醒',
        'settings.locate': '定位',
        'settings.located': '已定位：{n}',
        'settings.currentLocation': '当前位置',
        'settings.locateFailed': '无法取得定位；可手动填写经度。',
        'settings.contrast': '高对比度',
        'settings.motion': '减少动效',
        'settings.limits': '已知限制',
        'settings.limitsText': '纯离线浏览器不能在关闭后后台推送；英文彖传目前是意译不是全译；案例库为 30 条精选，不是全量；神煞、用神与应期规则只作参考，不替代专业意见。',
        'settings.data': '数据',
        'settings.autoBackup': '自动备份',
        'settings.autoBackupHint': '每次记录变化后在本机保存一份最近快照；只存当前浏览器。',
        'settings.autoRestore': '恢复自动备份（{n} 条）',
        'settings.autoRestored': '已从自动备份恢复',
        'settings.dataCount': '本机保存 {n} 条记录',
        'settings.backup': '备份全部',
        'settings.restore': '恢复备份',
        'settings.clear': '清空本机数据',
        'settings.about': '关于',
        'settings.version': '观象起卦 2.0 · 离线可用',
        'settings.privacy': '全部计算与数据都在本机；没有联网请求、统计或追踪。',
        'settings.license': '卦爻辞文本与第三方许可见 LICENSE / NOTICE。',
        'settings.offline': '单文件离线，无需联网',
        'settings.reset': '恢复默认设置',
        'settings.saved': '设置已保存',
        'settings.healthNote': '健康、法律、投资等问题请咨询专业人士；卦象仅供观象参考。',
        'common.close': '关闭',
        'common.cancel': '取消',
        'common.save': '保存',
        'common.on': '开',
        'common.off': '关',
        'result.reading': '解读',
        'result.combined': '综合',
        'result.stageNow': '当下 · 本卦',
        'result.stageProcess': '过程 · 互卦',
        'result.stageOutcome': '归宿 · 变卦',
        'result.position': '爻位',
        'result.lineTone': '动爻语气',
        'result.lineTone.good': '偏吉',
        'result.lineTone.even': '平',
        'result.lineTone.hard': '偏难',
        'result.bodyUseNote': '体用看当下：{rel}；变卦看归宿：{changed}',
        'result.bodyUseStatic': '六爻皆静，体用不显；以卦辞与卦象为主。',
        'result.conclusion': '总断',
        'result.conclusionGood': '综合有可成之机，宜顺势推进；但互卦所示的中段仍有未定，重点在把中段和收尾守住。',
        'result.conclusionEven': '综合吉凶相抵，事情可成可不成，关键在人和、时机与收尾。',
        'result.conclusionHard': '综合外势与动爻都见阻力，此事偏难；宜缩小目标或暂缓，先守后动。',
        'result.do': '宜',
        'result.guard': '防',
        'result.position.1': '事在起念之初，宜潜察蓄势，不宜急进。',
        'result.position.2': '处内卦之中，宜守中借力，多能得位。',
        'result.position.3': '内外交界，进退易失据，宜谨慎，不可躁进。',
        'result.position.4': '已近外卦，事情将见分晓，宜审时度势，防越位。',
        'result.position.5': '居尊得中，关键在主导与担当，宜正大，不宜专断。',
        'result.position.6': '事到终局，重点在收尾与分寸，过刚则悔，守正终吉。',
        'result.tone.good': '偏吉',
        'result.tone.even': '平',
        'result.tone.hard': '偏难',
        'result.advice': '参断',
        'result.questionLabel': '所问',
        'result.copy': '复制卦象',
        'result.print': '打印',
        'result.copied': '已复制到剪贴板',
        'result.failed': '复制失败，请手动选取文字。',
        'result.reset': '重新起卦',
        'result.disclaimer': '依传统易理推演，仅供观象参考，不代决策。',
        'result.movingAt': '第 {n} 爻动',
        'result.bodyUseLine': '动爻在{side}卦，{side}为用，{other}为体。',
        'result.side.lower': '下',
        'result.side.upper': '上',
        'result.relation': '主卦',
        'result.changedRelation': '变卦',
        'result.adviceGood': '气机相生，宜顺势推进，把握当下。',
        'result.adviceEven': '体用相持，成事在人，宜稳中求进。',
        'result.adviceHard': '外势相制，宜退守蓄力，待时而动。',
        'rel.useSheng': '用生体，外来得助，事多顺遂。',
        'rel.tiSheng': '体生用，气力外泄，宜量力而行。',
        'rel.bihe': '体用比和，彼此协力，事可平稳。',
        'rel.tiKe': '体克用，事在掌握，然须费力。',
        'rel.useKe': '用克体，外势相逼，宜守不宜进。',
        'rel.none': '体用同气，观其动静。',
        'history.title': '近占',
        'history.empty': '起过的卦会留在这里。',
        'history.backup': '备份',
        'history.restore': '恢复',
        'history.clear': '清空',
        'history.exported': '已导出 {n} 条记录',
        'history.imported': '已导入 {n} 条记录',
        'history.importedNone': '备份中没有新的记录',
        'history.importFailed': '备份文件无法读取',
        'history.encryptedBackup': '加密备份',
        'history.passphrase': '设置备份密码（至少 6 位）',
        'history.passphraseShort': '密码太短，已取消',
        'history.encryptedExported': '已导出加密备份',
        'history.decryptFailed': '密码错误或文件损坏',
        'history.encryptedRestore': '这是加密备份，请输入密码',
        'history.note': '数据只存在本机；换设备时用「备份 / 恢复」迁移。',
        'history.item': '{name} 之 {changed}',
        'history.numbers': '{a} · {b} · {c}',
        'history.text': '报字「{text}」',
        'history.time': '时间起卦',
        'history.coin': '铜钱六爻',
        'history.daily': '每日一卦',
        'history.qr': '二维码迁移',
        'history.untitled': '未记所问',
        'deriv.number1': '第 1 数 {n} ÷ 8，余 {r}{zero} → 下卦 {tri}（先天数 {num}）',
        'deriv.number2': '第 2 数 {n} ÷ 8，余 {r}{zero} → 上卦 {tri}（先天数 {num}）',
        'deriv.number3': '第 3 数 {n} ÷ 6，余 {r}{zero} → 第 {pos} 爻动',
        'deriv.zero8': '（余 0 作 8）',
        'deriv.zero6': '（余 0 作 6）',
        'deriv.textUpper': '上半「{chars}」共 {sum} 画 ÷ 8，余 {r}{zero} → 上卦 {tri}',
        'deriv.textLower': '下半「{chars}」共 {sum} 画 ÷ 8，余 {r}{zero} → 下卦 {tri}',
        'deriv.textMoving': '总笔画 {sum} ÷ 6，余 {r}{zero} → 第 {pos} 爻动',
        'deriv.textSingle': '单字「{char}」{sum} 画：上下卦同取 {tri}，第 {pos} 爻动',
        'deriv.time1': '公历 {y} 年 {m} 月 {d} 日，和 {base} ÷ 8，余 {r}{zero} → 上卦 {tri}',
        'deriv.time2': '再加 {h} 时，和 {total} ÷ 8，余 {r}{zero} → 下卦 {tri}',
        'deriv.time3': '总数 {total} ÷ 6，余 {r}{zero} → 第 {pos} 爻动',
        'deriv.coinLine': '第 {n} 爻：{coins} = {value}{changing}',
        'deriv.coinChanging': '（老{side}，动）',
        'deriv.coinStatic': '（静）',
        'deriv.randomSource': '随机源：{source}；验：{proof}',
        'deriv.coinYang': '阳',
        'deriv.coinYin': '阴',
        'deriv.daily': '以 {date} 取数 {seed}：得第 {n} 卦，第 {pos} 爻动。',
        'deriv.manual': '手动排卦：六爻为 {lines}；动爻：{changing}。',
        'panel.foot': '先天八卦：乾一 兑二 离三 震四 巽五 坎六 艮七 坤八',
        'panel.shortcuts': '快捷键：Alt+1~6 切换起卦方式，Ctrl/⌘+Enter 起卦。',
        'punct.colon': '：',
        'unit.stroke': '{n} 画',
        'time.justNow': '刚刚',
      },
      en: {
        'entry.label': 'Hexagrams',
        'panel.title': 'Observing the figures',
        'panel.subtitle': 'Cast by the innate numbers, read the change',
        'panel.overline': 'Plum Blossom numerology · innate trigram numbers',
        'panel.seal': '觀',
        'tab.numbers': 'Three numbers',
        'tab.text': 'Characters',
        'form.question': 'The question',
        'form.templates': 'Question templates',
        'form.questionPlaceholder': 'Hold it quietly in mind, then write it here (optional)…',
        'form.num1': 'First number',
        'form.num2': 'Second number',
        'form.num3': 'Third number',
        'form.role1': 'lower',
        'form.role2': 'upper',
        'form.role3': 'moving line',
        'form.divisor8': '÷ 8',
        'form.divisor6': '÷ 6',
        'form.text': 'Characters to cast',
        'form.textPlaceholder': 'Type a word or a short line, for example 春风得意…',
        'form.cast': 'Cast',
        'form.hintNumbers': 'Each of the first two numbers is divided by eight; the remainder gives the trigram, with zero counted as eight. The third number divided by six gives the moving line, with zero counted as six.',
        'form.hintText': 'Only Chinese characters are counted. The first half’s strokes give the upper trigram, the second half’s the lower, and the total strokes give the moving line.',
        'form.singleNote': 'For a single character, its stroke count gives both trigrams.',
        'form.invalidNumbers': 'Enter three whole numbers (zero or positive).',
        'form.invalidRange': 'Keep each number at or below 999,999,999.',
        'form.textEmpty': 'Enter at least one Chinese character.',
        'form.textUnknown': 'No stroke count is available for: {chars}. Replace them and try again.',
        'form.textTooLong': 'Only the first {n} characters are used.',
        'form.category': 'Life area',
        'form.categoryHint': 'Pick a focus for a sharper reading, or leave it general.',
        'category.general': 'General',
        'category.career': 'Career',
        'category.wealth': 'Wealth',
        'category.love': 'Relationships',
        'category.health': 'Health',
        'category.study': 'Study',
        'category.travel': 'Travel',
        'category.lost': 'Lost items',
        'category.legal': 'Disputes',
        'category.generalAdvice': 'Read the overall trend first, then act on facts; a hexagram does not replace evidence.',
        'category.careerAdvice': 'Career asks about role and authority: set responsibilities first, then expand; keep promises and documents in writing.',
        'category.wealthAdvice': 'Money asks about flow and credit: protect cash first, then seek return; avoid leverage you do not understand.',
        'category.loveAdvice': 'Relationships ask about boundaries and response: confirm where each person stands before promises; talk instead of guessing.',
        'category.healthAdvice': 'Health asks about rest and emotion: see a clinician and follow medical advice; do not use a hexagram as diagnosis.',
        'category.studyAdvice': 'Study asks about accumulation and rhythm: fix the weak part first, then sprint; one focus at a time.',
        'category.travelAdvice': 'Travel asks about preparation and flexibility: documents, routes and a fallback plan.',
        'category.lostAdvice': 'Lost items ask about direction and clues: retrace the last place of use, then search by the trigram directions.',
        'category.legalAdvice': 'Disputes ask about evidence and procedure: consult a professional and keep written records.',
        'mode.numbers': 'Numbers',
        'mode.text': 'Characters',
        'mode.time': 'Time',
        'mode.coin': 'Coins',
        'mode.manual': 'Manual',
        'mode.daily': 'Daily',
        'form.time': 'Casting time',
        'form.timeNow': 'Now',
        'form.timeHint': 'A simplified time method: year + month + day gives the upper trigram, adding the hour gives the lower, and the total gives the moving line.',
        'form.coin': 'Throw six times',
        'form.castCoin': 'Cast coins',
        'form.coinHint': 'Throw three coins six times; old yin and old yang are recorded automatically, so several lines may move.',
        'form.manual': 'Manual lines',
        'form.manualHint': 'Set each line to yin or yang, then mark any line as moving. A reading may have no moving line.',
        'form.coinThrow': 'Line {n}',
        'form.coinValue': '{coins} = {value}',
        'form.daily': 'Hexagram of the day',
        'form.dailyHint': 'Casts from today’s date for daily reflection; the same device gives the same result all day.',
        'form.castDaily': 'View today',
        'form.castTime': 'Cast this moment',
        'form.random': 'Another throw',
        'form.datetimeHint': 'Defaults to now; you may choose a specific moment.',
        'result.emptyTitle': 'No figure yet',
        'result.emptyText': 'Three numbers, or a line of characters. Ask, then cast.',
        'result.emptyHint': 'The primary, nuclear and changed hexagrams and the moving line will appear here.',
        'result.primary': 'Primary',
        'result.nuclear': 'Nuclear',
        'result.changed': 'Changed',
        'result.hexNo': 'Hexagram {n}',
        'result.judgement': 'Judgement',
        'result.tuan': 'Tuan commentary',
        'result.tuanGist': 'English gist',
        'result.tuanGistNote': 'A paraphrase, not a literal Tuan translation.',
        'result.moving': 'Moving line',
        'result.derivation': 'Casting',
        'result.bodyUse': 'Body and use',
        'result.body': 'Body',
        'result.use': 'Use',
        'result.changedUse': 'Changed use',
        'nav.cast': 'Cast',
        'nav.cezi': 'Word oracle',
        'cezi.title': 'Zi You Qian Kun · Character divination',
        'cezi.intro': 'A 512-poem divination lookup by 野生你盘叔 (declared free and open; self-written parts CC BY-NC-SA 4.0). Stroke count gives one digit, question type gives the key, the table gives a code.',
        'cezi.char': 'Your single character',
        'cezi.item': 'Question type (64)',
        'cezi.position': 'Position on the page (optional)',
        'cezi.positionNone': 'Not reported',
        'cezi.positionTop': 'Top', 'cezi.positionMid': 'Centre', 'cezi.positionBottom': 'Bottom',
        'cezi.size': 'Character size (optional)',
        'cezi.sizeNone': 'Not reported', 'cezi.sizeBig': 'Large', 'cezi.sizeSmall': 'Small',
        'cezi.run': 'Draw the slip',
        'cezi.error': 'Enter one Chinese character found in the stroke table.',
        'cezi.result': 'Character slip',
        'nav.library': 'Library',
        'nav.records': 'Records',
        'nav.settings': 'Settings',
        'result.related': 'Related',
        'result.opposite': 'Opposite',
        'result.reversed': 'Reversed',
        'result.swapped': 'Swapped',
        'result.image': 'Images',
        'result.upperImage': 'Upper trigram images',
        'result.lowerImage': 'Lower trigram images',
        'result.liuyao': 'Six-line chart',
        'result.palace': 'Palace',
        'result.generation': 'Generation',
        'result.shi': 'Self',
        'result.ying': 'Other',
        'result.relative': 'Relation',
        'result.najia': 'Stem-branch',
        'result.changedRelative': 'Changed',
        'result.yin': 'yin',
        'result.yang': 'yang',
        'result.movingShort': 'moving',
        'result.staticShort': 'still',
        'result.liuyaoHint': 'Eight-palace stem-branch chart; six spirits, void branches and day/month pillars need a day pillar and are not shown yet.',
        'result.plain': 'Plain reading',
        'result.xiang': 'Small image',
        'result.intro': 'Hexagram commentary',
        'library.lineDetail': 'Line commentary',
        'result.positionAnalysis': 'Proper: {proper}; centred: {center}; resonant: {resonance}.',
        'result.noneText': 'none',
        'result.sixSpirit': 'Spirit',
        'result.void': 'Void',
        'result.monthDay': 'Month/day',
        'result.score': 'Strength',
        'result.shensha': 'Stars',
        'result.stage': 'Stage',
        'result.transform': 'Transform',
        'result.triad': 'Triad',
        'result.sixHe': 'Six harmony',
        'result.exportSix': 'Export chart PNG',
        'result.exportSixPdf': 'Export chart PDF',
        'result.sixSaved': 'Six-line chart saved',
        'result.monthBreak': 'Month break',
        'result.dayBreak': 'Day break',
        'result.day': 'Day pillar',
        'result.xunKong': 'Void branches',
        'result.fuShen': 'Hidden spirits',
        'result.fuShenNone': 'No hidden relatives',
        'result.astronomy': 'Astronomy',
        'result.fourPillars': 'Four pillars',
        'result.yearPillar': 'Year',
        'result.monthPillar': 'Month',
        'result.dayPillar': 'Day',
        'result.hourPillar': 'Hour',
        'result.currentTerm': 'Current term',
        'result.nextTerm': 'Next term',
        'result.monthBranch': 'Month branch',
        'result.lunar': 'Lunar date',
        'result.solarTime': 'True solar time',
        'result.longitudeUsed': 'Longitude {n}°',
        'result.termLine': '{name} · {time}',
        'result.astroHint': 'Solar terms are shown in the device time zone; month branches change at the “jie” terms; the four pillars use true solar time by default (can be turned off in Settings).',
        'result.termAlert': 'Term change near: after {name} ({time}) the month branch becomes {nextBranch}; adjust the reading and timing accordingly.',
        'result.timingCalendar': 'Timing calendar',
        'result.timingMain': 'Primary',
        'result.timingSecondary': 'Secondary',
        'result.timingReference': 'Reference',
        'result.timingIntro': 'Ordered primary → secondary → reference; primary is most likely, reference is for watching only.',
        'result.timingMainHint': 'Most likely; schedule around it',
        'result.timingSecondaryHint': 'Movement possible; work with it',
        'result.timingReferenceHint': 'Watch only; do not force',
        'result.timingEvent': 'Event',
        'result.timingReason': 'Basis',
        'result.timingAdvice': 'Do',
        'result.remind': 'Remind me',
        'result.reminderSet': 'Added to timing reminders',
        'records.reminders': 'Timing reminders',
        'records.noReminders': 'No timing reminders',
        'records.reminderToday': 'Today',
        'records.enableNotifications': 'Enable notifications',
        'records.notificationsOn': 'Timing notifications enabled',
        'result.caseAnalysis': 'Case analysis',
        'result.caseAnalysisIntro': 'Read this case first, then compare with classical examples; examples are references, not conclusions.',
        'result.caseKey': 'Key points',
        'result.caseAnalog': 'Analogous cases',
        'result.caseInfer': 'Individual reading',
        'result.caseWatch': 'What to verify',
        'result.caseNoMatch': 'No close classical case; judge from this chart’s focus spirit and moving lines.',
        'result.finalReading': 'Overall reading',
        'result.overallScore': 'Overall score',
        'result.scoreHint': 'A reference score combining primary, nuclear, changed, body/use, moving line and month/day strength — not a probability.',
        'result.useGod': 'Focus spirit',
        'result.useGodRow': 'Line {pos} · {relative} · score {score}',
        'result.useGodFu': 'Hidden {relative} {gz} (line {pos})',
        'result.useGodNone': 'The focus spirit is not visible in the primary; read the self line and judgement.',
        'result.useGodGeneral': 'General questions take the self line and judgement as focus.',
        'result.useGodPick': 'Take line {pos} as focus',
        'settings.shensha': 'Star scope',
        'settings.shenshaAll': 'All',
        'settings.shenshaMinimal': 'Common',
        'settings.shenshaOff': 'Off',
        'form.voice': 'Voice input',
        'form.voiceUnsupported': 'Voice input is not supported in this browser',
        'form.voiceError': 'Voice input failed; please type instead',
        'qr.title': 'Offline transfer code',
        'qr.hint': 'The QR code holds only this reading. Scan the image or paste the code on another device to import it.',
        'qr.copy': 'Copy transfer code',
        'qr.copied': 'Copied',
        'qr.import': 'Import code',
        'qr.importPlaceholder': 'Paste the transfer code…',
        'qr.importSuccess': 'Reading imported',
        'qr.importFailed': 'Could not read this transfer code',
        'qr.scan': 'Choose a QR image',
        'qr.camera': 'Scan with camera',
        'qr.cameraFailed': 'Could not open the camera; use an image or paste the code',
        'qr.stopCamera': 'Stop camera',
        'qr.scanFailed': 'Could not read the QR code; copy and paste the code instead',
        'qr.close': 'Close',
        'result.reasonBranch': 'day branch matches the moving line',
        'result.reasonElement': 'day element matches the use',
        'result.timingNone': 'No strong branch or element resonance in the next 90 days; wait for the time.',
        'result.exportIcs': 'Export calendar',
        'result.timing': 'Timing',
        'result.timingText': 'The moving line is {n}; the use trigram is {use}, number {num}, element {element}. Watch day/month {n}, the number {num}, and the season where {element} is strong.',
        'result.timingStatic': 'No moving lines; use the hexagram number {num} and its seasonal qi as a reference.',
        'result.seasonQi': 'Season {season} (month branch {branch}, {seasonElement} is strong): body {body}·{bodyElement} is “{bodyStrength}”, use {use}·{useElement} is “{useStrength}”.',
        'result.seasonLabel': 'Season',
        'result.share': 'Share image',
        'result.wallpaper': 'Wallpaper',
        'result.wallpaperPaper': 'Paper',
        'result.wallpaperInk': 'Ink',
        'result.wallpaperNight': 'Night',
        'result.wallpaperSaved': 'Wallpaper saved',
        'result.pdf': 'PDF',
        'result.pdfSaved': 'PDF saved',
        'result.qr': 'QR code',
        'result.userCase': 'Save as case',
        'result.userCaseSaved': 'Saved to my cases',
        'result.shareSaved': 'Share image saved',
        'result.shareFailed': 'Could not create the share image',
        'result.speak': 'Read aloud',
        'result.speaking': 'Reading aloud',
        'result.speakFailed': 'Speech is not available on this device',
        'result.category': 'Life area',
        'result.rule': 'Reading rule',
        'result.ruleNoMoving': 'No moving lines: read the primary judgement.',
        'result.ruleOne': 'One moving line: read that line.',
        'result.ruleTwo': 'Two moving lines: read both, with the upper one leading.',
        'result.ruleThree': 'Three moving lines: read the primary and changed judgements together.',
        'result.ruleMany': 'Four or more moving lines: read the changed hexagram.',
        'result.movingLines': 'Moving: {lines}',
        'result.noMoving': 'No moving lines',
        'library.title': 'The sixty-four',
        'library.subtitle': 'Search by name, judgement or line; open a hexagram for the full text.',
        'library.search': 'Search names, judgements, lines',
        'library.daily': 'Hexagram of the day',
        'library.dailyHint': 'Casts from today’s date for daily reflection.',
        'library.trigrams': 'The eight trigrams',
        'library.palaces': 'Eight palaces',
        'library.palaceHint': 'The Jing Fang eight-palace order: pure, first to fifth generation, wandering spirit, returning spirit.',
        'library.diagrams': 'Earlier and later heaven',
        'library.xiantian': 'Earlier heaven',
        'library.houtian': 'Later heaven',
        'library.matrix': 'Sixty-four trigram matrix',
        'library.matrixHint': 'Rows are upper trigrams, columns lower; click a name for details.',
        'library.terms': 'Twenty-four solar terms',
        'library.messages': 'Twelve message hexagrams',
        'library.messagesHint': 'The twelve sovereign hexagrams paired with the twelve month branches; the current branch is highlighted.',
        'library.cases': 'Classic cases',
        'library.caseSearch': 'Search cases, questions, method…',
        'library.caseAll': 'All categories',
        'library.userCases': 'My cases {n} · reviewed {done} · hit {hit}',
        'library.userCaseOutcome': 'Outcome',
        'library.caseCount': 'Showing {n} · built-in {built} · mine {mine}',
        'library.importCases': 'Import cases',
        'library.exportCases': 'Export my cases',
        'library.casesImported': 'Imported {n} cases',
        'library.casesImportFailed': 'Could not read the case file',
        'library.syncAuthor': 'Sync all 100 author cases (online)',
        'library.syncAuthorDone': 'Synced {n} author cases with attribution',
        'library.syncAuthorFail': 'Sync failed; check the network and retry',
        'library.videos': 'Video study list',
        'library.videosHint': 'Links to public videos and courses for study; the original authors own the content.',
        'library.method': 'Tianji method',
        'library.methodHint': 'Principles distilled from Ni Haixia’s Tianji course notes: read the image, verify, separate primary from secondary, treat each case individually.',
        'library.methodSource': 'Source: public Tianji course notes',
        'library.sources': 'Sources and licenses',
        'library.sourcesHint': 'Where cases, English text, the QR library and Tianji notes come from; verify original rights before reuse.',
        'library.qa': 'AI Q&A library',
        'library.qaEmpty': 'No cached Q&A yet; use “Build Q&A library” on the reading page.',
        'library.qaCount': '{n} entries',
        'library.rules': 'Classical rule corpus',
        'library.panshu': 'Panshu open-source destiny skills',
        'library.panshuCount': '{n} entries by 野生你盘叔 (author declares all free/open; MIT verified where noted; others follow upstream)',
        'library.rulesStats': '{n} entries from Yiyin, Bushi Zhengzong, Yimao, Huozhulin, Zengshan Buyi',
        'library.rulesPlaceholder': 'Search useful god, timing, void, month break, return clash…',
        'library.rulesFound': '{n} matches (up to 50 shown)',
        'library.rulesHint': 'Search 1263 classical passages; readings also auto-match 4 passages as evidence.',
        'library.qaStats': '{n} entries · online {online} · offline hits {hits}',
        'library.quiz': 'Quiz',
        'library.quizStart': 'Start',
        'library.quizQuestion': 'Which hexagram is this?',
        'library.quizCorrect': 'Correct',
        'library.quizWrong': 'Not quite; the answer is {name}',
        'library.quizScore': 'Score {n}',
        'library.quizNext': 'Next',
        'library.mistakes': 'Mistake book',
        'library.noMistakes': 'No mistakes yet',
        'library.solarHex': 'Current term hexagram',
        'library.glossary': 'Glossary',
        'library.basics': 'Basics',
        'library.detail': 'Hexagram detail',
        'library.close': 'Close',
        'library.noResult': 'No matching hexagram.',
        'library.view': 'View',
        'library.upper': 'Upper',
        'library.lower': 'Lower',
        'library.lines': 'Six lines',
        'library.hexagram': 'Hexagram',
        'library.dayHex': 'Today · hexagram {n}',
        'records.title': 'Casting records',
        'records.search': 'Search question, hexagram or note',
        'records.all': 'All',
        'records.favorite': 'Favourites',
        'records.verified': 'Verified',
        'records.outcome': 'Outcome',
        'records.outcomeDate': 'Actual date',
        'records.outcomePending': 'Pending',
        'records.outcomeHit': 'Hit',
        'records.outcomePartial': 'Partial',
        'records.outcomeMiss': 'Miss',
        'records.outcomeStats': 'Reviewed {done}: hit {hit} · partial {partial} · miss {miss} · hit rate {rate}%',
        'records.byCategory': 'By category',
        'records.byHexagram': 'By hexagram',
        'records.outcomeEmpty': 'No reviewed records yet',
        'records.reflection': 'Review',
        'records.correction': 'Correct',
        'records.correctionPrompt': 'What was wrong? Write the deviation; similar future readings will use this correction.',
        'records.correctionSaved': 'Correction saved; similar judgments will use it',
        'records.overdue': 'Needs checking',
        'records.checkDate': 'Check date',
        'records.overdueBanner': '{n} predictions are at their check date or over 30 days old and still pending; mark the outcome or add a correction.',
        'records.corrections': 'Corrections',
        'records.noCorrections': 'No corrections yet',
        'records.deleteCorrection': 'Delete',
        'records.compare': 'Compare two readings',
        'records.addCompare': 'Add to compare',
        'records.removeCompare': 'Remove from compare',
        'records.clearCompare': 'Clear compare',
        'records.category': 'Life area',
        'records.empty': 'No records yet. Cast a hexagram or restore a backup.',
        'records.note': 'Note',
        'records.notePlaceholder': 'What happened afterwards? Add a note or tag…',
        'records.saveNote': 'Save note',
        'records.noteSaved': 'Note saved',
        'records.markVerified': 'Mark verified',
        'records.unmarkVerified': 'Unmark verified',
        'records.favoriteOn': 'Favourited',
        'records.favoriteOff': 'Favourite',
        'records.exportCsv': 'Export CSV',
        'records.count': '{n} records',
        'records.noMatch': 'No matching records.',
        'records.delete': 'Delete',
        'settings.title': 'Settings',
        'settings.appearance': 'Appearance',
        'settings.theme': 'Theme',
        'settings.themeAuto': 'Follow system',
        'settings.themeLight': 'Light',
        'settings.themeDark': 'Dark',
        'settings.font': 'Text size',
        'settings.fontSmall': 'Small',
        'settings.fontNormal': 'Normal',
        'settings.fontLarge': 'Large',
        'settings.fontXLarge': 'Extra large',
        'settings.script': 'Script',
        'settings.scriptSimp': 'Simplified',
        'settings.scriptTrad': 'Traditional',
        'settings.longitude': 'Longitude',
        'settings.longitudeHint': 'East positive, west negative; true solar time is corrected by longitude.',
        'settings.latitude': 'Latitude',
        'settings.region': 'Place',
        'settings.regionPlaceholder': 'Type a city, e.g. Hangzhou',
        'settings.regionHint': 'Offline city table: choosing one fills latitude and longitude.',
        'settings.ai': 'Online deep analysis',
        'settings.aiHint': 'Optional: with an OpenAI-compatible endpoint, send this chart to your own model for individual analysis.',
        'settings.aiEndpoint': 'Endpoint',
        'settings.aiModel': 'Model',
        'settings.aiKey': 'API key',
        'settings.aiKeyHint': 'The key stays in local storage and is sent only to the endpoint you enter; never to this project.',
        'settings.localModel': 'Local Tianwen model (optional)',
        'settings.localModelHint': 'Tianwen MiniCPM5-1B is an Apache-2.0 local fine-tune for plain-language reflection; it does not compute charts or facts. Run llama-server -m tianwen-minicpm1b-q4_k_m.gguf --port 8888 with CORS, then apply this preset.',
        'settings.useTianwen': 'Use Tianwen local preset',
        'settings.search': 'Search API',
        'settings.searchHint': 'Optional: a JSON search endpoint such as SearXNG; results appear on the reading page. Empty uses external links only.',
        'settings.searchEndpoint': 'Search endpoint',
        'settings.searchKey': 'Search key (optional)',
        'settings.qaAutoSave': 'Learn from follow-ups',
        'settings.qaAutoSaveHint': 'Save each follow-up answer to the AI Q&A library for offline reuse; can turn off.',
        'settings.aiNoConfig': 'Fill in the endpoint, model and API key in Settings first.',
        'result.aiAnalyze': 'Online analysis',
        'result.deepReport': 'Generate deep report',
        'result.deepReportTitle': 'Case report (offline)',
        'result.deepReportCopy': 'Copy report',
        'result.deepReportSaved': 'Report copied',
        'result.direction': 'Question direction',
        'result.directionHint': 'Choose a direction and the small AI re-judges with that focus; timing and case matching follow it too.',
        'result.onlineSearch': 'Search online',
        'result.onlineSearchHint': 'Search public cases and outcomes with this hexagram and question; external sites, verify yourself.',
        'result.searchBing': 'Bing',
        'result.searchBaidu': 'Baidu',
        'result.ruleBasis': 'Classical rule basis',
        'result.ruleBasisHint': 'Searches 1263 public classical rules by hexagram, useful god and timing terms; expand for text and source.',
        'result.searchBilibili': 'Bilibili',
        'result.verifyTitle': 'Did this prediction come true?',
        'result.verifyHint': 'Every reading has independent buttons: pending / hit / partial / miss. Click to save instantly; change later anytime.',
        'result.viewRecords': 'View all records',
        'records.verifyLabel': 'Outcome',
        'result.searchZhihu': 'Zhihu',
        'result.searchGithub': 'GitHub',
        'result.searchWikisource': 'Wikisource',
        'result.searchApi': 'Search in app',
        'result.searchNoConfig': 'No search endpoint configured; set a JSON search endpoint such as SearXNG in Settings.',
        'result.searchLoading': 'Searching…',
        'result.searchNoResults': 'No usable results',
        'result.searchFailed': 'Search failed: {msg}',
        'result.followUp': 'Ask the small AI',
        'result.followUpHint': 'Type a specific follow-up; the small AI answers from this chart and direction.',
        'result.followUpPlaceholder': 'e.g. When should I raise this at work?',
        'result.followUpAsk': 'Answer',
        'result.followUpOnline': 'Searching online and generating…',
        'result.qaFill': 'Think 3 rounds into library',
        'result.qaBuilding': 'Generating 3 rounds, searching/model answering, saving…',
        'result.qaBuilt': 'Added {n} entries to the local Q&A library',
        'result.qaFailed': 'Nothing added; check search or AI settings',
        'result.qaHint': 'The small AI generates three rounds of likely questions (current state, action, timing/review), fetches search/model answers, and stores them locally for offline use.',
        'result.saveSearchCase': 'Save as case',
        'result.searchCaseSaved': 'Search result saved as a case; verify later',
        'result.aiTitle': 'Online deep analysis',
        'result.aiLoading': 'Requesting model analysis…',
        'result.aiFailed': 'Online analysis failed: {msg}',
        'result.aiCopy': 'Copy analysis',
        'settings.latitudeHint': 'North positive, south negative; used for sunrise, sunset and day length.',
        'result.latitudeUsed': 'Latitude {n}°',
        'result.sunrise': 'Sunrise',
        'result.sunset': 'Sunset',
        'result.dayLength': 'Day length',
        'settings.trueSolar': 'True solar time',
        'settings.utcOffset': 'UTC offset',
        'settings.utcOffsetHint': 'Hours from UTC, e.g. 8 for Beijing, -5 for New York; leave blank to follow the device. Add 1 for daylight saving.',
        'settings.utcOffsetAuto': 'Follow device',
        'settings.trueSolarHint': 'Corrects for longitude and the equation of time, for time casting and the four pillars.',
        'settings.sound': 'Sound',
        'settings.printStyle': 'Print layout',
        'settings.printCard': 'One-page card',
        'settings.printDetail': 'Detailed',
        'settings.printStudy': 'Study sheet',
        'settings.termReminder': 'Term reminder',
        'settings.termReminderHint': 'Checks the next 72 hours for a solar-term change when the app opens; no background push while the browser is closed.',
        'settings.termReminderBlocked': 'Notifications are not permitted',
        'settings.termIcs': 'Export term calendar',
        'settings.termIcsSaved': 'Term calendar exported; import it into your system calendar',
        'settings.locate': 'Locate',
        'settings.located': 'Located: {n}',
        'settings.currentLocation': 'Current location',
        'settings.locateFailed': 'Location unavailable; enter longitude manually.',
        'settings.contrast': 'High contrast',
        'settings.motion': 'Reduce motion',
        'settings.limits': 'Known limits',
        'settings.limitsText': 'A purely offline browser cannot push while closed; the English Tuan is a paraphrase, not a full translation; the case library is 30 selected cases, not exhaustive; stars, focus spirit and timing rules are references, not professional advice.',
        'settings.data': 'Data',
        'settings.autoBackup': 'Auto backup',
        'settings.autoBackupHint': 'Saves a recent snapshot in this browser whenever records change.',
        'settings.autoRestore': 'Restore auto backup ({n})',
        'settings.autoRestored': 'Restored from auto backup',
        'settings.dataCount': '{n} records on this device',
        'settings.backup': 'Back up all',
        'settings.restore': 'Restore backup',
        'settings.clear': 'Clear local data',
        'settings.about': 'About',
        'settings.version': 'Observing the figures 2.0 · offline',
        'settings.privacy': 'All computation and data stay on this device. No network requests, analytics or tracking.',
        'settings.license': 'Hexagram texts and third-party licences: see LICENSE / NOTICE.',
        'settings.offline': 'Single-file offline, no internet needed',
        'settings.reset': 'Reset settings',
        'settings.saved': 'Settings saved',
        'settings.healthNote': 'For health, legal or investment questions, consult a professional. A hexagram is for reflection only.',
        'common.close': 'Close',
        'common.cancel': 'Cancel',
        'common.save': 'Save',
        'common.on': 'On',
        'common.off': 'Off',
        'result.reading': 'Reading',
        'result.combined': 'Overall',
        'result.stageNow': 'Now · primary',
        'result.stageProcess': 'Process · nuclear',
        'result.stageOutcome': 'Outcome · changed',
        'result.position': 'Line position',
        'result.lineTone': 'Line tone',
        'result.lineTone.good': 'Favourable',
        'result.lineTone.even': 'Mixed',
        'result.lineTone.hard': 'Challenging',
        'result.bodyUseNote': 'Body and use now: {rel}; changed hexagram: {changed}',
        'result.bodyUseStatic': 'No moving lines, so body and use are not active; read the judgement and the figure.',
        'result.conclusion': 'Conclusion',
        'result.conclusionGood': 'On balance there is a workable opening; move with it, but the nuclear hexagram shows the middle stage is still unsettled, so guard the middle and the ending.',
        'result.conclusionEven': 'Gains and constraints balance out; success depends on people, timing and how you finish.',
        'result.conclusionHard': 'Both the outer situation and the moving line press against you; narrow the goal or wait, and defend before advancing.',
        'result.do': 'Do',
        'result.guard': 'Guard',
        'result.position.1': 'At the first stirring, watch and gather strength; do not rush.',
        'result.position.2': 'Inside the lower trigram, hold the centre and borrow support.',
        'result.position.3': 'At the inner-outer boundary, advance and retreat are both risky; be careful.',
        'result.position.4': 'Near the outer trigram, matters come to a head; read the moment and avoid overstepping.',
        'result.position.5': 'In the ruling place, lead by principle rather than by force.',
        'result.position.6': 'At the endgame, the work is in finishing and proportion; restraint brings a good end.',
        'result.tone.good': 'Favourable',
        'result.tone.even': 'Balanced',
        'result.tone.hard': 'Challenging',
        'result.advice': 'Reading',
        'result.questionLabel': 'Asked',
        'result.copy': 'Copy reading',
        'result.print': 'Print',
        'result.copied': 'Copied to the clipboard',
        'result.failed': 'Could not copy; select the text manually.',
        'result.reset': 'Cast again',
        'result.disclaimer': 'A traditional reading for reflection, not a substitute for a decision.',
        'result.movingAt': 'Line {n} moves',
        'result.bodyUseLine': 'The moving line is in the {side} trigram; it is the use, and the {other} trigram is the body.',
        'result.side.lower': 'lower',
        'result.side.upper': 'upper',
        'result.relation': 'Primary',
        'result.changedRelation': 'Changed',
        'result.adviceGood': 'The qi generates; move with the current and take the moment.',
        'result.adviceEven': 'Body and use hold each other; progress depends on steady human effort.',
        'result.adviceHard': 'Outer force presses; withdraw, gather strength, and wait for the time.',
        'rel.useSheng': 'Use generates body: help arrives from outside, and matters flow.',
        'rel.tiSheng': 'Body generates use: strength leaks outward; act within your means.',
        'rel.bihe': 'Body and use are in harmony: things stay level with mutual effort.',
        'rel.tiKe': 'Body overcomes use: the matter is in hand, but it will take work.',
        'rel.useKe': 'Use overcomes body: outer pressure is strong; defend rather than advance.',
        'rel.none': 'Body and use share one qi; watch how they move.',
        'history.title': 'Recent castings',
        'history.empty': 'Castings you make will be kept here.',
        'history.backup': 'Backup',
        'history.restore': 'Restore',
        'history.clear': 'Clear',
        'history.exported': 'Exported {n} readings',
        'history.imported': 'Imported {n} readings',
        'history.importedNone': 'No new readings in this backup',
        'history.importFailed': 'Could not read this backup file',
        'history.encryptedBackup': 'Encrypted backup',
        'history.passphrase': 'Set a backup passphrase (at least 6 characters)',
        'history.passphraseShort': 'Passphrase too short; cancelled',
        'history.encryptedExported': 'Encrypted backup exported',
        'history.decryptFailed': 'Wrong passphrase or damaged file',
        'history.encryptedRestore': 'This is an encrypted backup; enter its passphrase',
        'history.note': 'Stored on this device only; use Backup / Restore to move between devices.',
        'history.item': '{name} to {changed}',
        'history.numbers': '{a} · {b} · {c}',
        'history.text': 'Characters “{text}”',
        'history.time': 'Time casting',
        'history.coin': 'Six coin throws',
        'history.daily': 'Hexagram of the day',
        'history.qr': 'QR transfer',
        'history.untitled': 'No question recorded',
        'deriv.number1': 'First number {n} ÷ 8, remainder {r}{zero} → lower {tri} (innate number {num})',
        'deriv.number2': 'Second number {n} ÷ 8, remainder {r}{zero} → upper {tri} (innate number {num})',
        'deriv.number3': 'Third number {n} ÷ 6, remainder {r}{zero} → line {pos} moves',
        'deriv.zero8': ' (zero counts as 8)',
        'deriv.zero6': ' (zero counts as 6)',
        'deriv.textUpper': 'First half “{chars}”, {sum} strokes ÷ 8, remainder {r}{zero} → upper {tri}',
        'deriv.textLower': 'Second half “{chars}”, {sum} strokes ÷ 8, remainder {r}{zero} → lower {tri}',
        'deriv.textMoving': 'Total {sum} strokes ÷ 6, remainder {r}{zero} → line {pos} moves',
        'deriv.textSingle': 'Single character “{char}”, {sum} strokes: both trigrams are {tri}; line {pos} moves',
        'deriv.time1': '{y}-{m}-{d}: {base} ÷ 8, remainder {r}{zero} → upper {tri}',
        'deriv.time2': 'adding hour {h}: {total} ÷ 8, remainder {r}{zero} → lower {tri}',
        'deriv.time3': 'Total {total} ÷ 6, remainder {r}{zero} → line {pos} moves',
        'deriv.coinLine': 'Line {n}: {coins} = {value}{changing}',
        'deriv.coinChanging': ' (old {side}, moving)',
        'deriv.coinStatic': ' (still)',
        'deriv.randomSource': 'Random source: {source}; proof: {proof}',
        'deriv.coinYang': 'yang',
        'deriv.coinYin': 'yin',
        'deriv.daily': 'From {date}, number {seed}: hexagram {n}, line {pos} moves.',
        'deriv.manual': 'Manual lines: {lines}; moving: {changing}.',
        'panel.foot': 'Innate numbers: Qian 1, Dui 2, Li 3, Zhen 4, Xun 5, Kan 6, Gen 7, Kun 8',
        'panel.shortcuts': 'Shortcuts: Alt+1~6 switches casting mode, Ctrl/⌘+Enter casts.',
        'punct.colon': ': ',
        'unit.stroke': '{n} strokes',
        'time.justNow': 'just now',
      },
    }

    // ── styles ──────────────────────────────────────────────────────────────
    const CSS = `
.qg-page{position:relative;height:100%;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;-webkit-text-size-adjust:100%;background:
  radial-gradient(1100px 520px at 12% -12%,color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent),transparent 62%),
  radial-gradient(900px 500px at 108% 8%,color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,transparent),transparent 58%),
  var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);}
.qg-page *{box-sizing:border-box}
.qg-page button,.qg-page input,.qg-page textarea{touch-action:manipulation}
.qg-wrap{max-width:1180px;margin:0 auto;padding:30px 30px 72px}
.qg-head{display:flex;align-items:flex-start;gap:16px;flex-wrap:wrap;margin-bottom:26px}
.qg-brand{display:flex;align-items:center;gap:14px;min-width:0}
.qg-seal{width:48px;height:48px;flex:0 0 auto;display:grid;place-items:center;border-radius:13px;
  background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);
  font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:24px;line-height:1;
  box-shadow:0 10px 24px -14px color-mix(in srgb,var(--dsw-alias-label-primary) 60%,transparent)}
.qg-title{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:29px;font-weight:600;letter-spacing:.06em;line-height:1.2}
.qg-sub{margin:6px 0 0;font-size:13px;color:var(--dsw-alias-label-secondary);letter-spacing:.04em}
.qg-headRight{margin-left:auto;display:flex;align-items:center;gap:10px;padding-top:4px}
.qg-overline{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}
.qg-grid{display:grid;grid-template-columns:minmax(300px,382px) minmax(0,1fr);gap:24px;align-items:start}
.qg-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);
  border-radius:18px;box-shadow:0 18px 50px -40px color-mix(in srgb,var(--dsw-alias-label-primary) 45%,transparent)}
.qg-form{padding:20px;position:sticky;top:18px}
.qg-tabs{display:flex;gap:4px;padding:4px;border-radius:12px;overflow-x:auto;scrollbar-width:none;
  background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);margin-bottom:20px}
.qg-tabs::-webkit-scrollbar{display:none}
.qg-tab{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);
  flex:1 0 auto;padding:9px 12px;border-radius:9px;font:inherit;font-size:13.5px;letter-spacing:.05em;cursor:pointer;transition:.18s;white-space:nowrap}
.qg-tab:hover{color:var(--dsw-alias-label-primary)}
.qg-tab[aria-selected="true"]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);
  box-shadow:0 2px 8px -4px color-mix(in srgb,var(--dsw-alias-label-primary) 35%,transparent);font-weight:600}
.qg-field{margin-bottom:16px}
.qg-label{display:flex;align-items:center;justify-content:space-between;gap:8px;
  font-size:12px;letter-spacing:.1em;color:var(--dsw-alias-label-secondary);margin-bottom:7px}
.qg-voice{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);
  border-radius:999px;font:inherit;font-size:10px;padding:3px 8px;cursor:pointer;letter-spacing:.04em}
.qg-voice:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.qg-templateRow{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:6px}
.qg-templateRow span{font-size:9px;color:var(--dsw-alias-label-secondary);letter-spacing:.06em}
.qg-template{appearance:none;border:1px dashed var(--dsw-alias-border-l1);background:transparent;
  color:var(--dsw-alias-label-secondary);border-radius:999px;font:inherit;font-size:9.5px;padding:2px 7px;cursor:pointer}
.qg-template:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.qg-label b{font-weight:500;letter-spacing:.06em}
.qg-dot{width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-brand-primary);display:inline-block;margin-right:7px;vertical-align:1px}
.qg-input,.qg-area{width:100%;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;
  background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;outline:none;
  transition:border-color .16s,box-shadow .16s}
.qg-input{padding:11px 12px;font-size:14px}
.qg-area{padding:11px 12px;font-size:14px;line-height:1.7;resize:vertical;min-height:96px}
.qg-input:focus,.qg-area:focus{border-color:var(--dsw-alias-brand-primary);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent)}
.qg-input::placeholder,.qg-area::placeholder{color:color-mix(in srgb,var(--dsw-alias-label-secondary) 78%,transparent)}
.qg-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:16px}
.qg-numCell{position:relative;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;
  background:var(--dsw-alias-bg-base);padding:12px 10px 10px;transition:border-color .16s,box-shadow .16s}
.qg-numCell:focus-within{border-color:var(--dsw-alias-brand-primary);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,transparent)}
.qg-numTop{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:8px}
.qg-numTop span:first-child{font-size:11px;color:var(--dsw-alias-label-secondary);letter-spacing:.08em}
.qg-div{font-size:10px;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);
  border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:1px 6px;white-space:nowrap}
.qg-numInput{width:100%;border:0;background:transparent;color:var(--dsw-alias-label-primary);
  font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:27px;line-height:1.2;
  text-align:center;outline:none;padding:0;-moz-appearance:textfield}
.qg-numInput::-webkit-outer-spin-button,.qg-numInput::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.qg-numRole{text-align:center;font-size:11px;letter-spacing:.12em;color:var(--dsw-alias-label-secondary);margin-top:5px}
.qg-hint{font-size:11.5px;line-height:1.75;color:var(--dsw-alias-label-secondary);margin:0 0 16px;
  padding-left:10px;border-left:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 34%,transparent)}
.qg-primary{appearance:none;border:0;border-radius:12px;background:var(--dsw-alias-label-primary);
  color:var(--dsw-alias-bg-base);width:100%;padding:12px 16px;font:inherit;font-size:14.5px;font-weight:600;
  letter-spacing:.14em;cursor:pointer;transition:transform .14s,opacity .14s}
.qg-primary:hover{transform:translateY(-1px);opacity:.94}
.qg-primary:active{transform:translateY(0)}
.qg-primary:disabled{opacity:.45;cursor:not-allowed;transform:none}
.qg-ghost{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:transparent;
  color:var(--dsw-alias-label-secondary);border-radius:9px;padding:6px 10px;font:inherit;font-size:12px;
  cursor:pointer;transition:.16s}
.qg-ghost:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.qg-error{margin:0 0 13px;padding:9px 11px;border-radius:9px;font-size:12.5px;line-height:1.6;
  color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent);
  border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 24%,transparent)}
.qg-history{margin-top:22px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:16px}
.qg-historyHead{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px}
.qg-historyHead h3{margin:0;font-size:11.5px;letter-spacing:.16em;color:var(--dsw-alias-label-secondary);font-weight:500}
.qg-historyTools{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap}
.qg-historyNote{margin:0 0 8px;font-size:11.5px;line-height:1.6;color:var(--dsw-alias-state-success-primary)}
.qg-historyHint{margin-top:8px!important;margin-bottom:0!important}
.qg-historyList{display:flex;flex-direction:column;gap:6px;max-height:238px;overflow:auto;padding-right:2px}
.qg-historyRow{display:flex;align-items:center;gap:10px;width:100%;text-align:left;
  border:1px solid transparent;background:transparent;border-radius:9px;padding:7px 8px;font:inherit;color:inherit;cursor:pointer}
.qg-historyRow:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}
.qg-historyMark{width:22px;height:22px;flex:0 0 auto;border-radius:6px;display:grid;place-items:center;
  font-size:12px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);
  font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif}
.qg-historyBody{min-width:0;flex:1;display:block}
.qg-historyName{display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qg-historyMeta{display:block;font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.qg-emptyMini{font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.7;margin:2px 0 0}
.qg-foot{margin-top:18px;font-size:10.5px;line-height:1.7;color:var(--dsw-alias-label-secondary);letter-spacing:.03em}
.qg-result{min-width:0}
.qg-empty{padding:64px 34px;text-align:center;border:1px dashed var(--dsw-alias-border-l2);border-radius:18px;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 64%,transparent)}
.qg-emptyGlyph{display:flex;justify-content:center;gap:5px;margin-bottom:24px;opacity:.9}
.qg-emptyGlyph i{display:block;width:34px;height:6px;border-radius:2px;background:var(--dsw-alias-label-secondary);opacity:.38}
.qg-emptyGlyph i.broken{background:linear-gradient(90deg,var(--dsw-alias-label-secondary) 0 42%,transparent 42% 58%,var(--dsw-alias-label-secondary) 58% 100%);opacity:.32}
.qg-empty h2{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:24px;
  font-weight:500;letter-spacing:.12em}
.qg-empty p{margin:10px auto 0;max-width:360px;font-size:12.5px;line-height:1.8;color:var(--dsw-alias-label-secondary)}
.qg-emptyHint{margin-top:22px!important;font-size:11px!important;letter-spacing:.05em}
.qg-panel{animation:qg-rise .5s cubic-bezier(.2,.7,.2,1) both}
@keyframes qg-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.qg-hero{display:grid;grid-template-columns:168px minmax(0,1fr);gap:24px;align-items:center;
  padding:26px;border-radius:18px;position:relative;overflow:hidden;
  background:linear-gradient(135deg,var(--dsw-alias-bg-layer-1),color-mix(in srgb,var(--dsw-alias-bg-layer-2) 82%,var(--dsw-alias-brand-primary)));
  border:1px solid var(--dsw-alias-border-l1)}
.qg-hero:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.55;
  background:radial-gradient(340px 220px at 18% 40%,color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent),transparent 70%)}
.qg-figure{position:relative;display:flex;flex-direction:column;align-items:center;gap:11px;z-index:1}
.qg-triTag{font-size:10.5px;letter-spacing:.1em;color:var(--dsw-alias-label-secondary);display:flex;align-items:center;gap:5px;white-space:nowrap}
.qg-triTag b{font-weight:600;color:var(--dsw-alias-label-primary);font-size:11.5px}
.qg-hex{display:flex;flex-direction:column;gap:10px;padding:4px 0}
.qg-line{position:relative;height:7px;width:112px;display:flex;align-items:center}
.qg-line i{display:block;height:7px;border-radius:1.5px;background:var(--dsw-alias-label-primary);opacity:.86;
  animation:qg-draw .45s cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--i)*65ms)}
.qg-line.yang i{width:100%}
.qg-line.yin{gap:22%}
.qg-line.yin i{width:39%}
.qg-line.moving i{background:var(--dsw-alias-state-warn-primary);opacity:1;
  box-shadow:0 0 14px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 42%,transparent)}
.qg-line.moving:after{content:"";position:absolute;right:-15px;top:50%;width:5px;height:5px;border-radius:50%;
  transform:translateY(-50%);background:var(--dsw-alias-state-warn-primary);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent)}
@keyframes qg-draw{from{transform:scaleX(.08);opacity:0}to{transform:scaleX(1);opacity:.86}}
.qg-heroText{position:relative;z-index:1;min-width:0}
.qg-kicker{font-size:11px;letter-spacing:.2em;color:var(--dsw-alias-label-secondary);margin-bottom:7px}
.qg-hexName{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:34px;font-weight:600;letter-spacing:.08em;line-height:1.15;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.qg-hexName .sym{font-size:30px;color:var(--dsw-alias-label-secondary);font-weight:400;opacity:.72}
.qg-pinyin{margin-top:5px;font-size:11.5px;letter-spacing:.16em;color:var(--dsw-alias-label-secondary);text-transform:uppercase}
.qg-judge{margin:14px 0 0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:15px;line-height:1.9;color:var(--dsw-alias-label-primary);max-width:54ch}
.qg-badges{display:flex;gap:7px;flex-wrap:wrap;margin-top:15px}
.qg-badge{font-size:10.5px;letter-spacing:.04em;color:var(--dsw-alias-label-secondary);
  border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:3px 9px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 40%,transparent)}
.qg-badge.tone-good{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 34%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}
.qg-badge.tone-even{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 34%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent)}
.qg-badge.tone-hard{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent)}
.qg-question{margin:12px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.65}
.qg-question b{font-weight:500;color:var(--dsw-alias-label-primary)}
.qg-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0 0}
.qg-secondary{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);
  color:var(--dsw-alias-label-primary);border-radius:9px;padding:6px 11px;font:inherit;font-size:12px;cursor:pointer;transition:.16s}
.qg-secondary:hover{border-color:var(--dsw-alias-border-l2)}
.qg-note{font-size:11px;color:var(--dsw-alias-label-secondary)}
.qg-miniRow{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}
.qg-mini{display:flex;gap:15px;align-items:center;padding:16px;border-radius:14px;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1)}
.qg-miniFigure{flex:0 0 auto}
.qg-mini .qg-hex{gap:6px;gap:5px}
.qg-mini .qg-line{width:72px;height:5px}
.qg-mini .qg-line i{height:5px;animation-duration:.35s}
.qg-mini .qg-line.moving:after{right:-10px;width:4px;height:4px}
.qg-miniText{min-width:0}
.qg-miniKick{font-size:10px;letter-spacing:.16em;color:var(--dsw-alias-label-secondary);margin-bottom:3px}
.qg-miniName{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:20px;font-weight:600;letter-spacing:.06em;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qg-miniNo{font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-top:4px;letter-spacing:.04em}
.qg-section{margin-top:20px;padding:21px 22px;border-radius:15px;background:var(--dsw-alias-bg-layer-1);
  border:1px solid var(--dsw-alias-border-l1)}
.qg-timeline{display:flex;align-items:center;gap:6px;margin:10px 0 0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);
  border-radius:10px;background:var(--dsw-alias-bg-layer-1);overflow:auto}
.qg-timelineStage{display:flex;align-items:baseline;gap:5px;padding:4px 8px;border-radius:7px;white-space:nowrap}
.qg-timelineStage span{font-size:8.5px;letter-spacing:.08em;color:var(--dsw-alias-label-secondary)}
.qg-timelineStage strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:13px}
.qg-timelineStage.primary{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}
.qg-timelineArrow{font-size:10px;color:var(--dsw-alias-label-secondary)}
.qg-sectionHead{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.qg-secNo{width:22px;height:22px;flex:0 0 auto;border-radius:6px;display:grid;place-items:center;
  font-size:9.5px;letter-spacing:.02em;color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent);
  border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent);
  font-variant-numeric:tabular-nums}
.qg-sectionHead h3{margin:0;font-size:13px;letter-spacing:.14em;font-weight:600}
.qg-classic{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:15px;line-height:2;
  margin:0;letter-spacing:.015em}
.qg-classic + .qg-classic{margin-top:9px}
.qg-tuan{margin:11px 0 0;font-size:12.5px;line-height:1.95;color:var(--dsw-alias-label-secondary)}
.qg-tuanGist{margin:8px 0 0;padding:7px 9px;border-left:2px solid var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,transparent);font-size:11px;line-height:1.7;
  color:var(--dsw-alias-label-secondary)}
.qg-tuanGist b{color:var(--dsw-alias-brand-primary);font-weight:600;margin-right:4px}
.qg-directionRow{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 12px}
.qg-direction{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);
  border-radius:999px;font:inherit;font-size:10.5px;padding:4px 10px;cursor:pointer}
.qg-direction.active{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}
.qg-smallAi{padding:11px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,transparent);
  border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,transparent)}
.qg-smallAiHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.qg-smallAiBadge{font-size:9.5px;padding:2px 7px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);
  color:var(--dsw-alias-label-secondary)}
.qg-smallAiBadge.level-高{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.qg-smallAiHead strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:13px}
.qg-smallAiDirection{margin:5px 0 0;font-size:11px;color:var(--dsw-alias-label-secondary)}
.qg-smallAi ul{margin:6px 0 0;padding-left:16px}
.qg-smallAi li{font-size:11px;line-height:1.7;color:var(--dsw-alias-label-secondary);margin:3px 0}
.qg-searchResults{display:flex;flex-direction:column;gap:5px;margin-top:8px}
.qg-searchResult{padding:7px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;
  background:var(--dsw-alias-bg-layer-1)}
.qg-searchResult a{display:block;text-decoration:none;color:inherit}
.qg-searchResult strong{font-size:11.5px;color:var(--dsw-alias-brand-primary)}
.qg-searchResult p{margin:2px 0 0;font-size:10.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.qg-followUp{margin:10px 0 0;padding:10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px}
.qg-followUpHead{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.qg-followUpHead strong{font-size:12px}
.qg-followUpHead span{font-size:10px;color:var(--dsw-alias-label-secondary)}
.qg-followUpInput{display:flex;gap:6px;margin-top:7px}
.qg-followUpInput .qg-input{flex:1;min-width:0}
.qg-followAnswer{margin-top:9px;padding:9px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2)}
.qg-followAnswer strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:12.5px}
.qg-followAnswer ul{margin:5px 0 0;padding-left:15px}
.qg-followAnswer li{font-size:11px;line-height:1.7;color:var(--dsw-alias-label-secondary);margin:3px 0}
.qg-followAdvice{margin:6px 0 0;font-size:11px;line-height:1.7;color:var(--dsw-alias-label-primary)}
.qg-followAdvice b{color:var(--dsw-alias-brand-primary);margin-right:3px}
.qg-ruleMeta{font-size:9.5px;color:var(--dsw-alias-label-secondary);margin:3px 0}
.qg-ruleText{font-size:11px;line-height:1.75;color:var(--dsw-alias-label-primary);margin:3px 0}
.qg-searchRow{display:flex;gap:6px;margin:6px 0 10px}
.qg-searchRow .qg-input{flex:1}
.qg-ceziForm{max-width:560px}
.qg-ceziCharInput{font-size:24px;text-align:center;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif}
.qg-ceziRun{font-size:14px;padding:8px 18px}
.qg-ceziSlip{max-width:560px;margin-top:12px;text-align:center}
.qg-ceziChar{font-size:64px;line-height:1.2;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  color:var(--dsw-alias-brand-primary)}
.qg-ceziPoem{font-size:14px;line-height:1.9;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;margin:3px 0}
.qg-ceziMeta{font-size:10.5px;color:var(--dsw-alias-label-secondary);line-height:1.6;margin:6px 0}
.qg-muted{color:var(--dsw-alias-label-secondary)}
.qg-derivList{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.qg-derivList li{font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary);
  padding-left:14px;position:relative}
.qg-derivList li:before{content:"";position:absolute;left:0;top:.72em;width:5px;height:5px;border-radius:50%;
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent)}
.qg-movingQuote{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:16px;line-height:2;
  margin:0;padding:13px 16px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,transparent);
  border-left:3px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 62%,transparent)}
.qg-bodyGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:13px}
.qg-bodyCell{padding:12px 13px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}
.qg-bodyCell span{display:block;font-size:10px;letter-spacing:.14em;color:var(--dsw-alias-label-secondary);margin-bottom:5px}
.qg-bodyCell strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:17px;font-weight:600;letter-spacing:.05em}
.qg-bodyCell em{font-style:normal;font-size:11px;color:var(--dsw-alias-label-secondary);margin-left:6px}
.qg-rel{display:flex;flex-direction:column;gap:7px;margin-bottom:13px}
.qg-relRow{display:flex;align-items:flex-start;gap:9px;font-size:12.5px;line-height:1.7}
.qg-relTag{flex:0 0 auto;font-size:10px;letter-spacing:.06em;color:var(--dsw-alias-label-secondary);
  border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:1px 7px;margin-top:2px}
.qg-advice{margin:0;font-size:13px;line-height:1.85}
.qg-advice b{font-weight:600}
.qg-readingLead{margin:0 0 15px;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:17px;line-height:1.9;letter-spacing:.015em}
.qg-readingLead b{font-weight:600;color:var(--dsw-alias-brand-primary);margin-right:6px}
.qg-stageList{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}
.qg-stage{padding:12px 13px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);
  border:1px solid var(--dsw-alias-border-l1);min-width:0}
.qg-stage > span{display:block;font-size:10px;letter-spacing:.12em;color:var(--dsw-alias-label-secondary);margin-bottom:6px}
.qg-stage strong{display:block;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:15.5px;font-weight:600;letter-spacing:.04em;line-height:1.4}
.qg-stage p{margin:5px 0 0;font-size:11.5px;line-height:1.75;color:var(--dsw-alias-label-secondary)}
.qg-readingGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
.qg-readingNote{padding:12px 13px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 58%,transparent)}
.qg-readingNote > span{display:flex;align-items:center;gap:7px;font-size:10px;letter-spacing:.12em;
  color:var(--dsw-alias-label-secondary);margin-bottom:5px}
.qg-readingNote p{margin:0;font-size:12.5px;line-height:1.8}
.qg-lineToneBadge{font-size:9.5px;letter-spacing:.04em;border-radius:999px;padding:1px 7px;
  border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.qg-lineToneBadge[data-tone="good"]{color:var(--dsw-alias-state-success-primary);
  border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 34%,transparent)}
.qg-lineToneBadge[data-tone="hard"]{color:var(--dsw-alias-state-error-primary);
  border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,transparent)}
.qg-lineToneBadge[data-tone="even"]{color:var(--dsw-alias-state-warn-primary);
  border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 34%,transparent)}
.qg-conclusion{margin:0 0 12px;padding:13px 15px;border-radius:10px;font-size:13px;line-height:1.9;
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,transparent);
  border-left:3px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 58%,transparent)}
.qg-conclusion b{font-weight:600;margin-right:4px}
.qg-doAvoid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qg-do,.qg-guard{padding:12px 13px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-layer-2)}
.qg-do{border-left:3px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,transparent)}
.qg-guard{border-left:3px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent)}
.qg-do span,.qg-guard span{display:block;font-size:10px;letter-spacing:.14em;margin-bottom:5px}
.qg-do span{color:var(--dsw-alias-state-success-primary)}
.qg-guard span{color:var(--dsw-alias-state-warn-primary)}
.qg-do p,.qg-guard p{margin:0;font-size:12.5px;line-height:1.8}
.qg-miniJudge{margin:5px 0 0;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.qg-disclaimer{margin:18px 2px 0;font-size:10.5px;line-height:1.7;color:var(--dsw-alias-label-secondary);
  display:flex;align-items:flex-start;gap:7px}
.qg-disclaimer:before{content:"";width:4px;height:4px;border-radius:50%;background:var(--dsw-alias-label-secondary);
  margin-top:.62em;flex:0 0 auto;opacity:.6}
.qg-toast{font-size:11.5px;color:var(--dsw-alias-state-success-primary);margin-left:2px}
.qg-nav{display:flex;gap:4px;padding:4px;margin:0 0 18px;border-radius:12px;background:var(--dsw-alias-bg-layer-2);
  border:1px solid var(--dsw-alias-border-l1);overflow-x:auto;scrollbar-width:none}
.qg-nav::-webkit-scrollbar{display:none}
.qg-navBtn{flex:1 0 auto;appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);
  border-radius:9px;padding:8px 16px;font:inherit;font-size:12.5px;letter-spacing:.08em;cursor:pointer;white-space:nowrap}
.qg-navBtn:hover{color:var(--dsw-alias-label-primary)}
.qg-navBtn.active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:600;
  box-shadow:0 2px 8px -5px color-mix(in srgb,var(--dsw-alias-label-primary) 40%,transparent)}
.qg-pagePanel{animation:qg-rise .4s cubic-bezier(.2,.7,.2,1) both;min-width:0}
.qg-pageHead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.qg-pageHead h2{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:24px;font-weight:600;letter-spacing:.06em}
.qg-pageHead p{margin:6px 0 0;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
.qg-pageActions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.qg-subHead{margin-top:28px;margin-bottom:12px}
.qg-search{width:100%;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);
  color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;padding:10px 13px;outline:none}
.qg-search:focus{border-color:var(--dsw-alias-brand-primary);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.qg-searchInline{flex:1 1 220px;width:auto;min-width:180px}
.qg-select{border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1);
  color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;padding:8px 10px;outline:none}
.qg-selectFull{width:100%;font-size:14px;padding:10px 12px}
.qg-dailyCard{padding:18px;border-radius:15px;border:1px solid var(--dsw-alias-border-l1);
  background:linear-gradient(135deg,var(--dsw-alias-bg-layer-1),color-mix(in srgb,var(--dsw-alias-bg-layer-2) 80%,var(--dsw-alias-brand-primary)));
  margin-bottom:14px}
.qg-dailyTop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.qg-dailyTop .qg-kicker{margin:0}
.qg-dailyMain{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.qg-dailyMain .qg-hex{gap:6px}
.qg-dailyMain .qg-line{width:74px;height:5px}
.qg-dailyMain .qg-line i{height:5px}
.qg-dailyName{display:block;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:22px;font-weight:600;letter-spacing:.06em;margin-bottom:4px}
.qg-dailyMain p{margin:0;max-width:440px;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
.qg-hexGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px;margin:14px 0}
.qg-hexCard{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto auto;column-gap:9px;
  text-align:left;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-1);
  color:inherit;font:inherit;padding:11px 12px;cursor:pointer;transition:.16s;min-width:0}
.qg-hexCard:hover{border-color:var(--dsw-alias-border-l2);transform:translateY(-1px)}
.qg-hexCardSym{grid-row:1 / span 3;font-size:28px;line-height:1;color:var(--dsw-alias-label-secondary);align-self:center}
.qg-hexCardName{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:17px;font-weight:600;letter-spacing:.05em}
.qg-hexCardNo{font-size:10px;color:var(--dsw-alias-label-secondary);letter-spacing:.04em}
.qg-hexCardJudge{font-size:10.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow:hidden;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;margin-top:3px}
.qg-libraryDetail{margin:18px 0;padding:18px;border-radius:15px;border:1px solid var(--dsw-alias-border-l2);
  background:var(--dsw-alias-bg-layer-1)}
.qg-libraryDetailTop{display:flex;gap:22px;align-items:flex-start;flex-wrap:wrap;margin-bottom:12px}
.qg-libraryDetailTop .qg-hex{gap:7px;flex:0 0 auto}
.qg-libraryDetailTop .qg-line{width:120px;height:6px}
.qg-libraryDetailTop .qg-line i{height:6px}
.qg-lineTexts{margin-top:12px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:10px}
.qg-lineTexts p{margin:0;padding:6px 0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:13px;line-height:1.8;color:var(--dsw-alias-label-primary);border-bottom:1px solid var(--dsw-alias-border-l1)}
.qg-lineTexts p:last-child{border-bottom:0}
.qg-imageGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qg-triGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
.qg-triCard{padding:12px 13px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-layer-2);min-width:0}
.qg-triCardHead{display:flex;align-items:center;gap:8px;margin-bottom:5px}
.qg-triSymbol{font-size:20px;line-height:1;color:var(--dsw-alias-label-secondary)}
.qg-triCardHead strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:17px;font-weight:600;letter-spacing:.04em}
.qg-triTagText{font-size:10px;color:var(--dsw-alias-label-secondary);margin-left:auto;letter-spacing:.08em}
.qg-triCard p{margin:2px 0 0;font-size:11px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
.qg-glossary{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qg-glossaryItem{padding:11px 13px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.qg-glossaryItem strong{display:block;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:14px;margin-bottom:3px}
.qg-glossaryItem p{margin:0;font-size:11.5px;line-height:1.75;color:var(--dsw-alias-label-secondary)}
.qg-recordFilters{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.qg-recordStats{margin:6px 0 10px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.qg-recordList{display:flex;flex-direction:column;gap:8px}
.qg-outcomeRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px}
.qg-verifyRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0}
.qg-verifyLabel{font-size:11px;font-weight:600;color:var(--dsw-alias-label-primary);margin-right:2px}
.qg-verifyBtn{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);
  color:var(--dsw-alias-label-primary);border-radius:999px;padding:6px 13px;font:inherit;font-size:12px;
  font-weight:600;cursor:pointer;line-height:1.2}
.qg-verifyBtn:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.qg-verifyBtn.active.hit{background:#2e7d32;border-color:#2e7d32;color:#fff}
.qg-verifyBtn.active.partial{background:#b26a00;border-color:#b26a00;color:#fff}
.qg-verifyBtn.active.miss{background:#b3261e;border-color:#b3261e;color:#fff}
.qg-verifyBtn.active.pending{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.qg-section[data-section="17"]{border:2px solid var(--dsw-alias-brand-primary);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,transparent);border-radius:12px;padding:11px 12px;margin-top:10px}
.qg-outcomeSelect{width:auto;min-width:86px;font-size:10.5px;padding:4px 6px}
.qg-outcomeDate{width:128px;font-size:10.5px;padding:4px 6px}
.qg-overdue{font-size:9px;padding:1px 6px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-alias-warning,#b8860b) 45%,transparent);
  color:var(--dsw-alias-warning,#b8860b)}
.qg-correction{padding:6px 0;border-top:1px dashed var(--dsw-alias-border-l1)}
.qg-correction:first-of-type{border-top:0}
.qg-correction span{font-size:9px;color:var(--dsw-alias-label-secondary)}
.qg-correction p{margin:2px 0;font-size:11px;line-height:1.65;color:var(--dsw-alias-label-primary)}
.qg-correction button{margin-top:2px}
.qg-record{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:10px 12px}
.qg-recordTop{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.qg-recordMain{flex:1 1 260px;display:flex;align-items:center;gap:11px;border:0;background:transparent;
  color:inherit;font:inherit;text-align:left;cursor:pointer;padding:2px 0;min-width:0}
.qg-recordSymbol{font-size:26px;line-height:1;color:var(--dsw-alias-label-secondary);flex:0 0 auto}
.qg-recordText{min-width:0}
.qg-recordText strong{display:block;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:15.5px;font-weight:600;letter-spacing:.04em}
.qg-recordText span{display:block;font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-top:2px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qg-recordTools{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-left:auto}
.qg-iconBtn{appearance:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);
  border-radius:8px;width:30px;height:30px;font:inherit;font-size:15px;cursor:pointer;line-height:1}
.qg-iconBtn:hover{background:var(--dsw-alias-bg-layer-2)}
.qg-iconBtn.active{color:var(--dsw-alias-state-warn-primary)}
.qg-recordNote{margin:8px 0 0;padding:8px 10px;border-radius:8px;font-size:12px;line-height:1.7;
  background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:pre-wrap}
.qg-noteEditor{margin-top:8px}
.qg-settingsGroup{padding:18px;border-radius:14px;border:1px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-layer-1);margin-bottom:12px}
.qg-settingsGroup h3{margin:0 0 12px;font-size:12px;letter-spacing:.16em;font-weight:600}
.qg-settingRow{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
  padding:9px 0;border-top:1px solid var(--dsw-alias-border-l1)}
.qg-settingRow:first-of-type{border-top:0}
.qg-settingRow > span{font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.qg-longitude{width:110px;text-align:right;font-variant-numeric:tabular-nums}
.qg-longitudeRow{display:flex;align-items:center;gap:6px}
.qg-coordRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.qg-coordRow label{display:flex;align-items:center;gap:4px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.qg-coord{width:82px;text-align:right;font-variant-numeric:tabular-nums}
.qg-utcOffset{width:82px;text-align:right;font-variant-numeric:tabular-nums}
.qg-regionInput{width:150px;text-align:left}
.qg-aiInput{width:min(300px,52vw);text-align:left;font-size:11px}
.qg-seg{display:inline-flex;gap:3px;padding:3px;border-radius:9px;background:var(--dsw-alias-bg-layer-2);
  border:1px solid var(--dsw-alias-border-l1);flex-wrap:wrap}
.qg-segBtn{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);
  border-radius:7px;padding:5px 9px;font:inherit;font-size:11.5px;cursor:pointer}
.qg-segBtn[aria-pressed="true"]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);
  font-weight:600;box-shadow:0 1px 5px -3px color-mix(in srgb,var(--dsw-alias-label-primary) 40%,transparent)}
.qg-relatedRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:12px;font-size:12px;
  color:var(--dsw-alias-label-secondary)}
.qg-relatedRow .qg-relTag{margin-top:0}
.qg-categoryNote,.qg-timing{margin:10px 0 0;padding:10px 12px;border-radius:9px;font-size:12px;line-height:1.8;
  background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}
.qg-categoryNote b,.qg-timing b{color:var(--dsw-alias-label-primary);font-weight:600;margin-right:3px}
.qg-coinBox{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px;border-radius:12px;
  border:1px dashed var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);margin-bottom:14px}
.qg-coinDots{font-size:30px;letter-spacing:.3em;color:var(--dsw-alias-brand-primary);font-family:"Songti SC",serif}
.qg-coinRow{display:flex;gap:12px;justify-content:center}
.qg-coin{width:44px;height:44px;border-radius:50%;border:1px solid var(--dsw-alias-border-l2);
  background:linear-gradient(145deg,var(--dsw-alias-bg-layer-1),var(--dsw-alias-bg-layer-2));
  display:grid;place-items:center;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:17px;color:var(--dsw-alias-brand-primary);box-shadow:0 3px 8px -5px color-mix(in srgb,var(--dsw-alias-label-primary) 45%,transparent)}
.qg-coin.flip{animation:qg-coin-flip .75s cubic-bezier(.2,.7,.2,1) both}
@keyframes qg-coin-flip{
  0%{transform:rotateY(0) translateY(0)}
  45%{transform:rotateY(540deg) translateY(-16px)}
  100%{transform:rotateY(1080deg) translateY(0)}
}
.qg-coinBox p{margin:0;font-size:11.5px;line-height:1.75;color:var(--dsw-alias-label-secondary);text-align:center}
.qg-manual{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}
.qg-manualRow{display:flex;align-items:center;gap:8px}
.qg-manualLabel{width:20px;font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.qg-manualToggle,.qg-manualMove{appearance:none;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;
  background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;padding:6px 0}
.qg-manualToggle{flex:1;font-family:"Songti SC","STSong","SimSun",serif;font-size:14px;letter-spacing:.1em}
.qg-manualToggle.yang{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base)}
.qg-manualMove{width:42px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.qg-manualMove.active{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary);
  background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent)}
.qg-sixWrap{overflow-x:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;margin:10px 0}
.qg-sixTable{border-collapse:collapse;width:100%;min-width:760px;font-size:12px}
.qg-sixTable th,.qg-sixTable td{padding:8px 10px;text-align:left;border-bottom:1px solid var(--dsw-alias-border-l1);white-space:nowrap}
.qg-sixTable th{font-weight:500;color:var(--dsw-alias-label-secondary);font-size:10.5px;letter-spacing:.06em;
  background:var(--dsw-alias-bg-layer-2)}
.qg-sixTable tbody tr:last-child td{border-bottom:0}
.qg-sixTable tr.moving td{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);
  color:var(--dsw-alias-state-warn-primary)}
.qg-palaceWrap{overflow-x:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;margin:8px 0 10px}
.qg-palaceTable{border-collapse:collapse;width:100%;min-width:620px;font-size:11.5px}
.qg-palaceTable th,.qg-palaceTable td{padding:7px 8px;text-align:center;border-bottom:1px solid var(--dsw-alias-border-l1);border-right:1px solid var(--dsw-alias-border-l1)}
.qg-palaceTable th{background:var(--dsw-alias-bg-layer-2);font-weight:500;color:var(--dsw-alias-label-secondary);font-size:10px;letter-spacing:.03em}
.qg-palaceTable th:first-child{text-align:left;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.qg-palaceTable tr:last-child td,.qg-palaceTable tr:last-child th{border-bottom:0}
.qg-palaceCell{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-primary);
  font:inherit;font-size:12px;cursor:pointer;padding:2px 4px;border-radius:5px}
.qg-palaceCell:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-brand-primary)}
.qg-baguaRow{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qg-bagua{padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.qg-baguaTitle{text-align:center;font-size:10.5px;letter-spacing:.14em;color:var(--dsw-alias-label-secondary);margin-bottom:8px}
.qg-baguaGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;max-width:280px;margin:0 auto}
.qg-baguaCell,.qg-baguaCenter{aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);gap:1px}
.qg-baguaCell span{font-size:16px;color:var(--dsw-alias-label-secondary)}
.qg-baguaCell strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:13px;font-weight:600}
.qg-baguaCell em{font-style:normal;font-size:9px;color:var(--dsw-alias-label-secondary)}
.qg-baguaCenter{font-size:30px;color:var(--dsw-alias-brand-primary);background:transparent;border-style:dashed}
.qg-matrixTable{min-width:520px}
.qg-matrixTable th:first-child{text-align:center;white-space:nowrap}
.qg-caseList{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:9px}
.qg-case{padding:11px 13px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.qg-caseHead{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:5px}
.qg-caseHead strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:13px}
.qg-caseSource{font-size:9.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.qg-case p{margin:4px 0 0;font-size:11.5px;line-height:1.75;color:var(--dsw-alias-label-secondary)}
.qg-case b{color:var(--dsw-alias-label-primary);font-weight:600;margin-right:2px}
.qg-caseQ{color:var(--dsw-alias-label-primary)!important}
.qg-caseOutcome{color:var(--dsw-alias-brand-primary)!important}
.qg-caseLesson{border-top:1px dashed var(--dsw-alias-border-l1);padding-top:6px;margin-top:7px!important}
.qg-caseTags{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px;align-items:center}
.qg-caseTags span,.qg-caseTag{font-size:9px;padding:1px 6px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);
  color:var(--dsw-alias-label-secondary);background:transparent;font:inherit;cursor:pointer}
.qg-caseTag:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.qg-caseTags a{margin-left:auto;font-size:9.5px;color:var(--dsw-alias-brand-primary);text-decoration:none}
.qg-videoList{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:7px}
.qg-videoItem{display:flex;flex-direction:column;gap:3px;padding:9px 10px;border:1px solid var(--dsw-alias-border-l1);
  border-radius:9px;background:var(--dsw-alias-bg-layer-1);text-decoration:none;color:inherit}
.qg-videoItem:hover{border-color:var(--dsw-alias-border-l2)}
.qg-videoPlatform{font-size:9px;letter-spacing:.08em;color:var(--dsw-alias-brand-primary)}
.qg-videoItem strong{font-size:11.5px;font-weight:600;line-height:1.5}
.qg-videoItem p{margin:0;font-size:10.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.qg-methodGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.qg-methodCard{padding:10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;
  background:var(--dsw-alias-bg-layer-1)}
.qg-methodCard strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:12px;
  display:block;margin-bottom:4px;color:var(--dsw-alias-brand-primary)}
.qg-methodCard p{margin:0;font-size:11px;line-height:1.75;color:var(--dsw-alias-label-secondary)}
.qg-sourceList{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:7px}
.qg-source{padding:9px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1)}
.qg-sourceHead{display:flex;align-items:baseline;justify-content:space-between;gap:6px}
.qg-sourceHead strong{font-size:11.5px}
.qg-sourceHead span{font-size:9px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.qg-source p{margin:4px 0;font-size:10.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.qg-source a{font-size:9px;color:var(--dsw-alias-brand-primary);text-decoration:none;word-break:break-all}
.qg-quizCard{padding:16px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1)}
.qg-quizMain{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.qg-quizSymbol{font-size:52px;line-height:1;color:var(--dsw-alias-label-secondary)}
.qg-quizQ{margin:0 0 8px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.qg-quizOptions{display:flex;gap:6px;flex-wrap:wrap}
.qg-quizOption{appearance:none;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);
  color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;padding:6px 13px;cursor:pointer}
.qg-quizOption:hover{border-color:var(--dsw-alias-brand-primary)}
.qg-quizOption.correct{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary);
  background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}
.qg-quizOption.wrong{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);
  background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent)}
.qg-quizResult{margin:10px 0 0;font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.qg-quizEmpty{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.qg-mistakes{margin:10px 0 0;font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.7}
.qg-astroGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin-bottom:10px}
.qg-astroCell{padding:11px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2);text-align:center}
.qg-astroCell span{display:block;font-size:9.5px;letter-spacing:.1em;color:var(--dsw-alias-label-secondary);margin-bottom:4px}
.qg-astroCell strong{display:block;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:18px;font-weight:600;letter-spacing:.05em}
.qg-astroMeta{display:flex;flex-wrap:wrap;gap:7px 16px;font-size:11.5px;line-height:1.8;color:var(--dsw-alias-label-secondary)}
.qg-astroMeta span{white-space:nowrap}
.qg-termAlert{margin:10px 0 0;padding:9px 11px;border-radius:8px;font-size:11.5px;line-height:1.75;
  color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent);
  border-left:3px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent)}
.qg-timingDates{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.qg-timingDate{padding:9px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2)}
.qg-timingDate strong{display:block;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:13px}
.qg-timingDate span{display:block;font-size:11px;color:var(--dsw-alias-brand-primary);margin-top:2px}
.qg-timingDate em{display:block;font-style:normal;font-size:10px;color:var(--dsw-alias-label-secondary);margin-top:2px}
.qg-timingGroup{margin-top:14px}
.qg-timingGroupHead{display:flex;align-items:center;gap:8px;margin:0 0 8px}
.qg-timingBadge{display:inline-flex;align-items:center;border-radius:999px;padding:2px 9px;font-size:10px;
  letter-spacing:.08em;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.qg-timingBadge.main{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);
  color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent)}
.qg-timingBadge.secondary{border-color:color-mix(in srgb,var(--dsw-alias-warning,#b8860b) 38%,transparent)}
.qg-timingHint{font-size:10px;color:var(--dsw-alias-label-secondary)}
.qg-timingCard{padding:10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;
  background:var(--dsw-alias-bg-layer-1)}
.qg-timingCard.main{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 38%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,var(--dsw-alias-bg-layer-1))}
.qg-timingTop{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap}
.qg-timingTop strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:14px}
.qg-timingGz{font-size:10px;color:var(--dsw-alias-label-secondary)}
.qg-timingScore{margin-left:auto;font-size:10px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.qg-timingEvent,.qg-timingReason,.qg-timingAdvice{margin:5px 0 0;font-size:11px;line-height:1.7}
.qg-timingEvent b,.qg-timingReason b,.qg-timingAdvice b{color:var(--dsw-alias-label-secondary);font-weight:500}
.qg-timingEvent{color:var(--dsw-alias-label-primary)}
.qg-timingReason,.qg-timingAdvice{color:var(--dsw-alias-label-secondary)}
.qg-timingRemind{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);
  border-radius:999px;font:inherit;font-size:9.5px;padding:2px 8px;margin-top:6px;cursor:pointer}
.qg-timingRemind:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.qg-reminders{margin:8px 0 12px;padding:9px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px}
.qg-remindersHead{display:flex;align-items:center;justify-content:space-between;margin-bottom:5px}
.qg-remindersHead h3{margin:0;font-size:11px;letter-spacing:.08em;color:var(--dsw-alias-label-secondary)}
.qg-reminder{display:flex;align-items:center;gap:8px;font-size:11px;padding:3px 0;color:var(--dsw-alias-label-primary)}
.qg-reminderDate{font-variant-numeric:tabular-nums;color:var(--dsw-alias-brand-primary);min-width:44px}
.qg-reminder button{margin-left:auto}
.qg-compare{margin:8px 0 12px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,transparent);
  border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,transparent)}
.qg-compareHead{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px}
.qg-compareHead h3{margin:0;font-size:11px;letter-spacing:.08em;color:var(--dsw-alias-brand-primary)}
.qg-compareGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.qg-compareCard{padding:8px 9px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1)}
.qg-compareDate{display:block;font-size:9px;color:var(--dsw-alias-label-secondary);margin-bottom:3px}
.qg-compareCard strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:12px}
.qg-compareCard p{margin:3px 0 0;font-size:10.5px;line-height:1.65;color:var(--dsw-alias-label-secondary)}
.qg-compareNote{color:var(--dsw-alias-label-primary)!important}
.qg-sixDetails{margin-top:8px;padding:7px 9px;border:1px dashed var(--dsw-alias-border-l1);border-radius:8px}
.qg-sixDetails>summary,.qg-sixDetail>summary{cursor:pointer;font-size:10.5px;color:var(--dsw-alias-label-secondary)}
.qg-sixDetail{margin:4px 0 0 10px}
.qg-sixDetail p{margin:3px 0 0;font-size:10.5px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
.qg-messageGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:7px}
.qg-messageCard{appearance:none;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1);
  color:var(--dsw-alias-label-primary);font:inherit;padding:9px 8px;cursor:pointer;text-align:center;display:flex;
  flex-direction:column;align-items:center;gap:4px}
.qg-messageCard:hover{border-color:var(--dsw-alias-border-l2)}
.qg-messageCard.active{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}
.qg-messageBranch{font-size:9.5px;letter-spacing:.08em;color:var(--dsw-alias-label-secondary)}
.qg-messageCard strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:15px;font-weight:600}
.qg-messageCard .qg-hex{gap:3px}
.qg-messageCard .qg-line{width:42px;height:3px}
.qg-messageCard .qg-line i{height:3px}
.qg-overall{display:grid;grid-template-columns:92px minmax(0,1fr);gap:16px;align-items:start}
.qg-scoreBox{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px 8px;border-radius:11px;
  background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent);border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,transparent)}
.qg-scoreBox strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:36px;line-height:1;
  color:var(--dsw-alias-brand-primary);font-weight:600}
.qg-scoreBox span{font-size:9.5px;letter-spacing:.1em;color:var(--dsw-alias-label-secondary);margin-top:5px}
.qg-finalText{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:14px;line-height:2;
  letter-spacing:.01em}
.qg-finalTop{display:grid;grid-template-columns:92px minmax(0,1fr);gap:16px;align-items:center}
.qg-finalTop .qg-useGod{margin:0}
.qg-finalTrinity{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}
.qg-finalCard{padding:10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;
  background:var(--dsw-alias-bg-layer-1)}
.qg-finalCard.primary{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,transparent)}
.qg-finalLabel{display:block;font-size:9.5px;letter-spacing:.12em;color:var(--dsw-alias-label-secondary);margin-bottom:5px}
.qg-finalCard p{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;
  font-size:12.5px;line-height:1.8;color:var(--dsw-alias-label-primary)}
.qg-finalNotes{margin-top:12px}
.qg-finalNotes p{margin:6px 0 0;font-size:12px;line-height:1.8;color:var(--dsw-alias-label-secondary)}
.qg-finalNotes b{color:var(--dsw-alias-label-primary);font-weight:600;margin-right:4px}
.qg-finalConclusion{color:var(--dsw-alias-label-primary)!important;font-size:13px!important}
.qg-finalActions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.qg-finalAction{padding:9px 11px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1)}
.qg-finalAction.do{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,transparent)}
.qg-finalAction.guard{background:color-mix(in srgb,var(--dsw-alias-warning,#b8860b) 6%,transparent)}
.qg-finalAction b{font-size:10px;letter-spacing:.1em;color:var(--dsw-alias-label-secondary)}
.qg-finalAction p{margin:4px 0 0;font-size:12px;line-height:1.75;color:var(--dsw-alias-label-primary)}
.qg-analysisGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}
.qg-analysisCard{padding:10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;
  background:var(--dsw-alias-bg-layer-1)}
.qg-analysisCard>strong{display:block;font-size:10px;letter-spacing:.1em;color:var(--dsw-alias-label-secondary);margin-bottom:6px}
.qg-analysisCard ul{margin:0;padding-left:15px}
.qg-analysisCard li{font-size:11.5px;line-height:1.75;margin:4px 0;color:var(--dsw-alias-label-secondary)}
.qg-analysisCase{padding:6px 0;border-top:1px dashed var(--dsw-alias-border-l1)}
.qg-analysisCase:first-child{border-top:0;padding-top:0}
.qg-analysisCase b{font-size:11.5px;color:var(--dsw-alias-label-primary)}
.qg-analysisCase p{margin:2px 0 0;font-size:11px;line-height:1.65;color:var(--dsw-alias-label-secondary)}
.qg-analysisCase span{font-size:9px;color:var(--dsw-alias-label-secondary)}
.qg-aiText{white-space:pre-wrap;word-break:break-word;margin:8px 0 0;padding:11px;border-radius:10px;
  background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);
  font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:12.5px;line-height:1.9;
  color:var(--dsw-alias-label-primary);max-height:520px;overflow:auto}
.qg-useGod{margin:0 0 8px;font-size:12px;line-height:1.8;color:var(--dsw-alias-label-secondary)}
.qg-useGod b{color:var(--dsw-alias-label-primary);font-weight:600}
.qg-modal{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:18px;
  background:color-mix(in srgb,var(--dsw-alias-label-primary) 42%,transparent);backdrop-filter:blur(4px)}
.qg-modalCard{width:min(560px,100%);max-height:92vh;overflow:auto;padding:18px;border-radius:15px;
  background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);
  box-shadow:0 30px 80px -30px color-mix(in srgb,var(--dsw-alias-label-primary) 55%,transparent)}
.qg-modalHead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.qg-modalHead h2{margin:0;font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:20px;letter-spacing:.06em}
.qg-qrBox{display:flex;justify-content:center;padding:10px;margin:8px 0;background:#fff;border-radius:10px}
.qg-qrBox svg{width:min(280px,70vw);height:auto;display:block}
.qg-qrCode{font-size:10px;word-break:break-all;max-height:90px}
.qg-video{width:100%;max-height:260px;border-radius:10px;background:#111;margin:8px 0;object-fit:cover}
.qg-fileLabel{display:inline-flex;align-items:center;cursor:pointer}
.qg-termGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:7px}
.qg-termItem{padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);
  display:flex;align-items:center;justify-content:space-between;gap:6px}
.qg-termItem strong{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:12px;font-weight:600}
.qg-termItem span{font-size:10px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.qg-termItem.active{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}
.qg-termItem.active strong{color:var(--dsw-alias-brand-primary)}
.qg-details{margin-top:8px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 62%,transparent);overflow:hidden}
.qg-details summary{cursor:pointer;padding:8px 11px;font-size:11.5px;color:var(--dsw-alias-label-secondary);
  list-style:none;display:flex;align-items:center;gap:6px}
.qg-details summary::-webkit-details-marker{display:none}
.qg-details summary:before{content:"+";width:12px;color:var(--dsw-alias-brand-primary);font-weight:600}
.qg-details[open] summary:before{content:"−"}
.qg-details[open] summary{border-bottom:1px solid var(--dsw-alias-border-l1)}
.qg-plain,.qg-xiang{margin:0;padding:9px 12px;font-size:12px;line-height:1.85;color:var(--dsw-alias-label-secondary)}
.qg-xiang{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;color:var(--dsw-alias-label-primary)}
.qg-lineDetail{margin:4px 0}
.qg-lineDetail summary{font-family:"Noto Serif SC","Songti SC","STSong","SimSun",serif;font-size:12.5px;
  color:var(--dsw-alias-label-primary);line-height:1.7}
.qg-movingBlock + .qg-movingBlock{margin-top:8px}
.qg-page[data-font="small"]{font-size:13px}
.qg-page[data-font="small"] .qg-classic,.qg-page[data-font="small"] .qg-readingLead{font-size:14px}
.qg-page[data-font="large"]{font-size:16px}
.qg-page[data-font="large"] .qg-classic,.qg-page[data-font="large"] .qg-readingLead{font-size:18px}
.qg-page[data-font="large"] .qg-advice,.qg-page[data-font="large"] .qg-conclusion{font-size:15px}
.qg-page[data-font="xlarge"]{font-size:17px}
.qg-page[data-font="xlarge"] .qg-classic,.qg-page[data-font="xlarge"] .qg-readingLead{font-size:19px}
.qg-page[data-font="xlarge"] .qg-advice,.qg-page[data-font="xlarge"] .qg-conclusion,.qg-page[data-font="xlarge"] .qg-finalText{font-size:16px}
.qg-page[data-font="xlarge"] .qg-note,.qg-page[data-font="xlarge"] .qg-tuan{font-size:13px}
.qg-page[data-contrast="high"]{--dsw-alias-border-l1:var(--dsw-alias-border-l2)}
.qg-page[data-contrast="high"] .qg-card,.qg-page[data-contrast="high"] .qg-section,
.qg-page[data-contrast="high"] .qg-mini,.qg-page[data-contrast="high"] .qg-settingsGroup{border-width:2px}
.qg-page[data-motion="reduced"] *{animation-duration:.001ms!important;transition-duration:.001ms!important}
.qg-page[data-theme="light"]{color-scheme:light;--dsw-alias-bg-base:#f6f1e7;--dsw-alias-bg-layer-1:#fffdf8;
  --dsw-alias-bg-layer-2:#ede6d8;--dsw-alias-border-l1:#ded4c2;--dsw-alias-border-l2:#c7b9a2;
  --dsw-alias-brand-primary:#a64b2a;--dsw-alias-label-primary:#241d15;--dsw-alias-label-secondary:#6d6253;
  --dsw-alias-state-error-primary:#a33a30;--dsw-alias-state-warn-primary:#946314;--dsw-alias-state-success-primary:#3f6f4b}
.qg-page[data-theme="dark"]{color-scheme:dark;--dsw-alias-bg-base:#14110d;--dsw-alias-bg-layer-1:#1d1914;
  --dsw-alias-bg-layer-2:#27211a;--dsw-alias-border-l1:#3a3228;--dsw-alias-border-l2:#514536;
  --dsw-alias-brand-primary:#d08a63;--dsw-alias-label-primary:#efe7da;--dsw-alias-label-secondary:#a99d8b;
  --dsw-alias-state-error-primary:#e08b7f;--dsw-alias-state-warn-primary:#d8ad5c;--dsw-alias-state-success-primary:#8fbf9c}
.qg-page[data-theme="light"],.qg-page[data-theme="dark"]{background:
  radial-gradient(1100px 520px at 12% -12%,color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent),transparent 62%),
  var(--dsw-alias-bg-base)}
.qg-srOnly{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.qg-page :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
@media (max-width:980px){
  .qg-wrap{padding:22px 20px 56px}
  .qg-grid{grid-template-columns:1fr}
  .qg-form{position:static}
  .qg-historyList{max-height:none}
}
@media (max-width:640px){
  .qg-wrap{padding:max(18px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-left)) max(48px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-right))}
  .qg-input,.qg-area{font-size:16px}
  .qg-tab{padding:11px 8px}
  .qg-primary{padding:14px 16px}
  .qg-ghost{padding:8px 10px}
  .qg-title{font-size:24px}
  .qg-hero{grid-template-columns:1fr;gap:18px;padding:20px;text-align:center}
  .qg-figure{align-items:center}
  .qg-heroText{text-align:center}
  .qg-hexName{justify-content:center;font-size:30px}
  .qg-judge{margin-left:auto;margin-right:auto}
  .qg-badges,.qg-actions{justify-content:center}
  .qg-miniRow{grid-template-columns:1fr}
  .qg-bodyGrid{grid-template-columns:1fr}
  .qg-stageList,.qg-readingGrid,.qg-doAvoid,.qg-imageGrid,.qg-glossary{grid-template-columns:1fr}
  .qg-hexGrid{grid-template-columns:1fr 1fr}
  .qg-baguaRow{grid-template-columns:1fr}
  .qg-caseList{grid-template-columns:1fr}
  .qg-astroGrid{grid-template-columns:1fr 1fr}
  .qg-overall{grid-template-columns:1fr}
  .qg-finalTop{grid-template-columns:1fr}
  .qg-finalTrinity,.qg-finalActions{grid-template-columns:1fr}
  .qg-analysisGrid{grid-template-columns:1fr}
  .qg-scoreBox{flex-direction:row;gap:8px;justify-content:flex-start}
  .qg-pageHead h2{font-size:21px}
  .qg-pageActions{width:100%}
  .qg-recordTools{margin-left:0}
  .qg-settingRow{align-items:flex-start;flex-direction:column;gap:7px}
  .qg-section{padding:18px 16px}
  .qg-numInput{font-size:24px}
}
@media (prefers-reduced-motion:reduce){
  .qg-panel,.qg-line i{animation:none!important}
}
@media print{
  @page{size:A4;margin:11mm}
  .qg-nav,.qg-form,.qg-headRight,.qg-actions,.qg-history,.qg-miniRow,.qg-relatedRow,
  .qg-disclaimer,.qg-tabs,.qg-pageActions,.qg-empty{display:none!important}
  .qg-page{height:auto!important;overflow:visible!important;background:#fff!important;color:#111!important}
  .qg-wrap{max-width:none!important;padding:0!important}
  .qg-grid{display:block!important}
  .qg-hero{border:1px solid #bbb!important;background:#fff!important;padding:12px!important;gap:12px!important;
    grid-template-columns:120px minmax(0,1fr)!important;break-inside:avoid}
  .qg-section{padding:10px 12px!important;margin-top:8px!important;border:1px solid #ccc!important;
    background:#fff!important;break-inside:avoid}
  .qg-page[data-print="card"] .qg-section[data-section="2"],
  .qg-page[data-print="card"] .qg-section[data-section="7"],
  .qg-page[data-print="card"] .qg-section[data-section="8"],
  .qg-page[data-print="card"] .qg-section[data-section="9"],
  .qg-page[data-print="card"] .qg-section[data-section="10"],
  .qg-page[data-print="detail"] .qg-section[data-section="2"],
  .qg-page[data-print="detail"] .qg-section[data-section="8"],
  .qg-page[data-print="detail"] .qg-section[data-section="10"],
  .qg-page[data-print="study"] .qg-section[data-section="2"]{display:none!important}
  .qg-even,.qg-mini,.qg-do,.qg-guard,.qg-conclusion,.qg-readingNote{background:#fff!important}
  .qg-judge,.qg-classic,.qg-finalText{font-size:12px!important;line-height:1.7!important}
  .qg-tuan,.qg-note,.qg-readingLead,.qg-advice{font-size:11px!important;line-height:1.6!important}
  .qg-sixWrap,.qg-palaceWrap{display:none!important}
  .qg-hexName{font-size:26px!important}
  a[href]:after{content:""}
}
`
