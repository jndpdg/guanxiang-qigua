
    // ── helpers ─────────────────────────────────────────────────────────────
    const isHan = ch => /[\u3400-\u9FFF\uF900-\uFAFF]/.test(ch)

    function tr(t, key, vars) {
      let text = t(key)
      if (vars) {
        for (const name of Object.keys(vars)) {
          text = text.split('{' + name + '}').join(String(vars[name]))
        }
      }
      return text
    }

    function trigramOf(bits) {
      return TRIGRAM_BY_BITS.get(bits.join(''))
    }

    function remainder(value, base) {
      const r = value % base
      return r === 0 ? base : r
    }

    /** 初九 / 上六 style label for the moving line. */
    function lineLabel(lines, moving) {
      const yang = lines[moving - 1] === 1
      if (moving === 1) return yang ? '初九' : '初六'
      if (moving === 6) return yang ? '上九' : '上六'
      return (yang ? '九' : '六') + CN_POS[moving]
    }

    const REL_KEY = {
      useSheng: 'rel.useSheng',
      tiSheng: 'rel.tiSheng',
      bihe: 'rel.bihe',
      tiKe: 'rel.tiKe',
      useKe: 'rel.useKe',
      none: 'rel.none',
    }
    const REL_SCORE = { useSheng: 2, bihe: 2, tiKe: 1, tiSheng: 0, useKe: -1, none: 0 }

    function relationOf(body, use) {
      if (!body || !use) return 'none'
      if (body.element === use.element) return 'bihe'
      if (GENERATES[use.element] === body.element) return 'useSheng'
      if (GENERATES[body.element] === use.element) return 'tiSheng'
      if (OVERCOMES[body.element] === use.element) return 'tiKe'
      if (OVERCOMES[use.element] === body.element) return 'useKe'
      return 'none'
    }

    function monthBranch(date) {
      const month = date.getMonth() + 1
      const day = date.getDate()
      const md = month * 100 + day
      if (md >= 204 && md < 306) return '寅'
      if (md >= 306 && md < 405) return '卯'
      if (md >= 405 && md < 506) return '辰'
      if (md >= 506 && md < 606) return '巳'
      if (md >= 606 && md < 707) return '午'
      if (md >= 707 && md < 808) return '未'
      if (md >= 808 && md < 908) return '申'
      if (md >= 908 && md < 1008) return '酉'
      if (md >= 1008 && md < 1107) return '戌'
      if (md >= 1107 && md < 1207) return '亥'
      if (md >= 1207 || md < 106) return '子'
      return '丑'
    }

    function termDate(year, index) {
      const row = SOLAR_TERMS[String(year)]
      if (!row || row[index] === undefined) return null
      return new Date(row[index] * 1000)
    }

    function latestTerm(date) {
      const candidates = []
      for (const year of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
        for (let index = 0; index < 24; index += 1) {
          const time = termDate(year, index)
          if (time) candidates.push({ time, index, year })
        }
      }
      candidates.sort((a, b) => a.time - b.time)
      let current = null
      let next = null
      for (const item of candidates) {
        if (item.time.getTime() <= date.getTime()) current = item
        else if (item.time.getTime() > date.getTime()) { next = item; break }
      }
      return { current, next }
    }

    function latestJie(date) {
      const candidates = []
      for (const year of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
        for (let order = 0; order < JIE_INDICES.length; order += 1) {
          const index = JIE_INDICES[order]
          const time = termDate(year, index)
          if (time) candidates.push({ time, index, order, year })
        }
      }
      candidates.sort((a, b) => a.time - b.time)
      let current = null
      for (const item of candidates) {
        if (item.time.getTime() <= date.getTime()) current = item
        else break
      }
      return current
    }

    function monthBranchPrecise(date) {
      const jie = latestJie(date)
      return jie ? JIE_BRANCHES[jie.order] : monthBranch(date)
    }

    function yearPillar(date) {
      const year = date.getFullYear()
      const lichun = termDate(year, 2)
      const solarYear = lichun && date.getTime() < lichun.getTime() ? year - 1 : year
      const index = ((solarYear - 4) % 60 + 60) % 60
      return JIAZI[index]
    }

    function monthPillar(date) {
      const yearGZ = yearPillar(date)
      const yearStem = '甲乙丙丁戊己庚辛壬癸'.indexOf(yearGZ[0])
      const branch = monthBranchPrecise(date)
      const offset = MONTH_BRANCHES.indexOf(branch)
      const start = (yearStem % 5) * 2 + 2
      const stem = '甲乙丙丁戊己庚辛壬癸'[(start + Math.max(offset, 0)) % 10]
      return stem + branch
    }

    function dayPillar(date) {
      return dayGanZhi(date)
    }

    function hourPillar(date) {
      const hour = date.getHours()
      const branchIndex = Math.floor(((hour + 1) % 24) / 2)
      const branch = '子丑寅卯辰巳午未申酉戌亥'[branchIndex]
      const dayGZ = dayGanZhi(date)
      const dayStem = '甲乙丙丁戊己庚辛壬癸'.indexOf(dayGZ[0])
      const stem = '甲乙丙丁戊己庚辛壬癸'[((dayStem % 5) * 2 + branchIndex) % 10]
      return stem + branch
    }

    function ordinalDay(date) {
      return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
    }

    function parseOrdinal(value) {
      const [year, month, day] = value.split('-').map(Number)
      return Math.floor(Date.UTC(year, month - 1, day) / 86400000)
    }

    function solarToLunar(date) {
      const day = ordinalDay(date)
      for (const lunarYear of [date.getFullYear(), date.getFullYear() - 1]) {
        const entry = LUNAR[String(lunarYear)]
        if (!entry) continue
        const starts = entry.starts.map(parseOrdinal)
        const next = LUNAR[String(lunarYear + 1)]
        const end = next ? parseOrdinal(next.start) : starts[starts.length - 1] + 30
        if (day < starts[0] || day >= end) continue
        let index = 0
        for (let at = 0; at < starts.length; at += 1) {
          if (day >= starts[at]) index = at
          else break
        }
        const month = entry.months[index]
        const leap = entry.leaps[index]
        const monthNames = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']
        const dayNames = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
          '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
          '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十']
        return {
          year: lunarYear,
          month,
          day: day - starts[index] + 1,
          leap,
          monthName: (leap ? '闰' : '') + monthNames[month - 1] + '月',
          dayName: dayNames[day - starts[index]] || String(day - starts[index] + 1),
        }
      }
      return null
    }

    function trueSolarDate(date, longitude, utcOffset = null) {      const month = date.getMonth() + 1
      const day = date.getDate()
      const start = new Date(date.getFullYear(), 0, 1)
      const dayOfYear = Math.floor((date - start) / 86400000) + 1
      const b = 2 * Math.PI * (dayOfYear - 81) / 364
      const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
      const standardMeridian = 15 * (Number.isFinite(utcOffset) ? utcOffset : (-date.getTimezoneOffset() / 60))
      const delta = (longitude - standardMeridian) * 4 + eot
      return new Date(date.getTime() + delta * 60000)
    }

    function timingCandidates(start, branch, element, limit = 6) {
      const dates = []
      const base = new Date(start.getFullYear(), start.getMonth(), start.getDate())
      for (let offset = 1; offset <= 90 && dates.length < limit; offset += 1) {
        const date = new Date(base.getTime() + offset * 86400000)
        const gz = dayGanZhi(date)
        const dayBranch = gz[1]
        const dayElement = BRANCH_ELEMENT[dayBranch]
        if (branch && dayBranch === branch) {
          dates.push({ date, gz, reason: 'branch' })
        } else if (element && dayElement === element) {
          dates.push({ date, gz, reason: 'element' })
        }
      }
      return dates
    }

    const TIMING_EVENTS = {
      官鬼: '工作、职位、官非、压力、疾病、男性相关',
      妻财: '钱财、收入、感情、物品、女性相关',
      父母: '文书、合同、房屋、长辈、学业、消息',
      子孙: '子女、医药、福报、解忧、宠物',
      兄弟: '同辈、竞争、合作、破财',
    }
    const TIMING_POSITIONS = ['开端、基层、脚下', '内部、家宅、合作', '进退、门路、中层', '外部、上级、门面', '主事、领导、核心', '收尾、远端、结果']

    function timingForecast(start, options) {
      const { six, useGod, useGodPick, days = 120, limit = 10 } = options || {}
      if (!six) return []
      const base = new Date(start.getFullYear(), start.getMonth(), start.getDate())
      const shi = six.rows.find(row => row.shi)
      const movingRows = six.rows.filter(row => row.moving)
      const voidRows = six.rows.filter(row => row.void)
      const found = []
      const seenBranches = new Set()
      for (let offset = 1; offset <= days; offset += 1) {
        const date = new Date(base.getTime() + offset * 86400000)
        const gz = dayGanZhi(date)
        const branch = gz[1]
        const element = BRANCH_ELEMENT[branch]
        if (seenBranches.has(branch)) continue
        let score = 0
        const reasons = []
        const relatives = []
        const add = (points, reason, relative) => {
          score += points
          reasons.push(reason)
          if (relative) relatives.push(relative)
        }
        movingRows.forEach(row => {
          const rowBranch = row.ganZhi.slice(-1)
          if (rowBranch === branch) add(42, '值动爻（' + row.relative + '·第' + row.position + '爻）', row.relative)
          else if (BRANCH_COMBINE[rowBranch] === branch) add(14, '日合动爻', row.relative)
          else if (BRANCH_CLASH[rowBranch] === branch) add(12, '日冲动爻', row.relative)
        })
        if (useGodPick) {
          const useBranch = useGodPick.ganZhi.slice(-1)
          if (useBranch === branch) add(34, '值用神（第' + useGodPick.position + '爻）', useGodPick.relative)
          else if (BRANCH_COMBINE[useBranch] === branch) add(24, '日合用神', useGodPick.relative)
          else if (BRANCH_CLASH[useBranch] === branch) add(15, '日冲用神', useGodPick.relative)
          if (element === useGodPick.element) add(16, '日临用神五行', useGodPick.relative)
          else if (GENERATES[element] === useGodPick.element) add(14, '日生用神', useGodPick.relative)
          else if (OVERCOMES[element] === useGodPick.element) add(7, '日克用神', useGodPick.relative)
        }
        if (shi) {
          const shiBranch = shi.ganZhi.slice(-1)
          if (shiBranch === branch) add(26, '值世爻', shi.relative)
          else if (BRANCH_COMBINE[shiBranch] === branch) add(20, '日合世爻', shi.relative)
          else if (BRANCH_CLASH[shiBranch] === branch) add(12, '日冲世爻', shi.relative)
        }
        voidRows.forEach(row => {
          if (row.ganZhi.slice(-1) === branch) add(22, '填实旬空', row.relative)
          else if (BRANCH_CLASH[row.ganZhi.slice(-1)] === branch) add(16, '冲空', row.relative)
        })
        if (score <= 0) continue
        seenBranches.add(branch)
        const uniqueRelatives = [...new Set(relatives)]
        const eventNotes = []
        reasons.forEach(reason => {
          if (reason.includes('值动爻')) eventNotes.push('动爻所主之事启动')
          else if (reason.includes('日合动爻')) eventNotes.push('有人事来合，关系推进')
          else if (reason.includes('日冲动爻')) eventNotes.push('动象被触发，事情有变')
          else if (reason.includes('值用神')) eventNotes.push('用神到位，关键人事出现')
          else if (reason.includes('日合用神')) eventNotes.push('与用神相合，容易谈成')
          else if (reason.includes('日冲用神')) eventNotes.push('用神受冲，先动后定')
          else if (reason.includes('日生用神')) eventNotes.push('外力生扶，有助力')
          else if (reason.includes('日克用神')) eventNotes.push('外力施压，需谨慎')
          else if (reason.includes('值世爻')) eventNotes.push('应在自身，自己先动')
          else if (reason.includes('日合世爻')) eventNotes.push('自身得合，有人相助')
          else if (reason.includes('日冲世爻')) eventNotes.push('自身受冲，容易奔波')
          else if (reason.includes('填实旬空')) eventNotes.push('空亡填实，悬事有结果')
          else if (reason.includes('冲空')) eventNotes.push('冲开空亡，旧事再起')
        })
        const events = [...new Set(eventNotes)].slice(0, 3)
        const relativeEvents = uniqueRelatives.map(relative => TIMING_EVENTS[relative] || relative).slice(0, 2)
        const mergedEvents = events.length ? events.concat(relativeEvents) : relativeEvents
        const positionLine = useGodPick ? TIMING_POSITIONS[useGodPick.position - 1] : ''
        found.push({
          date, gz, branch, score, reasons: [...new Set(reasons)], events: mergedEvents.slice(0, 3), positionLine,
          kind: reasons.some(reason => reason.includes('值') || reason.includes('合') || reason.includes('冲') || reason.includes('空')) ? 'branch' : 'element',
        })
      }
      if (!found.length) return []
      const maxScore = Math.max(...found.map(item => item.score))
      const mainCut = Math.max(40, maxScore - 6)
      const secondaryCut = Math.max(24, maxScore - 20)
      return found
        .map(item => {
          const tier = item.score >= mainCut ? 'main' : item.score >= secondaryCut ? 'secondary' : 'reference'
          return {
            ...item,
            tier,
            advice: tier === 'main'
              ? '宜主动推进、约见、递材料、定节点。'
              : tier === 'secondary'
                ? '宜沟通、试探、做准备，不必强求当天定局。'
                : '留意即可，适合观察和微调。',
          }
        })
        .sort((a, b) => (b.score - a.score) || (a.date - b.date))
        .slice(0, limit)
    }

    function sunTimes(date, latitude, longitude, utcOffset = null) {
      const start = new Date(date.getFullYear(), 0, 1)
      const dayOfYear = Math.floor((date - start) / 86400000) + 1
      const declination = 23.44 * Math.sin(2 * Math.PI * (284 + dayOfYear) / 365) * Math.PI / 180
      const latRad = latitude * Math.PI / 180
      const cosHour = -Math.tan(latRad) * Math.tan(declination)
      const b = 2 * Math.PI * (dayOfYear - 81) / 364
      const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
      const standardMeridian = 15 * (Number.isFinite(utcOffset) ? utcOffset : (-date.getTimezoneOffset() / 60))
      const solarNoon = 12 - (longitude - standardMeridian) / 15 - eot / 60
      const format = value => {
        if (!Number.isFinite(value)) return '—'
        let hours = ((value % 24) + 24) % 24
        const total = Math.round(hours * 60)
        const hh = Math.floor(total / 60) % 24
        const mm = total % 60
        return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0')
      }
      if (cosHour >= 1) return { sunrise: '—', sunset: '—', dayLength: 0, polar: 'night' }
      if (cosHour <= -1) return { sunrise: '—', sunset: '—', dayLength: 24, polar: 'day' }
      const hourAngle = Math.acos(cosHour) * 180 / Math.PI
      const sunriseValue = solarNoon - hourAngle / 15
      const sunsetValue = solarNoon + hourAngle / 15
      return {
        sunrise: format(sunriseValue),
        sunset: format(sunsetValue),
        dayLength: Math.round((hourAngle * 2 / 15) * 10) / 10,
        polar: '',
      }
    }

    function astronomyFor(date, longitude, useTrueSolar, latitude = 31.2, utcOffset = null) {
      const solarDate = useTrueSolar ? trueSolarDate(date, longitude, utcOffset) : date
      const terms = latestTerm(date)
      return {
        solarDate,
        currentTerm: terms.current,
        nextTerm: terms.next,
        monthBranch: monthBranchPrecise(date),
        lunar: solarToLunar(date),
        sun: sunTimes(date, latitude, longitude, utcOffset),
        pillars: {
          year: yearPillar(date),
          month: monthPillar(date),
          day: dayPillar(date),
          hour: hourPillar(solarDate),
        },
      }
    }

    function seasonInfo(element, date) {
      const branch = monthBranchPrecise(date)
      const seasonElement = BRANCH_ELEMENT[branch]
      const season = ['寅', '卯', '辰'].includes(branch) ? '春'
        : ['巳', '午', '未'].includes(branch) ? '夏'
          : ['申', '酉', '戌'].includes(branch) ? '秋' : '冬'
      let strength
      if (element === seasonElement) strength = '旺'
      else if (GENERATES[seasonElement] === element) strength = '相'
      else if (GENERATES[element] === seasonElement) strength = '休'
      else if (OVERCOMES[element] === seasonElement) strength = '囚'
      else strength = '死'
      return { season, seasonElement, strength, branch }
    }

    function positionAnalysis(lines) {
      const proper = []
      const centers = []
      const responses = []
      for (let index = 0; index < 6; index += 1) {
        const position = index + 1
        const bit = lines[index]
        if ((position % 2 === 1 && bit === 1) || (position % 2 === 0 && bit === 0)) proper.push(position)
        if (position === 2 || position === 5) centers.push(position)
      }
      for (const [a, b] of [[1, 4], [2, 5], [3, 6]]) {
        if (lines[a - 1] !== lines[b - 1]) responses.push(a + '-' + b)
      }
      return { proper, centers, responses }
    }

    function cleanJudgement(hexagram, english = false) {
      const translated = ENGLISH[String(hexagram.n)]
      if (english && translated && translated.judgment) return translated.judgment
      return hexagram.judgement.replace('乾，本卦。', '乾：').replace('坤，本卦。', '坤：')
    }

    function lineText(hexagram, position, english = false) {
      const translated = ENGLISH[String(hexagram.n)]
      if (english && translated && translated.lines[position - 1]) return translated.lines[position - 1]
      return hexagram.lines[position - 1]
    }

    function cleanTuan(text) {
      return String(text || '').replace(/^彖[︰:：]\s*/, '')
    }

    function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
      const chars = Array.from(String(text || ''))
      let line = ''
      let lines = 0
      for (const char of chars) {
        if (char === '\n') {
          ctx.fillText(line, x, y)
          line = ''
          y += lineHeight
          lines += 1
          if (lines >= maxLines) return y
          continue
        }
        const test = line + char
        if (ctx.measureText(test).width > maxWidth && line) {
          ctx.fillText(line, x, y)
          line = char
          y += lineHeight
          lines += 1
          if (lines >= maxLines) return y
        } else {
          line = test
        }
      }
      if (line) {
        ctx.fillText(line, x, y)
        y += lineHeight
      }
      return y
    }

    function drawHexagram(ctx, lines, moving, x, y, width, gap, color, movingColor) {
      const movingSet = new Set(moving)
      const sequence = lines.map((bit, index) => ({ bit, index })).reverse()
      sequence.forEach(({ bit, index }, row) => {
        const top = y + row * gap
        ctx.fillStyle = movingSet.has(index + 1) ? movingColor : color
        if (bit) {
          ctx.fillRect(x, top, width, 9)
        } else {
          const segment = width * 0.41
          ctx.fillRect(x, top, segment, 9)
          ctx.fillRect(x + width - segment, top, segment, 9)
        }
      })
    }

    const TONE_SCORE = { good: 2, even: 1, hard: 0 }

    /** Read the moving line's own wording: 吉 / 凶 / 悔 / 吝 and friends. */
    function lineToneOf(text) {
      const source = String(text || '')
      const withoutRegretGone = source.replace(/悔亡/g, '')
      const positive = ['元吉', '大吉', '终吉', '吉', '无咎', '利', '亨'].filter(word => source.includes(word)).length
      const negative = ['凶', '厉', '吝', '悔'].filter(word => withoutRegretGone.includes(word)).length
      if (positive > negative) return 'good'
      if (negative > positive) return 'hard'
      return 'even'
    }

    function buildInterpretation(core, view, t, english = false) {
      const source = english ? READINGS_EN : READINGS
      const primaryReading = source[view.primary.name] || READINGS[view.primary.name] || { key: '', summary: '', advice: '' }
      const nuclearReading = source[view.nuclear.name] || READINGS[view.nuclear.name] || { key: '', summary: '', advice: '' }
      const changedReading = source[view.changed.name] || READINGS[view.changed.name] || { key: '', summary: '', advice: '' }
      const changing = view.changing
      const lineTones = changing.map(position => lineToneOf(view.primary.lines[position - 1]))
      const lineTone = !changing.length
        ? lineToneOf(view.primary.judgement)
        : (lineTones.every(tone => tone === 'good') ? 'good'
          : lineTones.every(tone => tone === 'hard') ? 'hard' : 'even')
      const score = TONE_SCORE[view.tone] + TONE_SCORE[lineTone]
      const combined = !changing.length ? (TONE_SCORE[lineTone] >= 2 ? 'even' : 'hard')
        : (score >= 3 ? 'good' : score >= 2 ? 'even' : 'hard')
      const ruleKey = changing.length === 0 ? 'result.ruleNoMoving'
        : changing.length === 1 ? 'result.ruleOne'
          : changing.length === 2 ? 'result.ruleTwo'
            : changing.length === 3 ? 'result.ruleThree' : 'result.ruleMany'
      const labels = changing.map(position => lineLabel(view.primary.lines, position))
      const lineNote = changing.length === 0
        ? t('result.noMoving') + ' · ' + t('result.ruleNoMoving')
        : changing.length === 1
          ? labels[0] + '：' + t('result.position.' + changing[0])
          : t('result.movingLines', { lines: labels.join('、') }) + ' · ' + t(ruleKey)
      const category = CATEGORIES.find(item => item.id === core.category) || CATEGORIES[0]
      const date = new Date(core.createdAt || Date.now())
      const bodySeason = seasonInfo(view.body.element, date)
      const useSeason = seasonInfo(view.use.element, date)
      const overallScore = Math.max(5, Math.min(95, Math.round(
        50 + (REL_SCORE[view.relation] + REL_SCORE[view.changedRelation]) * 7 + (TONE_SCORE[lineTone] - 1) * 10,
      )))
      const finalReading = [
        t('result.primary') + ' ' + view.primary.name + '（' + primaryReading.key + '）：' + primaryReading.summary,
        t('result.nuclear') + ' ' + view.nuclear.name + '（' + nuclearReading.key + '）：' + nuclearReading.summary,
        t('result.changed') + ' ' + view.changed.name + '（' + changedReading.key + '）：' + changedReading.summary,
        t('result.bodyUse') + '：' + t(REL_KEY[view.relation]).replace(/[。.]$/, '') + '；' +
          t(REL_KEY[view.changedRelation]).replace(/[。.]$/, '') + '。',
        t('result.moving') + '：' + lineNote,
        t('result.conclusion') + '：' + t('result.conclusion' + combined[0].toUpperCase() + combined.slice(1)),
        t('result.do') + '：' + primaryReading.advice + ' ' + t('result.guard') + '：' + changedReading.advice,
      ].join(' ')
      return {
        primary: primaryReading,
        nuclear: nuclearReading,
        changed: changedReading,
        lineTone,
        combined,
        stages: [
          { label: t('result.stageNow'), key: primaryReading.key, summary: primaryReading.summary },
          { label: t('result.stageProcess'), key: nuclearReading.key, summary: nuclearReading.summary },
          { label: t('result.stageOutcome'), key: changedReading.key, summary: changedReading.summary },
        ],
        lineNote,
        ruleText: t(ruleKey),
        bodyUseNote: changing.length === 0
          ? t('result.bodyUseStatic')
          : tr(t, 'result.bodyUseNote', {
            rel: t(REL_KEY[view.relation]).replace(/[。.]$/, ''),
            changed: t(REL_KEY[view.changedRelation]).replace(/[。.]$/, ''),
          }),
        timing: changing.length === 0
          ? tr(t, 'result.timingStatic', { num: view.primary.n })
          : tr(t, 'result.timingText', {
            n: changing[0], use: view.use.name, num: view.use.n, element: view.use.element,
          }),
        seasonNote: tr(t, 'result.seasonQi', {
          season: bodySeason.season, seasonElement: bodySeason.seasonElement, branch: bodySeason.branch,
          body: view.body.name, bodyElement: view.body.element, bodyStrength: bodySeason.strength,
          use: view.use.name, useElement: view.use.element, useStrength: useSeason.strength,
        }),
        categoryLabel: t(category.key),
        categoryAdvice: t(category.advice),
        conclusion: t('result.conclusion' + combined[0].toUpperCase() + combined.slice(1)),
        overallScore,
        finalReading,
        finalParts: {
          primary: view.primary.name + '（' + primaryReading.key + '）：' + primaryReading.summary,
          nuclear: view.nuclear.name + '（' + nuclearReading.key + '）：' + nuclearReading.summary,
          changed: view.changed.name + '（' + changedReading.key + '）：' + changedReading.summary,
          bodyUse: t(REL_KEY[view.relation]).replace(/[。.]$/, '') + '；' +
            t(REL_KEY[view.changedRelation]).replace(/[。.]$/, '') + '。',
          moving: lineNote,
          conclusion: t('result.conclusion' + combined[0].toUpperCase() + combined.slice(1)),
          do: primaryReading.advice,
          guard: changedReading.advice,
        },
        advice: primaryReading.advice,
        guard: changedReading.advice,
      }
    }

    function smallAiVerdict(data) {
      const { view, interpretation, useGodPick, timingList, corrections, category, t } = data
      if (!view || !interpretation) return null
      let confidence = 50 + (interpretation.overallScore - 50) * 0.55
      if (useGodPick) confidence += (useGodPick.pickScore - 50) * 0.45
      else confidence -= 8
      if (timingList && timingList[0]) confidence += timingList[0].tier === 'main' ? 8 : timingList[0].tier === 'secondary' ? 3 : -3
      if (corrections && corrections.length) confidence -= Math.min(30, 6 + corrections.length * 6)
      confidence = Math.max(18, Math.min(92, Math.round(confidence)))
      const level = confidence >= 70 ? '高' : confidence >= 45 ? '中' : '低'
      const direction = category ? t(category.key) : '通用'
      const reasons = []
      reasons.push('本卦 ' + view.primary.name + '，变卦 ' + view.changed.name + '；' + interpretation.primary.key + '。')
      reasons.push('用神：' + (useGodPick
        ? '取第' + useGodPick.position + '爻' + useGodPick.relative + '，综合 ' + useGodPick.pickScore + (useGodPick.void ? '，逢空待填实' : '，不空可直接观察')
        : '不上卦，以世爻与卦辞为主。'))
      if (view.changing.length) reasons.push('动爻：' + view.changing.join('、') + '，先动之事先应；静爻之事后应。')
      if (timingList && timingList[0]) {
        reasons.push('应期：' + formatDate(timingList[0].date) + ' ' + timingList[0].gz + '（' + t('result.timing' + timingList[0].tier[0].toUpperCase() + timingList[0].tier.slice(1)) + '）。')
      } else {
        reasons.push('应期：未来 120 天无强信号，宜守时。')
      }
      if (corrections && corrections.length) {
        reasons.push('历史纠错：' + corrections.slice(0, 2).map(item => item.text).join('；'))
      }
      return {
        level, confidence, direction, headline: direction + '：' + interpretation.primary.key,
        reasons,
        actions: interpretation.finalParts.do,
        cautions: interpretation.finalParts.guard,
        categoryAdvice: category ? t(category.advice) : '',
        expected: timingList && timingList[0] ? timingList[0].date.toISOString().slice(0, 10) : '',
      }
    }

    function answerFollowUp(question, data) {
      const q = String(question || '').trim()
      if (!q) return null
      const { view, interpretation, useGodPick, timingList, corrections, category, t } = data
      if (!view || !interpretation) return null
      const has = pattern => pattern.test(q)
      const score = interpretation.overallScore
      const stance = score >= 65 ? '偏可推进' : score >= 45 ? '可做，但要带条件' : '偏弱，不宜急进'
      const points = []
      let headline = '按本卦看：' + interpretation.primary.key
      let advice = interpretation.finalParts.do
      let disclaimer = ''
      if (has(/什么时候|何时|多久|日期|应期/)) {
        headline = timingList && timingList[0]
          ? '应期先看 ' + formatDate(timingList[0].date) + ' ' + timingList[0].gz + '（' + t('result.timing' + timingList[0].tier[0].toUpperCase() + timingList[0].tier.slice(1)) + '）。'
          : '未来 120 天没有特别强的应期，先守时，不要硬定日子。'
        if (timingList && timingList[1]) points.push('次看 ' + formatDate(timingList[1].date) + ' ' + timingList[1].gz + '，若主应无动静可顺延到这里。')
        points.push('应期只是“可能启动”的窗口，到了日子还要看事象是否真的动。')
        advice = '把重要沟通、递材料、约见放在主应日前后 1–2 天；不要在同一天反复起卦。'
      } else if (has(/该不该|要不要|能不能|是否|可不可以|值不值/)) {
        headline = '这件事：' + stance + '。'
        points.push('综合分 ' + score + '；' + interpretation.conclusion)
        if (useGodPick) points.push('用神第' + useGodPick.position + '爻，综合 ' + useGodPick.pickScore + (useGodPick.void ? '，逢空，先别把话说死。' : '，不空，可主动试探。'))
        advice = score >= 65 ? '可以推进，但先做小步验证，不要一次押满。' : score >= 45 ? '可做，但先补条件：人手、钱、时间或对方确认。' : '先不做大动作，改用试探、准备、等下一个应期。'
      } else if (has(/对方|他|她|感情|爱|复合|态度|喜欢/)) {
        headline = '这段关系：先看对方是否有实际动作，不只看话。'
        if (useGodPick) points.push('用神第' + useGodPick.position + '爻' + (useGodPick.void ? '逢空，对方态度暂时不明或回避。' : '不空，可观察其近期主动程度。'))
        points.push('本卦 ' + view.primary.name + '，变卦 ' + view.changed.name + '；' + interpretation.bodyUseNote)
        advice = '先设一个低压力的小邀约或具体问题，看对方是否回应；不要用逼问换安全感。'
      } else if (has(/工作|事业|升职|跳槽|面试|offer|合作|项目/)) {
        headline = '事业面：' + stance + '。'
        points.push('用神多取官鬼；' + (useGodPick ? '第' + useGodPick.position + '爻，评分 ' + useGodPick.score + '。' : '本卦用神不显，先看世应与卦辞。'))
        points.push('本卦 ' + view.primary.name + '（' + interpretation.primary.key + '）；' + interpretation.finalParts.bodyUse)
        advice = '先确认职责、汇报线、资源是否到位；条件不清就不要只看 title。'
      } else if (has(/钱|财|投资|回款|借|买|卖|收益/)) {
        headline = '钱财面：' + stance + '。'
        points.push('用神取妻财；' + (useGodPick ? '第' + useGodPick.position + '爻，评分 ' + useGodPick.score + '。' : '财爻不显，先守不投。'))
        points.push('看“能不能收回”比看“能赚多少”更重要。')
        advice = '先算最坏情况能否承受；不要用短期资金做长期押注。'
      } else if (has(/病|健康|手术|医|治疗|身体|药/)) {
        headline = '健康问题先交给医生，卦只作辅助整理。'
        points.push('本卦 ' + view.primary.name + '，变卦 ' + view.changed.name + '；' + interpretation.primary.summary)
        points.push('若用神逢空/受冲，提示“先观察、别拖”，不等于诊断。')
        advice = '尽快面诊、做检查、按医嘱；不要用卦替代诊断或停药。'
        disclaimer = '医疗问题请以合格医生意见为准。'
      } else if (has(/风险|危险|注意|防|坑|问题/)) {
        headline = '最大的风险：' + interpretation.finalParts.guard
        points.push('用神' + (useGodPick ? '第' + useGodPick.position + '爻' : '不显') + '；空破、冲克之处就是容易出问题的地方。')
        points.push('应期主应日前后，先做预案，不要临时救火。')
        advice = interpretation.finalParts.guard
      } else if (has(/怎么办|怎么做|如何|建议|推进|行动|下一步/)) {
        headline = '下一步：先做一件能验证的小事。'
        points.push('本卦 ' + view.primary.name + '，' + interpretation.primary.key + '；' + interpretation.finalParts.bodyUse)
        points.push('宜：' + interpretation.finalParts.do)
        advice = '把目标缩成 7 天内可完成的一步；做完再起卦，不要空想。'
      } else if (has(/纠错|没应|未应|复盘|验证/)) {
        headline = '没应时先别急着否定整卦，按这四层查。'
        points.push('第一层：用神有没有取错——问题变了，用神也要变。')
        points.push('第二层：应期有没有偏——主应无动静，看次应，不要只盯一天。')
        points.push('第三层：事象有没有启动——对方/外部条件是否真的动了。')
        points.push('第四层：是否该复盘记录——把偏差写进纠错本，下一次同类卦会参考。')
        advice = '在记录页写清“哪一层错了”，再标记未应；下次起卦前先看这条纠错。'
      } else {
        points.push('综合分 ' + score + '；' + interpretation.conclusion)
        if (useGodPick) points.push('用神第' + useGodPick.position + '爻，评分 ' + useGodPick.score + '。')
        points.push('本卦 ' + view.primary.name + '，变卦 ' + view.changed.name + '。')
      }
      if (corrections && corrections.length) {
        points.push('同类历史纠错：' + corrections.slice(0, 2).map(item => item.text).join('；') + '。')
      }
      if (!disclaimer) disclaimer = '卦只用于整理思路与验证假设，不替代专业意见。'
      return { headline, points, advice, disclaimer, direction: category ? t(category.key) : '通用' }
    }

    function numberCore(raw, question, category, t) {
      const values = raw.map(value => String(value).trim())
      if (values.some(value => !/^\d+$/.test(value))) {
        throw new Error(t('form.invalidNumbers'))
      }
      const nums = values.map(Number)
      if (nums.some(n => !Number.isSafeInteger(n) || n > 999999999)) {
        throw new Error(t('form.invalidRange'))
      }
      const lowerN = remainder(nums[0], 8)
      const upperN = remainder(nums[1], 8)
      const moving = remainder(nums[2], 6)
      const lower = TRIGRAM_BY_N.get(lowerN)
      const upper = TRIGRAM_BY_N.get(upperN)
      const lines = lower.bits.concat(upper.bits)
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      return { id, mode: 'numbers', numbers: nums, question: question.trim(), category, lowerN, upperN, moving, changing: [moving], lines, createdAt: Date.now() }
    }

    function textCore(raw, question, category, t) {
      const all = Array.from(raw).filter(isHan)
      if (all.length === 0) throw new Error(t('form.textEmpty'))
      if (all.length > TEXT_MAX) throw new Error(tr(t, 'form.textTooLong', { n: TEXT_MAX }))
      const unknown = Array.from(new Set(all.filter(ch => !STROKES[ch])))
      if (unknown.length > 0) {
        throw new Error(tr(t, 'form.textUnknown', { chars: unknown.slice(0, 8).join(' ') }))
      }
      const single = all.length === 1
      const cut = single ? 1 : Math.floor(all.length / 2)
      const upperChars = all.slice(0, cut).join('')
      const lowerChars = all.slice(cut).join('')
      const sum = chars => Array.from(chars).reduce((total, ch) => total + (STROKES[ch] || 0), 0)
      const upperSum = sum(upperChars)
      const lowerSum = sum(lowerChars)
      const total = upperSum + lowerSum
      const upperN = remainder(upperSum, 8)
      const lowerN = remainder(lowerSum, 8)
      const moving = remainder(total, 6)
      const lower = TRIGRAM_BY_N.get(lowerN)
      const upper = TRIGRAM_BY_N.get(upperN)
      const lines = lower.bits.concat(upper.bits)
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      return {
        id,
        mode: 'text',
        text: all.join(''),
        rawText: raw.trim(),
        question: question.trim(),
        category,
        single,
        upperChars,
        lowerChars,
        upperSum,
        lowerSum,
        total,
        lowerN,
        upperN,
        moving,
        changing: [moving],
        lines,
        createdAt: Date.now(),
      }
    }

    function timeCore(date, question, category, t) {
      const y = date.getFullYear()
      const m = date.getMonth() + 1
      const d = date.getDate()
      const h = date.getHours()
      const base = y + m + d
      const upperN = remainder(base, 8)
      const lowerN = remainder(base + h, 8)
      const moving = remainder(base + h, 6)
      const lower = TRIGRAM_BY_N.get(lowerN)
      const upper = TRIGRAM_BY_N.get(upperN)
      const lines = lower.bits.concat(upper.bits)
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      return {
        id, mode: 'time', timestamp: date.toISOString(),
        numbers: [y, m, d, h],
        question: question.trim(), category,
        lowerN, upperN, moving, changing: [moving], lines,
        createdAt: Date.now(),
      }
    }

    function secureByte() {
      const cryptoObject = (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues)
        ? window.crypto
        : (typeof crypto !== 'undefined' && crypto && crypto.getRandomValues ? crypto : null)
      if (cryptoObject) {
        const buffer = new Uint8Array(1)
        cryptoObject.getRandomValues(buffer)
        return buffer[0]
      }
      return Math.floor(Math.random() * 256)
    }

    function coinCore(question, category, t) {
      const throws = []
      for (let i = 0; i < 6; i += 1) {
        const coins = []
        for (let j = 0; j < 3; j += 1) {
          let value = 0
          do {
            value = secureByte()
          } while (value >= 254)
          coins.push((value & 1) ? 3 : 2)
        }
        throws.push({ coins, value: coins.reduce((total, value) => total + value, 0) })
      }
      const values = throws.map(item => item.value)
      const lines = values.map(value => (value === 7 || value === 9 ? 1 : 0))
      const changing = values.map((value, index) => (value === 6 || value === 9 ? index + 1 : 0)).filter(Boolean)
      const moving = changing[0] || 0
      const lower = trigramOf(lines.slice(0, 3))
      const upper = trigramOf(lines.slice(3))
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      return {
        id, mode: 'coin', throws, values, question: question.trim(), category,
        moving, changing, lowerN: lower.n, upperN: upper.n, lines,
        randomSource: 'crypto.getRandomValues',
        randomProof: throws.map(item => item.coins.join('') + '=' + item.value).join('|'),
        createdAt: Date.now(),
      }
    }

    function manualCore(lines, changing, question, category) {
      const cleanLines = lines.map(bit => (bit ? 1 : 0))
      const moving = (changing || []).filter(position => Number.isInteger(position) && position >= 1 && position <= 6)
      const lower = trigramOf(cleanLines.slice(0, 3))
      const upper = trigramOf(cleanLines.slice(3))
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      return {
        id, mode: 'manual', question: question.trim(), category,
        moving: moving[0] || 0, changing: moving, lowerN: lower.n, upperN: upper.n,
        lines: cleanLines, createdAt: Date.now(),
      }
    }

    function dailyCore(date, question, category) {      const y = date.getFullYear()
      const m = date.getMonth() + 1
      const d = date.getDate()
      const seed = y * 372 + m * 31 + d
      const hexagram = HEXAGRAMS[(seed - 1) % 64]
      const lines = hexagram.pattern.slice()
      const moving = remainder(seed, 6)
      const lower = trigramOf(lines.slice(0, 3))
      const upper = trigramOf(lines.slice(3))
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
      return {
        id, mode: 'daily', date: y + '-' + m + '-' + d, seed,
        question: question.trim(), category,
        moving, changing: [moving], lines,
        lowerN: lower.n, upperN: upper.n,
        createdAt: Date.now(),
      }
    }

    function present(core) {
      if (!core || !Array.isArray(core.lines) || core.lines.length !== 6) return null
      const primary = HEX_BY_BITS.get(core.lines.join(''))
      if (!primary) return null
      const lower = trigramOf(core.lines.slice(0, 3))
      const upper = trigramOf(core.lines.slice(3))
      const nuclearLines = [
        core.lines[1], core.lines[2], core.lines[3],
        core.lines[2], core.lines[3], core.lines[4],
      ]
      const nuclear = HEX_BY_BITS.get(nuclearLines.join(''))
      const changing = (Array.isArray(core.changing) && core.changing.length > 0
        ? core.changing
        : (core.moving ? [core.moving] : []))
        .filter(position => Number.isInteger(position) && position >= 1 && position <= 6)
        .filter((position, index, list) => list.indexOf(position) === index)
      const moving = changing[0] || 0
      const changedLines = core.lines.slice()
      for (const position of changing) changedLines[position - 1] = changedLines[position - 1] ? 0 : 1
      const changed = HEX_BY_BITS.get(changedLines.join(''))
      if (!nuclear || !changed) return null

      const opposite = HEX_BY_BITS.get(core.lines.map(bit => (bit ? 0 : 1)).join(''))
      const reversed = HEX_BY_BITS.get(core.lines.slice().reverse().join(''))
      const swapped = HEX_BY_BITS.get(core.lines.slice(3).concat(core.lines.slice(0, 3)).join(''))
      const movingInLower = moving > 0 && moving <= 3
      const body = moving > 0 ? (movingInLower ? upper : lower) : upper
      const use = moving > 0 ? (movingInLower ? lower : upper) : lower
      const changedLower = trigramOf(changed.pattern.slice(0, 3))
      const changedUpper = trigramOf(changed.pattern.slice(3))
      const changedUse = moving > 0 ? (movingInLower ? changedLower : changedUpper) : changedUpper
      const relation = moving > 0 ? relationOf(body, use) : 'none'
      const changedRelation = moving > 0 ? relationOf(body, changedUse) : 'none'
      const score = moving > 0 ? REL_SCORE[relation] + REL_SCORE[changedRelation] : 1
      const tone = score >= 3 ? 'good' : score >= 1 ? 'even' : 'hard'
      return {
        primary, nuclear, changed, lower, upper, body, use, changedUse,
        relation, changedRelation, tone, movingInLower,
        changing, moving, hasMoving: changing.length > 0,
        opposite, reversed, swapped,
      }
    }

    function derivationItems(core, t) {
      const items = []
      if (core.mode === 'time') {
        const [y, m, d, h] = core.numbers
        const base = y + m + d
        const total = base + h
        const upper = TRIGRAM_BY_N.get(core.upperN)
        const lower = TRIGRAM_BY_N.get(core.lowerN)
        const rUpper = base % 8
        const rLower = total % 8
        const rMoving = total % 6
        items.push(tr(t, 'deriv.time1', {
          y, m, d, base, r: rUpper, zero: rUpper === 0 ? t('deriv.zero8') : '',
          tri: upper.name + ' ' + upper.symbol,
        }))
        items.push(tr(t, 'deriv.time2', {
          h, total, r: rLower, zero: rLower === 0 ? t('deriv.zero8') : '',
          tri: lower.name + ' ' + lower.symbol,
        }))
        items.push(tr(t, 'deriv.time3', {
          total, r: rMoving, zero: rMoving === 0 ? t('deriv.zero6') : '', pos: core.moving,
        }))
        return items
      }
      if (core.mode === 'coin') {
        core.throws.forEach((item, index) => {
          const moves = item.value === 6 || item.value === 9
          const side = item.value === 9 ? t('deriv.coinYang') : t('deriv.coinYin')
          items.push(tr(t, 'deriv.coinLine', {
            n: index + 1,
            coins: item.coins.join('·'),
            value: item.value,
            changing: moves ? tr(t, 'deriv.coinChanging', { side }) : t('deriv.coinStatic'),
          }))
        })
        if (core.randomSource) {
          items.push(tr(t, 'deriv.randomSource', { source: core.randomSource, proof: core.randomProof || '' }))
        }
        return items
      }
      if (core.mode === 'daily') {
        const hexagram = HEX_BY_BITS.get(core.lines.join(''))
        items.push(tr(t, 'deriv.daily', {
          date: core.date, seed: core.seed, n: hexagram ? hexagram.n : '',
          pos: core.moving,
        }))
        return items
      }
      if (core.mode === 'manual') {
        const lineText = core.lines.map((bit, index) => (index + 1) + (bit ? '阳' : '阴')).join('、')
        const changing = core.changing && core.changing.length
          ? core.changing.map(position => lineLabel(core.lines, position)).join('、')
          : t('result.noMoving')
        items.push(tr(t, 'deriv.manual', { lines: lineText, changing }))
        return items
      }
      if (core.mode === 'numbers') {
        const [a, b, c] = core.numbers
        const r1 = a % 8
        const r2 = b % 8
        const r3 = c % 6
        const lower = TRIGRAM_BY_N.get(core.lowerN)
        const upper = TRIGRAM_BY_N.get(core.upperN)
        const tri = g => g.name + ' ' + g.symbol
        items.push(tr(t, 'deriv.number1', {
          n: a, r: r1, zero: r1 === 0 ? t('deriv.zero8') : '',
          tri: tri(lower), num: lower.n,
        }))
        items.push(tr(t, 'deriv.number2', {
          n: b, r: r2, zero: r2 === 0 ? t('deriv.zero8') : '',
          tri: tri(upper), num: upper.n,
        }))
        items.push(tr(t, 'deriv.number3', {
          n: c, r: r3, zero: r3 === 0 ? t('deriv.zero6') : '', pos: core.moving,
        }))
        return items
      }
      const upper = TRIGRAM_BY_N.get(core.upperN)
      const lower = TRIGRAM_BY_N.get(core.lowerN)
      if (core.single) {
        items.push(tr(t, 'deriv.textSingle', {
          char: core.text, sum: core.upperSum, pos: core.moving,
          tri: upper.name + ' ' + upper.symbol,
        }))
        return items
      }
      const rUpper = core.upperSum % 8
      const rLower = core.lowerSum % 8
      const rTotal = core.total % 6
      items.push(tr(t, 'deriv.textUpper', {
        chars: core.upperChars, sum: core.upperSum, r: rUpper,
        zero: rUpper === 0 ? t('deriv.zero8') : '', tri: upper.name + ' ' + upper.symbol,
      }))
      items.push(tr(t, 'deriv.textLower', {
        chars: core.lowerChars, sum: core.lowerSum, r: rLower,
        zero: rLower === 0 ? t('deriv.zero8') : '', tri: lower.name + ' ' + lower.symbol,
      }))
      items.push(tr(t, 'deriv.textMoving', {
        sum: core.total, r: rTotal, zero: rTotal === 0 ? t('deriv.zero6') : '', pos: core.moving,
      }))
      return items
    }

    function localDateTimeValue(date) {
      const pad = value => String(value).padStart(2, '0')
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
        'T' + pad(date.getHours()) + ':' + pad(date.getMinutes())
    }

    function formatDateTime(date) {
      const pad = value => String(value).padStart(2, '0')
      return pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' +
        pad(date.getHours()) + ':' + pad(date.getMinutes())
    }

    function formatDate(date) {
      const pad = value => String(value).padStart(2, '0')
      const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
      return pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' 周' + week
    }

    function icsDate(date) {
      const pad = value => String(value).padStart(2, '0')
      return date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate())
    }

    function buildIcs(items, summary) {
      const lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GuanXiang//QiGua//ZH',
        'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      ]
      items.forEach((item, index) => {
        const tier = item.tier === 'main' ? '主应' : item.tier === 'secondary' ? '次应' : item.tier === 'reference' ? '参考' : ''
        const description = [
          item.events && item.events.length ? '应：' + item.events.join('；') : '',
          item.reasons && item.reasons.length ? '依据：' + item.reasons.join('；') : '',
          item.advice || '',
        ].filter(Boolean).join('；') || (item.reason === 'branch' ? '值动爻之支' : '合用神五行')
        lines.push(
          'BEGIN:VEVENT',
          'UID:qigua-' + Date.now() + '-' + index + '@local',
          'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'),
          'DTSTART;VALUE=DATE:' + icsDate(item.date),
          'DTEND;VALUE=DATE:' + icsDate(new Date(item.date.getTime() + 86400000)),
          'SUMMARY:' + summary + ' · ' + (tier ? tier + ' · ' : '') + item.gz,
          'DESCRIPTION:' + description,
          'END:VEVENT',
        )
      })
      lines.push('END:VCALENDAR')
      return lines.join('\r\n')
    }

    function canvasToPdfBlob(canvas) {
      const jpeg = canvas.toDataURL('image/jpeg', 0.92)
      const binary = atob(jpeg.split(',')[1])
      const image = Uint8Array.from(binary, char => char.charCodeAt(0))
      const encoder = new TextEncoder()
      const chunks = []
      const offsets = []
      let length = 0
      const push = part => {
        const bytes = typeof part === 'string' ? encoder.encode(part) : part
        chunks.push(bytes)
        length += bytes.length
      }
      const addObject = (number, body) => {
        offsets[number] = length
        push(String(number) + ' 0 obj\n')
        push(body)
        push('\nendobj\n')
      }
      push('%PDF-1.4\n')
      addObject(1, '<< /Type /Catalog /Pages 2 0 R >>')
      addObject(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
      addObject(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 720 1280] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>')
      offsets[4] = length
      push('4 0 obj\n')
      push('<< /Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + image.length + ' >>\nstream\n')
      push(image)
      push('\nendstream\nendobj\n')
      const content = 'q 720 0 0 1280 0 0 cm /Im0 Do Q'
      addObject(5, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream')
      const xref = length
      push('xref\n0 6\n0000000000 65535 f \n')
      for (let number = 1; number <= 5; number += 1) {
        push(String(offsets[number]).padStart(10, '0') + ' 00000 n \n')
      }
      push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF')
      return new Blob(chunks, { type: 'application/pdf' })
    }

    function downloadBlob(blob, filename) {      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = filename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    function encodeBase64(text) {      const bytes = new TextEncoder().encode(text)
      let binary = ''
      bytes.forEach(byte => { binary += String.fromCharCode(byte) })
      return btoa(binary)
    }

    function decodeBase64(value) {
      const binary = atob(value)
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
      return new TextDecoder().decode(bytes)
    }

    function bytesToBase64(bytes) {
      let binary = ''
      bytes.forEach(byte => { binary += String.fromCharCode(byte) })
      return btoa(binary)
    }

    function base64ToBytes(value) {
      const binary = atob(value)
      return Uint8Array.from(binary, char => char.charCodeAt(0))
    }

    async function encryptJson(value, passphrase) {
      const encoder = new TextEncoder()
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const baseKey = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
      const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt'],
      )
      const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(value)))
      return {
        app: 'qigua',
        kind: 'encrypted-backup',
        version: 1,
        kdf: 'PBKDF2-SHA-256',
        iterations: 120000,
        salt: bytesToBase64(salt),
        iv: bytesToBase64(iv),
        data: bytesToBase64(new Uint8Array(encrypted)),
      }
    }

    async function decryptJson(envelope, passphrase) {
      const encoder = new TextEncoder()
      const baseKey = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
      const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: base64ToBytes(envelope.salt), iterations: envelope.iterations || 120000, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['decrypt'],
      )
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: base64ToBytes(envelope.iv) },
        key,
        base64ToBytes(envelope.data),
      )
      return JSON.parse(new TextDecoder().decode(decrypted))
    }

    function playChime(enabled) {
      if (!enabled) return
      try {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return
        const context = new Audio()
        const gain = context.createGain()
        gain.gain.setValueAtTime(0.0001, context.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.5)
        gain.connect(context.destination)
        const notes = [523.25, 659.25, 783.99]
        notes.forEach((frequency, index) => {
          const oscillator = context.createOscillator()
          oscillator.type = 'sine'
          oscillator.frequency.value = frequency
          oscillator.connect(gain)
          oscillator.start(context.currentTime + index * 0.07)
          oscillator.stop(context.currentTime + 0.5)
        })
        window.setTimeout(() => context.close().catch(() => {}), 800)
      } catch {
        // sound is optional
      }
    }

    function timestamp(ts) {
      const date = new Date(ts)
      const now = new Date()
      const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
      const hh = String(date.getHours()).padStart(2, '0')
      const mm = String(date.getMinutes()).padStart(2, '0')
      if (sameDay) return hh + ':' + mm
      return String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') + ' ' + hh + ':' + mm
    }

    // ── history ─────────────────────────────────────────────────────────────
    function normalizeEntries(input) {
      if (!Array.isArray(input)) return []
      const entries = []
      for (const entry of input) {
        if (!entry || typeof entry !== 'object') continue
        if (!['numbers', 'text', 'time', 'coin', 'manual', 'daily', 'qr'].includes(entry.mode)) continue
        if (!Array.isArray(entry.lines) || entry.lines.length !== 6) continue
        if (!entry.lines.every(bit => bit === 0 || bit === 1)) continue
        if (!Number.isInteger(entry.moving) || entry.moving < 0 || entry.moving > 6) continue
        if (!Number.isFinite(entry.createdAt)) continue
        if (entry.mode === 'numbers') {
          if (!Array.isArray(entry.numbers) || entry.numbers.length !== 3) continue
          if (!entry.numbers.every(n => Number.isSafeInteger(n))) continue
        }
        if (entry.mode === 'time') {
          if (!Array.isArray(entry.numbers) || entry.numbers.length !== 4) continue
        }
        if (entry.mode === 'text' && typeof entry.text !== 'string') continue
        if (entry.mode === 'daily' && typeof entry.date !== 'string') continue
        const changing = (Array.isArray(entry.changing) ? entry.changing : [])
          .filter(position => Number.isInteger(position) && position >= 1 && position <= 6)
        if (entry.moving >= 1 && entry.moving <= 6 && !changing.includes(entry.moving)) changing.unshift(entry.moving)
        const normalized = { ...entry, moving: entry.moving || changing[0] || 0, changing }
        if (!present(normalized)) continue
        entries.push({
          ...normalized,
          category: entry.category || 'general',
          favorite: Boolean(entry.favorite),
          verified: Boolean(entry.verified),
          outcome: ['pending', 'hit', 'partial', 'miss'].includes(entry.outcome) ? entry.outcome : (entry.verified ? 'hit' : 'pending'),
          outcomeDate: typeof entry.outcomeDate === 'string' ? entry.outcomeDate : '',
          checkDate: typeof entry.checkDate === 'string' ? entry.checkDate : '',
          note: typeof entry.note === 'string' ? entry.note : '',
          id: (typeof entry.id === 'string' && entry.id)
            ? entry.id
            : 'import-' + entry.createdAt.toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          createdAt: Number(entry.createdAt),
        })
      }
      return entries.sort((a, b) => b.createdAt - a.createdAt)
    }

    function readReminders() {
      try {
        const raw = window.localStorage.getItem(REMINDER_KEY)
        if (!raw) return []
        const list = JSON.parse(raw)
        return Array.isArray(list) ? list.filter(item => item && item.date && item.title) : []
      } catch {
        return []
      }
    }

    function writeReminders(list) {
      try {
        window.localStorage.setItem(REMINDER_KEY, JSON.stringify(list))
      } catch {
        // ignore
      }
    }

    function readUserCases() {
      try {
        const raw = window.localStorage.getItem(USER_CASES_KEY)
        if (!raw) return []
        const list = JSON.parse(raw)
        return Array.isArray(list) ? list.filter(item => item && item.id && item.hexagram) : []
      } catch {
        return []
      }
    }

    function writeUserCases(list) {
      try {
        window.localStorage.setItem(USER_CASES_KEY, JSON.stringify(list))
      } catch {
        // ignore
      }
    }

    function readCorrections() {
      try {
        const raw = window.localStorage.getItem(CORRECTIONS_KEY)
        if (!raw) return []
        const list = JSON.parse(raw)
        return Array.isArray(list) ? list.filter(item => item && item.id && item.text) : []
      } catch {
        return []
      }
    }

    function writeCorrections(list) {
      try {
        window.localStorage.setItem(CORRECTIONS_KEY, JSON.stringify(list))
      } catch {
        // ignore
      }
    }

    function readQaEntries() {
      try {
        const raw = window.localStorage.getItem(QA_KEY)
        if (!raw) return []
        const list = JSON.parse(raw)
        return Array.isArray(list) ? list.filter(item => item && item.id && item.question && item.answer) : []
      } catch {
        return []
      }
    }

    function writeQaEntries(list) {
      try {
        window.localStorage.setItem(QA_KEY, JSON.stringify(list))
      } catch {
        // ignore
      }
    }

    function likelyQuestions(hexagram, changed, categoryKey) {
      return [
        hexagram + '卦在' + categoryKey + '上怎么解？',
        '问' + categoryKey + '，' + hexagram + '之' + changed + '，什么时候有结果？',
        hexagram + '卦' + categoryKey + '最大的风险是什么？',
        '这个' + categoryKey + '问题该主动还是等待？',
        '问' + categoryKey + '，' + hexagram + '卦对方/外界态度如何？',
      ]
    }

    function findRuleMatches(question, hexagram, category) {
      const text = String(question || '')
      const terms = [hexagram, category, '用神', '应期', '动爻', '旬空', '月破', '六冲', '三合', '伏神', '世应', '回头克']
        .filter(Boolean)
        .filter(term => term === hexagram || term === category || text.includes(term) || text.length < 8)
      return RULES
        .map(rule => {
          let score = 0
          const haystack = (rule.title || '') + ' ' + (rule.text || '')
          terms.forEach(term => {
            if ((rule.title || '').includes(term)) score += 3
            if (haystack.includes(term)) score += 1
          })
          return { rule, score }
        })
        .filter(item => item.score >= 4)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map(item => item.rule)
    }

    function buildSearchQueries(hexagram, changed, question, categoryKey) {
      const q = String(question || '').trim()
      return [...new Set([
        (hexagram + ' ' + q + ' 六爻 案例 应验').trim(),
        (hexagram + '卦 ' + categoryKey + ' 六爻 应期').trim(),
        (hexagram + '之' + changed + ' 案例').trim(),
        q ? (q + ' 六爻 应验') : '',
        '增删卜易 ' + hexagram,
        '梅花易数 ' + hexagram,
      ].filter(Boolean))]
    }

    function threeRoundQuestions(hexagram, changed, categoryKey) {
      return [
        { round: 1, question: hexagram + '卦在' + categoryKey + '上总体怎么判断？' },
        { round: 1, question: '本卦' + hexagram + '之' + changed + '，这个' + categoryKey + '问题的核心在哪？' },
        { round: 1, question: '这个卦的用神和旺衰怎么看？' },
        { round: 2, question: '这件事该主动还是等待？' },
        { round: 2, question: '最大的风险是什么？' },
        { round: 2, question: '下一步先做什么？' },
        { round: 3, question: '什么时候可能有结果？' },
        { round: 3, question: '怎么验证这次判断对不对？' },
        { round: 3, question: '如果没应，应该怎么纠错？' },
      ]
    }

    function readHistory() {
      try {
        const raw = window.localStorage.getItem(HISTORY_KEY)
        if (!raw) return []
        return normalizeEntries(JSON.parse(raw)).slice(0, HISTORY_MAX)
      } catch {
        return []
      }
    }

    function writeHistory(entries) {
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries))
      } catch {
        // A blocked or full storage silently drops history; casting still works.
      }
    }

    function writeAutoBackup(entries) {
      try {
        window.localStorage.setItem(AUTO_KEY, JSON.stringify({
          at: Date.now(),
          history: entries,
        }))
      } catch {
        // ignore
      }
    }

    function readAutoBackup() {
      try {
        const raw = window.localStorage.getItem(AUTO_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        const entries = normalizeEntries(parsed && parsed.history)
        return entries.length ? { at: Number(parsed.at) || 0, history: entries } : null
      } catch {
        return null
      }
    }

    function readSettings() {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY)
        const parsed = raw ? JSON.parse(raw) : null
        return {
          theme: parsed && ['auto', 'light', 'dark'].includes(parsed.theme) ? parsed.theme : 'auto',
          font: parsed && ['small', 'normal', 'large', 'xlarge'].includes(parsed.font) ? parsed.font : 'normal',
          script: parsed && parsed.script === 'trad' ? 'trad' : 'simp',
          contrast: Boolean(parsed && parsed.contrast),
          motion: Boolean(parsed && parsed.motion),
          longitude: parsed && Number.isFinite(parsed.longitude) ? parsed.longitude : 121.5,
          latitude: parsed && Number.isFinite(parsed.latitude) ? parsed.latitude : 31.2,
          regionName: parsed && typeof parsed.regionName === 'string' ? parsed.regionName : '上海',
          trueSolar: parsed ? parsed.trueSolar !== false : true,
          sound: parsed ? parsed.sound !== false : true,
          printStyle: parsed && ['card', 'detail', 'study'].includes(parsed.printStyle) ? parsed.printStyle : 'card',
          termReminder: Boolean(parsed && parsed.termReminder),
          shenshaMode: parsed && ['all', 'minimal', 'off'].includes(parsed.shenshaMode) ? parsed.shenshaMode : 'all',
          autoBackup: parsed ? parsed.autoBackup !== false : true,
          utcOffset: parsed && Number.isFinite(parsed.utcOffset) ? parsed.utcOffset : null,
          aiEndpoint: parsed && typeof parsed.aiEndpoint === 'string' ? parsed.aiEndpoint : '',
          aiModel: parsed && typeof parsed.aiModel === 'string' ? parsed.aiModel : 'deepseek-chat',
          aiKey: parsed && typeof parsed.aiKey === 'string' ? parsed.aiKey : '',
          searchEndpoint: parsed && typeof parsed.searchEndpoint === 'string' ? parsed.searchEndpoint : '',
          searchKey: parsed && typeof parsed.searchKey === 'string' ? parsed.searchKey : '',
          qaAutoSave: parsed ? parsed.qaAutoSave !== false : true,
        }
      } catch {
        return {
          theme: 'auto', font: 'normal', script: 'simp', contrast: false, motion: false,
          longitude: 121.5, latitude: 31.2, regionName: '上海',
          trueSolar: true, sound: true, printStyle: 'card', termReminder: false,
          shenshaMode: 'all', autoBackup: true, utcOffset: null, aiEndpoint: '', aiModel: 'deepseek-chat', aiKey: '',
          searchEndpoint: '', searchKey: '', qaAutoSave: true,
        }
      }
    }

    function writeSettings(settings) {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      } catch {
        // ignore
      }
    }

    // ── view atoms ──────────────────────────────────────────────────────────
    function QiguaGlyph({ size = 24, active = false }) {
      const rows = [6.2, 8.5, 10.8, 13.1, 15.4, 17.7]
      const broken = new Set([1, 3])
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': 'true', focusable: 'false',
      },
        h('rect', {
          x: 2.2, y: 2.2, width: 19.6, height: 19.6, rx: 5,
          stroke: 'currentColor', strokeOpacity: active ? 0.9 : 0.34, strokeWidth: 1.1,
        }),
        rows.map((y, index) => broken.has(index)
          ? h('g', { key: index, stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' },
            h('line', { x1: 6.1, y1: y, x2: 10.4, y2: y }),
            h('line', { x1: 13.6, y1: y, x2: 17.9, y2: y }))
          : h('line', {
            key: index, x1: 6.1, y1: y, x2: 17.9, y2: y,
            stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round',
            strokeOpacity: index === 4 ? 0.6 : 1,
          })),
        h('circle', { cx: 18.4, cy: 15.4, r: 1.5, fill: 'currentColor', opacity: 0.7 }),
      )
    }

    function HexLines({ lines, moving = 0 }) {
      const movingSet = new Set(Array.isArray(moving) ? moving : (moving ? [moving] : []))
      const rows = lines.map((bit, index) => ({ bit, index })).reverse()
      return h('div', { className: 'qg-hex', 'aria-hidden': 'true' },
        rows.map(({ bit, index }, rowIndex) => h('div', {
          key: index,
          className: 'qg-line ' + (bit ? 'yang' : 'yin') + (movingSet.has(index + 1) ? ' moving' : ''),
          style: { '--i': String(rowIndex) },
        },
          h('i'),
          bit ? null : h('i'),
        )),
      )
    }

    function MiniHex({ kicker, hexagram, t, en = false }) {
      return h('div', { className: 'qg-mini' },
        h('div', { className: 'qg-miniFigure' }, h(HexLines, { lines: hexagram.pattern })),
        h('div', { className: 'qg-miniText' },
          h('div', { className: 'qg-miniKick' }, kicker),
          h('div', { className: 'qg-miniName' }, hexagram.name + ' ' + hexagram.symbol),
          h('div', { className: 'qg-miniNo' }, tr(t, 'result.hexNo', { n: hexagram.n })),
          h('p', { className: 'qg-miniJudge' }, cleanJudgement(hexagram, en)),
        ),
      )
    }

    // ── panel ───────────────────────────────────────────────────────────────
    function QiguaPanel({ ctx, t }) {
      const [page, setPage] = useState('cast')
      const [tab, setTab] = useState('numbers')
      const [nums, setNums] = useState(['', '', ''])
      const [text, setText] = useState('')
      const [question, setQuestion] = useState('')
      const [category, setCategory] = useState('general')
      const [timeValue, setTimeValue] = useState(() => localDateTimeValue(new Date()))
      const [manualLines, setManualLines] = useState([1, 1, 1, 1, 1, 1])
      const [manualChanging, setManualChanging] = useState([1])
      const [coinAnim, setCoinAnim] = useState(false)
      const [reading, setReading] = useState(null)
      const [error, setError] = useState('')
      const [toast, setToast] = useState('')
      const [historyNote, setHistoryNote] = useState('')
      const [history, setHistory] = useState(readHistory)
      const [userCases, setUserCases] = useState(readUserCases)
      const [corrections, setCorrections] = useState(readCorrections)
      const [qaEntries, setQaEntries] = useState(readQaEntries)
      const [autoSnapshot] = useState(readAutoBackup)
      const [settings, setSettings] = useState(readSettings)
      const [geoNote, setGeoNote] = useState('')
      const [librarySearch, setLibrarySearch] = useState('')
      const [caseQuery, setCaseQuery] = useState('')
      const [caseCategory, setCaseCategory] = useState('all')
      const [libraryDetail, setLibraryDetail] = useState(null)
      const [quiz, setQuiz] = useState(null)
      const [quizPicked, setQuizPicked] = useState('')
      const [quizScore, setQuizScore] = useState(0)
      const [quizMistakes, setQuizMistakes] = useState([])
      const [qrOpen, setQrOpen] = useState(false)
      const [qrPayload, setQrPayload] = useState('')
      const [qrImport, setQrImport] = useState('')
      const [qrMsg, setQrMsg] = useState('')
      const [qrCameraOn, setQrCameraOn] = useState(false)
      const qrVideoRef = useRef(null)
      const [aiText, setAiText] = useState('')
      const [aiError, setAiError] = useState('')
      const [aiLoading, setAiLoading] = useState(false)
      const [reportOpen, setReportOpen] = useState(false)
      const [searchResults, setSearchResults] = useState([])
      const [searchLoading, setSearchLoading] = useState(false)
      const [searchError, setSearchError] = useState('')
      const [followUp, setFollowUp] = useState('')
      const [followUpAnswer, setFollowUpAnswer] = useState(null)
      const [qaStatus, setQaStatus] = useState('')
      const [ruleQuery, setRuleQuery] = useState('')
      const [ceziChar, setCeziChar] = useState('')
      const [ceziItem, setCeziItem] = useState('31')
      const [ceziPosition, setCeziPosition] = useState('')
      const [ceziSize, setCeziSize] = useState('')
      const [ceziResult, setCeziResult] = useState(null)
      const [reminders, setReminders] = useState(readReminders)
      const [recordSearch, setRecordSearch] = useState('')
      const [recordFilter, setRecordFilter] = useState('all')
      const [compareIds, setCompareIds] = useState([])
      const [recordCategory, setRecordCategory] = useState('all')
      const [editingNote, setEditingNote] = useState(null)
      const [noteDraft, setNoteDraft] = useState('')
      const resultRef = useRef(null)
      const pageRef = useRef(null)
      const fileRef = useRef(null)
      const caseFileRef = useRef(null)

      const view = useMemo(() => (reading ? present(reading) : null), [reading])
      const isEnglish = t('punct.colon') !== '：'
      const interpretation = useMemo(
        () => (reading && view ? buildInterpretation(reading, view, t, isEnglish) : null),
        [reading, view, isEnglish, t],
      )
      const derivations = useMemo(() => (reading ? derivationItems(reading, t) : []), [reading, t])
      const hanCount = useMemo(() => Array.from(text).filter(isHan).length, [text])

      useEffect(() => { writeSettings(settings) }, [settings])
      useEffect(() => { writeReminders(reminders) }, [reminders])
      useEffect(() => { writeUserCases(userCases) }, [userCases])
      useEffect(() => { writeCorrections(corrections) }, [corrections])
      useEffect(() => { writeQaEntries(qaEntries) }, [qaEntries])

      useEffect(() => {
        const root = pageRef.current
        if (!root || typeof document === 'undefined') return undefined
        const map = settings.script === 'trad' ? TRAD_MAP : TRAD_REVERSE
        const convertText = value => Array.from(value).map(char => map[char] || char).join('')
        const convertNode = node => {
          if (!node || node.nodeType !== 3) return
          const parent = node.parentElement
          if (parent && parent.closest('script,style,textarea,input')) return
          const next = convertText(node.nodeValue || '')
          if (next !== node.nodeValue) node.nodeValue = next
        }
        const walk = node => {
          if (!node) return
          if (node.nodeType === 3) { convertNode(node); return }
          if (node.nodeType !== 1) return
          const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
          let current = walker.nextNode()
          while (current) {
            convertNode(current)
            current = walker.nextNode()
          }
        }
        walk(root)
        if (settings.script !== 'trad') return undefined
        const observer = new MutationObserver(records => {
          for (const record of records) {
            if (record.type === 'characterData') convertNode(record.target)
            else if (record.type === 'childList') {
              record.addedNodes.forEach(node => {
                if (node.nodeType === 3) convertNode(node)
                else if (node.nodeType === 1) walk(node)
              })
            }
          }
        })
        observer.observe(root, { subtree: true, childList: true, characterData: true })
        return () => observer.disconnect()
      }, [settings.script])

      useEffect(() => {
        if (!toast) return undefined
        const timer = window.setTimeout(() => setToast(''), 2200)
        return () => window.clearTimeout(timer)
      }, [toast])

      useEffect(() => {
        if (!historyNote) return undefined
        const timer = window.setTimeout(() => setHistoryNote(''), 5000)
        return () => window.clearTimeout(timer)
      }, [historyNote])

      const commitHistory = useCallback(next => {
        setHistory(next)
        writeHistory(next)
        if (settings.autoBackup && next.length) writeAutoBackup(next)
      }, [settings.autoBackup])

      const cast = useCallback(() => {
        setError('')
        setToast('')
        if (tab === 'coin') {
          setCoinAnim(true)
          window.setTimeout(() => setCoinAnim(false), 900)
          playChime(settings.sound)
        }
        try {
          let core
          if (tab === 'numbers') core = numberCore(nums, question, category, t)
          else if (tab === 'text') core = textCore(text, question, category, t)
          else if (tab === 'time') {
            const picked = new Date(timeValue)
            if (Number.isNaN(picked.getTime())) throw new Error(t('form.invalidNumbers'))
            const date = settings.trueSolar ? trueSolarDate(picked, settings.longitude, settings.utcOffset) : picked
            core = timeCore(date, question, category, t)
            core.timestamp = picked.toISOString()
          } else if (tab === 'coin') core = coinCore(question, category, t)
          else if (tab === 'manual') core = manualCore(manualLines, manualChanging, question, category)
          else core = dailyCore(new Date(), question, category, t)
          if (!present(core)) throw new Error(t('form.invalidNumbers'))
          setReading(core)
          setPage('cast')
          commitHistory([core, ...history].slice(0, HISTORY_MAX))
          if (window.innerWidth < 980) {
            window.requestAnimationFrame(() => {
              if (resultRef.current) {
                resultRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' })
                resultRef.current.focus({ preventScroll: true })
              }
            })
          }
        } catch (reason) {
          setError(reason && reason.message ? reason.message : String(reason))
        }
      }, [tab, nums, text, question, category, timeValue, manualLines, manualChanging, settings, t, history, commitHistory])

      const startVoice = useCallback(() => {
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!Recognition) {
          setError(t('form.voiceUnsupported'))
          return
        }
        try {
          const recognition = new Recognition()
          recognition.lang = isEnglish ? 'en-US' : 'zh-CN'
          recognition.interimResults = false
          recognition.maxAlternatives = 1
          recognition.onresult = event => {
            const transcript = event.results && event.results[0] && event.results[0][0]
              ? event.results[0][0].transcript
              : ''
            if (transcript) setQuestion(current => current ? current + ' ' + transcript : transcript)
          }
          recognition.onerror = () => setError(t('form.voiceError'))
          recognition.start()
        } catch {
          setError(t('form.voiceError'))
        }
      }, [isEnglish, t])

      const addReminder = useCallback(item => {
        if (!reading) return
        const entry = {
          id: reading.id + '-' + item.date.toISOString().slice(0, 10),
          readingId: reading.id,
          title: view ? view.primary.name + ' → ' + view.changed.name : '',
          date: item.date.toISOString(),
          tier: item.tier,
          events: item.events || [],
          createdAt: Date.now(),
        }
        setReminders(previous => {
          const next = previous.filter(existing => existing.id !== entry.id)
          next.push(entry)
          return next.sort((a, b) => new Date(a.date) - new Date(b.date))
        })
        setToast(t('result.reminderSet'))
      }, [reading, view, t])

      const saveUserCase = useCallback(() => {
        if (!reading || !view || !interpretation) return
        const entry = {
          id: 'user-' + Date.now().toString(36),
          title: view.primary.name + ' → ' + view.changed.name + ' · ' + (reading.question || '自存卦例'),
          source: '我的卦例',
          sourceUrl: '',
          category: reading.category || 'general',
          hexagram: view.primary.name,
          changed: view.changed.name,
          moving: view.changing || [],
          question: reading.question || '',
          analysis: interpretation.primary.summary + ' ' + interpretation.bodyUseNote,
          outcome: 'pending',
          lesson: interpretation.finalParts.do,
          tags: ['自存', t(CATEGORIES.find(item => item.id === (reading.category || 'general'))?.key || 'category.general')],
        }
        setUserCases(previous => [entry, ...previous].slice(0, 100))
        setToast(t('result.userCaseSaved'))
      }, [reading, view, interpretation, t])

      const reset = useCallback(() => {
        setReading(null)
        setError('')
        setToast('')
        setAiText('')
        setAiError('')
        setFollowUp('')
        setFollowUpAnswer(null)
      }, [])

      useEffect(() => {
        if (!window || typeof window.addEventListener !== 'function') return undefined
        const handler = event => {
          if (event.altKey && /^[1-6]$/.test(event.key)) {
            const modes = ['numbers', 'text', 'time', 'coin', 'manual', 'daily']
            setTab(modes[Number(event.key) - 1])
            setPage('cast')
            event.preventDefault()
          }
          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            cast()
            event.preventDefault()
          }
        }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
      }, [cast])
      const recall = useCallback(entry => {
        setReading(entry)
        setError('')
        setToast('')
        setPage('cast')
        setTab(['numbers', 'text', 'time', 'coin', 'manual', 'daily'].includes(entry.mode) ? entry.mode : 'numbers')
        setQuestion(entry.question || '')
        setCategory(entry.category || 'general')
        if (entry.mode === 'numbers' && Array.isArray(entry.numbers)) {
          setNums(entry.numbers.slice(0, 3).map(String))
        } else if (entry.mode === 'text') {
          setText(entry.rawText || entry.text || '')
        } else if (entry.mode === 'time' && entry.timestamp) {
          const date = new Date(entry.timestamp)
          if (!Number.isNaN(date.getTime())) setTimeValue(localDateTimeValue(date))
        } else if (entry.mode === 'manual') {
          setManualLines(entry.lines.slice())
          setManualChanging(entry.changing && entry.changing.length ? entry.changing.slice() : [])
        }
      }, [])

      const clearHistory = useCallback(() => {
        commitHistory([])
        setHistoryNote('')
        try {
          window.localStorage.removeItem(HISTORY_KEY)
        } catch {
          // ignore
        }
      }, [commitHistory])

      const exportHistory = useCallback(() => {
        if (!history.length) return
        const payload = {
          app: 'qigua',
          kind: 'history-backup',
          version: 1,
          exportedAt: new Date().toISOString(),
          history,
        }
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const date = new Date()
        const stamp = date.getFullYear().toString() +
          String(date.getMonth() + 1).padStart(2, '0') +
          String(date.getDate()).padStart(2, '0')
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'qigua-backup-' + stamp + '.json'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        setHistoryNote(tr(t, 'history.exported', { n: history.length }))
      }, [history, t])

      const importHistory = useCallback(async event => {
        const file = event.target && event.target.files ? event.target.files[0] : null
        if (event.target) event.target.value = ''
        if (!file) return
        try {
          let parsed = JSON.parse(await file.text())
          if (parsed && parsed.kind === 'encrypted-backup') {
            const passphrase = window.prompt(t('history.encryptedRestore')) || ''
            if (!passphrase) throw new Error('passphrase required')
            parsed = await decryptJson(parsed, passphrase)
          }
          const incoming = normalizeEntries(Array.isArray(parsed) ? parsed : parsed && parsed.history)
          if (!incoming.length) throw new Error('no readable entries')
          const seen = new Set(history.map(entry => entry.id))
          const merged = history.slice()
          let added = 0
          for (const entry of incoming) {
            if (seen.has(entry.id)) continue
            seen.add(entry.id)
            merged.push(entry)
            added += 1
          }
          merged.sort((a, b) => b.createdAt - a.createdAt)
          commitHistory(merged.slice(0, HISTORY_MAX))
          setHistoryNote(added > 0
            ? tr(t, 'history.imported', { n: added })
            : t('history.importedNone'))
        } catch {
          setHistoryNote(t('history.importFailed'))
        }
      }, [history, t, commitHistory])

      const importCases = useCallback(async event => {
        const file = event.target && event.target.files ? event.target.files[0] : null
        if (event.target) event.target.value = ''
        if (!file) return
        try {
          const parsed = JSON.parse(await file.text())
          const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.cases) ? parsed.cases : []
          const imported = list
            .filter(item => item && item.title && item.question)
            .map((item, index) => ({
              id: 'import-case-' + Date.now().toString(36) + '-' + index,
              title: String(item.title),
              source: item.source ? String(item.source) : '导入案例',
              sourceUrl: item.sourceUrl ? String(item.sourceUrl) : '',
              category: CATEGORIES.some(category => category.id === item.category) ? item.category : 'general',
              hexagram: String(item.hexagram || ''),
              changed: String(item.changed || ''),
              question: String(item.question || ''),
              analysis: String(item.analysis || ''),
              outcome: String(item.outcome || '待验证'),
              lesson: String(item.lesson || ''),
              tags: Array.isArray(item.tags) ? item.tags.map(String).slice(0, 8) : ['导入'],
            }))
          if (!imported.length) throw new Error('no cases')
          setUserCases(previous => [...imported, ...previous].slice(0, 200))
          setHistoryNote(tr(t, 'library.casesImported', { n: imported.length }))
        } catch {
          setHistoryNote(t('library.casesImportFailed'))
        }
      }, [t])

      const syncAuthorCases = useCallback(async () => {
        try {
          const response = await fetch('https://raw.githubusercontent.com/woniu336/liuyao/main/public/data/zengshan-cases.json')
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const data = await response.json()
          const list = Array.isArray(data) ? data : (data && Array.isArray(data.cases) ? data.cases : [])
          const shortName = full => {
            if (!full) return ''
            const hits = HEXAGRAMS.filter(item => full.endsWith(item.name)).map(item => item.name)
            return hits.sort((a, b) => b.length - a.length)[0] || ''
          }
          const imported = list.filter(item => item && item.question).map((item, index) => {
            const question = String(item.question)
            const category = /病/.test(question) ? 'health' : /讼|罪/.test(question) ? 'legal' : /财|铺/.test(question) ? 'wealth' : /升迁|谒贵|自陈/.test(question) ? 'career' : 'general'
            return {
              id: 'woniu-sync-' + (item.id || index),
              title: question + ' · ' + (item.guaPair || ''),
              source: 'woniu336/liuyao（作者声明 CC BY-NC-SA 4.0）',
              sourceUrl: 'https://github.com/woniu336/liuyao/blob/main/public/data/zengshan-cases.json',
              category,
              hexagram: shortName(item.ben || ''),
              changed: shortName(item.zhi || ''),
              question,
              analysis: String(item.note || item.luck || '').slice(0, 1200),
              outcome: '原注卦例；详见来源。',
              lesson: String(item.topic || '').slice(0, 300),
              tags: ['外部授权案例', '增删卜易', 'CC BY-NC-SA 4.0'],
            }
          })
          if (!imported.length) throw new Error('empty')
          setUserCases(previous => {
            const seen = new Set(previous.map(entry => entry.sourceUrl + '|' + entry.question))
            CASE_LIBRARY.filter(entry => entry.source && entry.source.includes('woniu336'))
              .forEach(entry => seen.add(entry.sourceUrl + '|' + entry.question))
            const fresh = imported.filter(entry => !seen.has(entry.sourceUrl + '|' + entry.question))
            return [...fresh, ...previous].slice(0, 300)
          })
          setHistoryNote(tr(t, 'library.syncAuthorDone', { n: imported.length }))
        } catch {
          setHistoryNote(t('library.syncAuthorFail'))
        }
      }, [t])

      const exportCases = useCallback(() => {
        if (!userCases.length) return
        downloadBlob(new Blob([JSON.stringify({ version: 1, cases: userCases }, null, 2)], { type: 'application/json' }),
          'qigua-cases.json')
      }, [userCases])

      const exportEncrypted = useCallback(async () => {
        if (!history.length) return
        const passphrase = window.prompt(t('history.passphrase')) || ''
        if (!passphrase) return
        if (passphrase.length < 6) {
          setHistoryNote(t('history.passphraseShort'))
          return
        }
        try {
          const payload = {
            app: 'qigua', kind: 'history-backup', version: 1,
            exportedAt: new Date().toISOString(), history,
          }
          const envelope = await encryptJson(payload, passphrase)
          const date = new Date()
          const stamp = date.getFullYear().toString() +
            String(date.getMonth() + 1).padStart(2, '0') + String(date.getDate()).padStart(2, '0')
          downloadBlob(new Blob([JSON.stringify(envelope)], { type: 'application/json' }), 'qigua-encrypted-' + stamp + '.json')
          setHistoryNote(t('history.encryptedExported'))
        } catch {
          setHistoryNote(t('history.importFailed'))
        }
      }, [history, t])

      const copyText = useCallback(() => {
        if (!view || !reading) return ''
        const colon = t('punct.colon')
        const lines = [t('panel.title')]
        if (reading.question) lines.push(t('result.questionLabel') + colon + reading.question)
        lines.push(t('result.derivation') + colon)
        derivations.forEach(item => lines.push('· ' + item))
        const read = buildInterpretation(reading, view, t, isEnglish)
        lines.push(t('result.reading') + colon)
        lines.push('· ' + read.primary.key + '：' + read.primary.summary)
        read.stages.forEach(stage => lines.push('· ' + stage.label + '：' + stage.key + '，' + stage.summary))
        lines.push('· ' + read.lineNote)
        lines.push('· ' + read.bodyUseNote)
        lines.push(t('result.conclusion') + colon + read.conclusion)
        lines.push(t('result.do') + colon + read.advice)
        lines.push(t('result.guard') + colon + read.guard)
        lines.push(
          t('result.primary') + colon + view.primary.name + ' ' + view.primary.symbol +
          '（' + tr(t, 'result.hexNo', { n: view.primary.n }) + '）',
        )
        lines.push(t('result.judgement') + colon + cleanJudgement(view.primary, isEnglish))
        const movingLabels = view.changing.map(position => lineLabel(reading.lines, position))
        const movingTexts = view.changing.map(position => lineText(view.primary, position, isEnglish))
        lines.push(t('result.moving') + colon + (view.changing.length
          ? movingLabels.join('、') + '　' + movingTexts.join(' / ')
          : t('result.noMoving')))
        lines.push(t('result.rule') + colon + (interpretation ? interpretation.ruleText : ''))
        lines.push(t('result.category') + colon + (interpretation ? interpretation.categoryLabel : ''))
        lines.push(t('result.timing') + colon + (interpretation ? interpretation.timing : ''))
        lines.push(
          t('result.changed') + colon + view.changed.name + ' ' + view.changed.symbol +
          '（' + tr(t, 'result.hexNo', { n: view.changed.n }) + '）',
        )
        lines.push(t('result.judgement') + colon + cleanJudgement(view.changed, isEnglish))
        lines.push(t('result.related') + colon + t('result.opposite') + colon + view.opposite.name +
          '，' + t('result.reversed') + colon + view.reversed.name +
          '，' + t('result.swapped') + colon + view.swapped.name)
        lines.push(t('result.bodyUse') + colon + t('result.body') + colon + view.body.name + view.body.element +
          '，' + t('result.use') + colon + view.use.name + view.use.element)
        lines.push(t('result.relation') + colon + t(REL_KEY[view.relation]))
        lines.push(t('result.changedRelation') + colon + t(REL_KEY[view.changedRelation]))
        lines.push(t(ADVICE_KEY[view.tone]))
        lines.push(t('result.disclaimer'))
        return lines.join('\n')
      }, [view, reading, derivations, interpretation, isEnglish, t])

      const copy = useCallback(async () => {
        const payload = copyText()
        if (!payload) return
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(payload)
          } else {
            const area = document.createElement('textarea')
            area.value = payload
            area.style.position = 'fixed'
            area.style.opacity = '0'
            document.body.appendChild(area)
            area.select()
            document.execCommand('copy')
            area.remove()
          }
          setToast(t('result.copied'))
        } catch {
          setToast(t('result.failed'))
        }
      }, [copyText, t])

      const exportWallpaper = useCallback((theme = 'paper', asPdf = false) => {
        if (!view || !interpretation) return
        const palette = theme === 'ink'
          ? { from: '#faf8f2', to: '#e9e3d5', frame: '#9b9487', text: '#151515', muted: '#6f6a60', accent: '#2f2a24', line: '#151515', moving: '#7a5a3a' }
          : theme === 'night'
            ? { from: '#0e1720', to: '#1d2a36', frame: '#6f7d86', text: '#f0e7d6', muted: '#a9b2b7', accent: '#d6a85f', line: '#f0e7d6', moving: '#d6a85f' }
            : { from: '#f5eee2', to: '#e9dfcd', frame: '#c9b99f', text: '#2a2117', muted: '#8f8069', accent: '#9c6a32', line: '#2a2117', moving: '#a86535' }
        try {
          const canvas = document.createElement('canvas')
          canvas.width = 1440
          canvas.height = 2560
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('canvas')
          const gradient = ctx.createLinearGradient(0, 0, 0, 2560)
          gradient.addColorStop(0, palette.from)
          gradient.addColorStop(1, palette.to)
          ctx.fillStyle = gradient
          ctx.fillRect(0, 0, 1440, 2560)
          ctx.strokeStyle = palette.frame
          ctx.lineWidth = 3
          ctx.strokeRect(64, 64, 1312, 2432)
          ctx.fillStyle = palette.muted
          ctx.font = '500 32px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText('观象起卦 · GUAN XIANG', 110, 150)
          drawHexagram(ctx, view.primary.pattern, view.changing, 420, 380, 600, 76, palette.line, palette.moving)
          ctx.fillStyle = palette.text
          ctx.font = '600 150px "Songti SC","STSong","SimSun",serif'
          ctx.fillText(view.primary.name, 110, 1420)
          ctx.font = '400 44px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillStyle = palette.muted
          ctx.fillText(view.primary.pinyin.toUpperCase() + ' · ' + tr(t, 'result.hexNo', { n: view.primary.n }), 116, 1490)
          ctx.fillStyle = palette.text
          ctx.font = '400 48px "Songti SC","STSong","SimSun",serif'
          const end = wrapCanvasText(ctx, cleanJudgement(view.primary, isEnglish), 110, 1600, 1200, 72, 6)
          ctx.fillStyle = palette.accent
          ctx.font = '600 58px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText(interpretation.primary.key, 110, end + 90)
          ctx.fillStyle = palette.muted
          ctx.font = '400 40px "PingFang SC","Microsoft YaHei",sans-serif'
          wrapCanvasText(ctx, interpretation.primary.summary, 110, end + 170, 1200, 64, 6)
          ctx.fillStyle = palette.accent
          ctx.font = '600 110px "Songti SC","STSong","SimSun",serif'
          ctx.fillText(String(interpretation.overallScore), 1120, 2330)
          ctx.fillStyle = palette.muted
          ctx.font = '400 30px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText(t('result.overallScore'), 1110, 2380)
          ctx.fillText(t('result.disclaimer'), 110, 2420)
          if (asPdf) {
            downloadBlob(canvasToPdfBlob(canvas), 'qigua-' + view.primary.name + '.pdf')
            setToast(t('result.pdfSaved'))
            return
          }
          canvas.toBlob(blob => {
            if (!blob) { setToast(t('result.shareFailed')); return }
            downloadBlob(blob, 'qigua-wallpaper-' + theme + '-' + view.primary.name + '.png')
            setToast(t('result.wallpaperSaved'))
          }, 'image/png')
        } catch {
          setToast(t('result.shareFailed'))
        }
      }, [view, interpretation, isEnglish, t])

      const shareImage = useCallback(() => {        if (!view || !reading || !interpretation) return
        try {
          const canvas = document.createElement('canvas')
          canvas.width = 1080
          canvas.height = 1440
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('canvas unavailable')
          ctx.fillStyle = '#f5efe3'
          ctx.fillRect(0, 0, 1080, 1440)
          ctx.strokeStyle = '#cbbda6'
          ctx.lineWidth = 2
          ctx.strokeRect(44, 44, 992, 1352)
          ctx.fillStyle = '#9c8f7b'
          ctx.font = '500 24px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText('观象起卦 · GUAN XIANG', 84, 110)
          ctx.fillStyle = '#2a2117'
          ctx.font = '600 56px "Songti SC","STSong","SimSun",serif'
          ctx.fillText(view.primary.name, 84, 210)
          ctx.font = '400 24px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillStyle = '#8f8069'
          ctx.fillText(view.primary.pinyin.toUpperCase() + ' · ' + tr(t, 'result.hexNo', { n: view.primary.n }), 88, 250)
          drawHexagram(ctx, view.primary.pattern, view.changing, 84, 300, 230, 30, '#2a2117', '#b06a2b')
          ctx.fillStyle = '#2a2117'
          ctx.font = '400 27px "Songti SC","STSong","SimSun",serif'
          let cursor = 330
          cursor = wrapCanvasText(ctx, cleanJudgement(view.primary, isEnglish), 390, 330, 590, 44, 6)
          if (reading.question) {
            ctx.fillStyle = '#8f8069'
            ctx.font = '400 22px "PingFang SC","Microsoft YaHei",sans-serif'
            ctx.fillText(t('result.questionLabel') + '：' + reading.question, 88, Math.max(cursor, 520) + 20)
          }
          const base = Math.max(cursor, 550) + 66
          ctx.strokeStyle = '#d8cbb5'
          ctx.beginPath()
          ctx.moveTo(84, base)
          ctx.lineTo(996, base)
          ctx.stroke()
          ctx.fillStyle = '#9c6a32'
          ctx.font = '600 28px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText(interpretation.primary.key, 84, base + 58)
          ctx.fillStyle = '#2a2117'
          ctx.font = '400 26px "Songti SC","STSong","SimSun",serif'
          let y = wrapCanvasText(ctx, interpretation.primary.summary, 84, base + 108, 880, 42, 4)
          y += 12
          interpretation.stages.forEach(stage => {
            ctx.fillStyle = '#9c8f7b'
            ctx.font = '500 20px "PingFang SC","Microsoft YaHei",sans-serif'
            ctx.fillText(stage.label, 84, y + 30)
            ctx.fillStyle = '#2a2117'
            ctx.font = '600 25px "Songti SC","STSong","SimSun",serif'
            ctx.fillText(stage.key, 250, y + 30)
            ctx.font = '400 21px "PingFang SC","Microsoft YaHei",sans-serif'
            ctx.fillStyle = '#6d6253'
            y = wrapCanvasText(ctx, stage.summary, 250, y + 66, 730, 34, 2)
            y += 10
          })
          const astro = astronomyFor(
            reading.timestamp ? new Date(reading.timestamp) : new Date(reading.createdAt || Date.now()),
            settings.longitude, settings.trueSolar, settings.latitude, settings.utcOffset,
          )
          ctx.fillStyle = '#8f8069'
          ctx.font = '400 19px "PingFang SC","Microsoft YaHei",sans-serif'
          const metaY = y + 40
          ctx.fillText(
            t('result.fourPillars') + ' ' + astro.pillars.year + ' · ' + astro.pillars.month + ' · ' +
            astro.pillars.day + ' · ' + astro.pillars.hour + '　' +
            t('result.monthBranch') + ' ' + astro.monthBranch,
            84, metaY,
          )
          if (astro.currentTerm) {
            ctx.fillText(
              t('result.currentTerm') + ' ' + TERM_NAMES[astro.currentTerm.index] + ' ' +
              formatDateTime(astro.currentTerm.time),
              84, metaY + 30,
            )
          }
          ctx.fillStyle = '#9c6a32'
          ctx.font = '600 46px "Songti SC","STSong","SimSun",serif'
          ctx.fillText(String(interpretation.overallScore), 930, 150)
          ctx.fillStyle = '#8f8069'
          ctx.font = '400 18px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText(t('result.overallScore'), 900, 180)
          ctx.fillStyle = '#2a2117'
          ctx.font = '400 25px "Songti SC","STSong","SimSun",serif'
          y = wrapCanvasText(ctx, interpretation.conclusion, 84, Math.max(y + 100, 1190), 880, 40, 3)
          ctx.fillStyle = '#8f8069'
          ctx.font = '400 20px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText(t('result.disclaimer'), 84, 1340)
          ctx.fillText('OFFLINE · ' + new Date().toLocaleDateString(), 760, 1340)
          const finish = blob => {
            const url = URL.createObjectURL(blob)
            const anchor = document.createElement('a')
            anchor.href = url
            anchor.download = 'qigua-' + view.primary.name + '.png'
            document.body.appendChild(anchor)
            anchor.click()
            anchor.remove()
            window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            setToast(t('result.shareSaved'))
          }
          canvas.toBlob(blob => {
            if (blob) finish(blob)
            else setToast(t('result.shareFailed'))
          }, 'image/png')
        } catch {
          setToast(t('result.shareFailed'))
        }
      }, [view, reading, interpretation, isEnglish, t])

      const speak = useCallback(() => {
        if (!interpretation) return
        if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
          setToast(t('result.speakFailed'))
          return
        }
        const text = [
          view.primary.name + '。' + cleanJudgement(view.primary, isEnglish),
          interpretation.primary.key + '。' + interpretation.primary.summary,
          interpretation.lineNote,
          interpretation.conclusion,
          interpretation.advice,
          interpretation.guard,
        ].join(' ')
        window.speechSynthesis.cancel()
        const utterance = new window.SpeechSynthesisUtterance(text)
        utterance.lang = 'zh-CN'
        utterance.rate = 0.92
        window.speechSynthesis.speak(utterance)
        setToast(t('result.speaking'))
      }, [view, interpretation, isEnglish, t])

      const tabButton = (id, label) => h('button', {
        key: id,
        type: 'button',
        role: 'tab',
        'aria-selected': tab === id,
        tabIndex: tab === id ? 0 : -1,
        className: 'qg-tab',
        onClick: () => { setTab(id); setError('') },
      }, label)

      const numberField = (index) => {
        const labels = ['form.num1', 'form.num2', 'form.num3']
        const roles = ['form.role1', 'form.role2', 'form.role3']
        const divisor = index < 2 ? 'form.divisor8' : 'form.divisor6'
        return h('label', { className: 'qg-numCell', key: index },
          h('span', { className: 'qg-numTop' },
            h('span', null, t(labels[index])),
            h('span', { className: 'qg-div' }, t(divisor)),
          ),
          h('input', {
            className: 'qg-numInput',
            type: 'text',
            inputMode: 'numeric',
            autoComplete: 'off',
            maxLength: 9,
            placeholder: '—',
            value: nums[index],
            'aria-label': t(labels[index]) + ' · ' + t(roles[index]),
            onChange: event => {
              const next = event.target.value.replace(/[^\d]/g, '').slice(0, 9)
              setNums(prev => prev.map((value, at) => (at === index ? next : value)))
            },
            onKeyDown: event => {
              if (event.key === 'Enter') {
                event.preventDefault()
                cast()
              }
            },
          }),
          h('span', { className: 'qg-numRole' }, t(roles[index])),
        )
      }

      const entryMeta = entry => {
        if (entry.question) return entry.question
        if (entry.mode === 'numbers' && Array.isArray(entry.numbers)) {
          return tr(t, 'history.numbers', { a: entry.numbers[0], b: entry.numbers[1], c: entry.numbers[2] })
        }
        if (entry.mode === 'text') return tr(t, 'history.text', { text: entry.text })
        if (entry.mode === 'time') return t('history.time')
        if (entry.mode === 'coin') return t('history.coin')
        if (entry.mode === 'qr') return t('history.qr')
        return t('history.daily')
      }

      const historyRows = history.map(entry => {
        const preview = present(entry)
        if (!preview) return null
        const meta = entryMeta(entry)
        return h('button', {
          type: 'button',
          key: entry.id || String(entry.createdAt) + entry.moving,
          className: 'qg-historyRow',
          onClick: () => recall(entry),
          title: preview.primary.name + ' → ' + preview.changed.name + ' · ' + meta,
        },
          h('span', { className: 'qg-historyMark' }, preview.primary.name.slice(0, 1)),
          h('span', { className: 'qg-historyBody' },
            h('span', { className: 'qg-historyName' },
              (entry.favorite ? '★ ' : '') + (entry.verified ? '✓ ' : '') +
              preview.primary.name + ' → ' + preview.changed.name,
            ),
            h('span', { className: 'qg-historyMeta' }, timestamp(entry.createdAt) + ' · ' + meta),
          ),
        )
      }).filter(Boolean)

      const updateEntry = useCallback((id, patch) => {        commitHistory(history.map(entry => (entry.id === id ? { ...entry, ...patch } : entry)))
      }, [history, commitHistory])

      const markOutcome = useCallback((id, outcome) => {
        updateEntry(id, { outcome, verified: outcome === 'hit' })
        setReading(current => current && current.id === id ? { ...current, outcome, verified: outcome === 'hit' } : current)
      }, [updateEntry])

      const runCezi = useCallback(() => {
        const char = [...ceziChar.trim()][0] || ''
        const strokes = STROKES[char]
        const row = CEZI_TABLE.find(item => item.key === ceziItem) || CEZI_TABLE[0]
        if (!char || !strokes) {
          setCeziResult({ error: t('cezi.error') })
          return
        }
        const hundreds = strokes <= 8 ? strokes : (strokes % 8 === 0 ? 8 : strokes % 8)
        const code = row.codes[hundreds - 1]
        const entry = CEZI_POEMS.find(item => item.code === code)
        if (!entry) {
          setCeziResult({ error: t('cezi.error') })
          return
        }
        setCeziResult({
          char, strokes, hundreds, key: row.key, item: row.item, code,
          gua: entry.gua, poem: entry.poem, note: entry.note || '',
          position: ceziPosition, size: ceziSize,
        })
      }, [ceziChar, ceziItem, ceziPosition, ceziSize, t])

      const changeDirection = useCallback(category => {
        setReading(current => current ? { ...current, category } : current)
        if (reading && history.some(entry => entry.id === reading.id)) {
          updateEntry(reading.id, { category })
        }
      }, [reading, history, updateEntry])

      const addCorrection = useCallback(entry => {
        const text = window.prompt(t('records.correctionPrompt'), '用神取错：')
        if (!text || !text.trim()) return
        const preview = present(entry)
        const correction = {
          id: 'corr-' + Date.now().toString(36),
          hexagram: preview ? preview.primary.name : '',
          category: entry.category || 'general',
          moving: (entry.changing || []).join(','),
          text: text.trim(),
          createdAt: Date.now(),
        }
        setCorrections(previous => [correction, ...previous].slice(0, 100))
        updateEntry(entry.id, { correction: correction.text, outcome: 'miss' })
        setHistoryNote(t('records.correctionSaved'))
      }, [t, updateEntry])

      const exportCsv = useCallback(() => {
        if (!history.length) return
        const escape = value => '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'
        const header = ['createdAt', 'mode', 'category', 'question', 'primary', 'changed', 'moving', 'favorite', 'verified', 'outcome', 'outcomeDate', 'note']
        const rows = history.map(entry => {
          const preview = present(entry)
          return [
            new Date(entry.createdAt).toISOString(),
            entry.mode,
            entry.category || 'general',
            entry.question || '',
            preview ? preview.primary.name : '',
            preview ? preview.changed.name : '',
            (entry.changing && entry.changing.length ? entry.changing.join('|') : ''),
            entry.favorite ? 1 : 0,
            entry.verified ? 1 : 0,
            entry.outcome || 'pending',
            entry.outcomeDate || '',
            entry.note || '',
          ].map(escape).join(',')
        })
        const blob = new Blob(['\ufeff' + header.map(escape).join(',') + '\n' + rows.join('\n')], { type: 'text/csv;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'qigua-records.csv'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        setHistoryNote(t('records.exportCsv'))
      }, [history, t])

      const libraryQuery = librarySearch.trim().toLowerCase()
      const libraryList = HEXAGRAMS.filter(hexagram => {
        if (!libraryQuery) return true
        const haystack = [
          hexagram.name, hexagram.pinyin, hexagram.judgement, hexagram.tuan,
          ...hexagram.lines,
        ].join(' ').toLowerCase()
        return haystack.includes(libraryQuery)
      })

      const compareEntries = compareIds
        .map(id => history.find(entry => entry.id === id))
        .filter(Boolean)
        .map(entry => ({ entry, view: present(entry) }))
        .filter(item => item.view)
      const compareInterpretations = compareEntries.map(item =>
        buildInterpretation(item.entry, item.view, t, isEnglish))
      const filteredRecords = history.filter(entry => {
        if (recordFilter === 'favorite' && !entry.favorite) return false
        if (recordFilter === 'verified' && !entry.verified) return false
        if (recordCategory !== 'all' && (entry.category || 'general') !== recordCategory) return false
        if (!recordSearch.trim()) return true
        const preview = present(entry)
        const haystack = [
          entry.question, entry.note, entry.text,
          preview ? preview.primary.name : '',
          preview ? preview.changed.name : '',
          entryMeta(entry),
        ].join(' ').toLowerCase()
        return haystack.includes(recordSearch.trim().toLowerCase())
      })

      const dailyReading = useMemo(() => dailyCore(new Date(), '', 'general'), [])
      const dailyView = useMemo(() => present(dailyReading), [dailyReading])

      const openQr = useCallback(() => {
        if (!reading) return
        const payload = {
          v: 1,
          lines: reading.lines,
          changing: view ? view.changing : [],
          question: reading.question || '',
          category: reading.category || 'general',
          createdAt: reading.createdAt,
        }
        setQrPayload('qigua1:' + encodeBase64(JSON.stringify(payload)))
        setQrImport('')
        setQrMsg('')
        setQrOpen(true)
      }, [reading, view])

      const importQrText = useCallback(rawValue => {
        try {
          const raw = String(rawValue || '').trim()
          if (!raw.startsWith('qigua1:')) throw new Error('bad prefix')
          const data = JSON.parse(decodeBase64(raw.slice(7)))
          const changing = Array.isArray(data.changing) ? data.changing.filter(position => Number.isInteger(position) && position >= 1 && position <= 6) : []
          const core = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            mode: 'qr',
            lines: data.lines,
            changing,
            moving: changing[0] || 0,
            question: typeof data.question === 'string' ? data.question : '',
            category: typeof data.category === 'string' ? data.category : 'general',
            createdAt: Date.now(),
          }
          if (!present(core)) throw new Error('bad reading')
          setReading(core)
          commitHistory([core, ...history].slice(0, HISTORY_MAX))
          setQrOpen(false)
          setQrCameraOn(false)
          setPage('cast')
          setQrMsg('')
          setToast(t('qr.importSuccess'))
        } catch {
          setQrMsg(t('qr.importFailed'))
        }
      }, [history, commitHistory, t])

      const copyQr = useCallback(async () => {
        if (!qrPayload) return
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(qrPayload)
          else {
            const area = document.createElement('textarea')
            area.value = qrPayload
            area.style.position = 'fixed'
            area.style.opacity = '0'
            document.body.appendChild(area)
            area.select()
            document.execCommand('copy')
            area.remove()
          }
          setQrMsg(t('qr.copied'))
        } catch {
          setQrMsg(t('qr.importFailed'))
        }
      }, [qrPayload, t])

      const scanQr = useCallback(async event => {        const file = event.target && event.target.files ? event.target.files[0] : null
        if (!file) return
        try {
          if (!('BarcodeDetector' in window)) {
            setQrMsg(t('qr.scanFailed'))
            return
          }
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
          const bitmap = await createImageBitmap(file)
          const codes = await detector.detect(bitmap)
          if (codes && codes[0]) importQrText(codes[0].rawValue)
          else setQrMsg(t('qr.scanFailed'))
        } catch {
          setQrMsg(t('qr.scanFailed'))
        }
      }, [importQrText, t])

      useEffect(() => {
        if (!settings.termReminder) return undefined
        let timer = null
        const check = () => {
          try {
            if (typeof window.Notification === 'undefined' || window.Notification.permission !== 'granted') return
            const next = latestTerm(new Date()).next
            if (!next) return
            const hours = (next.time - new Date()) / 3600000
            if (hours < 0 || hours > 72) return
            const key = 'dsh.qigua.term-notified.' + next.year + '.' + next.index
            if (window.localStorage.getItem(key)) return
            const body = TERM_NAMES[next.index] + ' ' + formatDateTime(next.time) +
              (JIE_INDICES.includes(next.index)
                ? '，月建转入' + JIE_BRANCHES[JIE_INDICES.indexOf(next.index)] + '月'
                : '')
            if (navigator.serviceWorker && navigator.serviceWorker.ready) {
              navigator.serviceWorker.ready
                .then(registration => registration.showNotification('观象起卦 · 节气提醒', { body, tag: key }))
                .catch(() => {})
            } else {
              new window.Notification('观象起卦 · 节气提醒', { body, tag: key })
            }
            window.localStorage.setItem(key, '1')
          } catch {
            // notifications are optional
          }
        }
        check()
        timer = window.setInterval(check, 3600000)
        return () => { if (timer) window.clearInterval(timer) }
      }, [settings.termReminder])

      useEffect(() => {
        if (!reminders.length) return undefined
        const check = () => {
          try {
            if (typeof window.Notification === 'undefined' || window.Notification.permission !== 'granted') return
            const now = Date.now()
            reminders.forEach(item => {
              const when = new Date(item.date).getTime()
              const delta = when - now
              if (delta < 0 || delta > 48 * 3600000) return
              const key = 'dsh.qigua.reminder-notified.' + item.id
              if (window.localStorage.getItem(key)) return
              const body = (item.events && item.events[0] ? item.events[0] + ' · ' : '') + item.date.slice(0, 10)
              if (navigator.serviceWorker && navigator.serviceWorker.ready) {
                navigator.serviceWorker.ready
                  .then(registration => registration.showNotification('观象起卦 · 应期提醒', { body, tag: key }))
                  .catch(() => {})
              } else {
                new window.Notification('观象起卦 · 应期提醒', { body, tag: key })
              }
              window.localStorage.setItem(key, '1')
            })
          } catch {
            // notifications are optional
          }
        }
        check()
        const timer = window.setInterval(check, 3600000)
        return () => window.clearInterval(timer)
      }, [reminders])

      useEffect(() => {
        if (!history.length) return undefined
        const check = () => {
          try {
            if (typeof window.Notification === 'undefined' || window.Notification.permission !== 'granted') return
            const today = new Date().toISOString().slice(0, 10)
            history.forEach(entry => {
              if (entry.outcome !== 'pending' || entry.checkDate !== today) return
              const key = 'dsh.qigua.check-notified.' + entry.id + '.' + today
              if (window.localStorage.getItem(key)) return
              const preview = present(entry)
              const body = (preview ? preview.primary.name + ' → ' + preview.changed.name + ' · ' : '') +
                (entry.question || '到查证日了')
              if (navigator.serviceWorker && navigator.serviceWorker.ready) {
                navigator.serviceWorker.ready
                  .then(registration => registration.showNotification('观象起卦 · 到查证日', { body, tag: key }))
                  .catch(() => {})
              } else {
                new window.Notification('观象起卦 · 到查证日', { body, tag: key })
              }
              window.localStorage.setItem(key, '1')
            })
          } catch {
            // notifications are optional
          }
        }
        check()
        const timer = typeof window.setInterval === 'function' ? window.setInterval(check, 3600000) : null
        return () => { if (timer) window.clearInterval(timer) }
      }, [history])

      useEffect(() => {
        if (!qrCameraOn) return undefined
        let stream = null
        let timer = null
        let cancelled = false
        const start = async () => {
          try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !('BarcodeDetector' in window)) {
              setQrMsg(t('qr.cameraFailed'))
              setQrCameraOn(false)
              return
            }
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
            if (cancelled) { stream.getTracks().forEach(track => track.stop()); return }
            if (qrVideoRef.current) {
              qrVideoRef.current.srcObject = stream
              await qrVideoRef.current.play().catch(() => {})
            }
            const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
            timer = window.setInterval(async () => {
              if (!qrVideoRef.current || cancelled) return
              try {
                const codes = await detector.detect(qrVideoRef.current)
                if (codes && codes[0]) {
                  setQrCameraOn(false)
                  importQrText(codes[0].rawValue)
                }
              } catch {
                // keep scanning
              }
            }, 650)
          } catch {
            setQrMsg(t('qr.cameraFailed'))
            setQrCameraOn(false)
          }
        }
        void start()
        return () => {
          cancelled = true
          if (timer) window.clearInterval(timer)
          if (stream) stream.getTracks().forEach(track => track.stop())
        }
      }, [qrCameraOn, importQrText, t])

      const restoreAutoBackup = useCallback(() => {
        if (!autoSnapshot) return
        commitHistory(autoSnapshot.history.slice(0, HISTORY_MAX))
        setHistoryNote(t('settings.autoRestored'))
      }, [autoSnapshot, commitHistory, t])

      const toggleTermReminder = useCallback(async () => {
        if (settings.termReminder) {
          setSettings(current => ({ ...current, termReminder: false }))
          return
        }
        if (typeof window.Notification === 'undefined') {
          setGeoNote(t('settings.termReminderBlocked'))
          return
        }
        try {
          const permission = await window.Notification.requestPermission()
          if (permission === 'granted') setSettings(current => ({ ...current, termReminder: true }))
          else setGeoNote(t('settings.termReminderBlocked'))
        } catch {
          setGeoNote(t('settings.termReminderBlocked'))
        }
      }, [settings.termReminder, t])

      const exportTermIcs = useCallback(() => {
        const now = new Date()
        const year = now.getFullYear()
        const items = []
        for (let offset = 0; offset < 2; offset += 1) {
          for (let index = 0; index < TERM_NAMES.length; index += 1) {
            const time = termDate(year + offset, index)
            if (time && time > now) items.push({ date: time, gz: TERM_NAMES[index], reason: 'branch' })
            if (items.length >= 8) break
          }
          if (items.length >= 8) break
        }
        downloadBlob(
          new Blob([buildIcs(items, '观象起卦 · 节气')], { type: 'text/calendar;charset=utf-8' }),
          'qigua-solar-terms.ics',
        )
        setGeoNote(t('settings.termIcsSaved'))
      }, [t])

      const locate = useCallback(() => {        if (!navigator.geolocation) {          setGeoNote(t('settings.locateFailed'))
          return
        }
        navigator.geolocation.getCurrentPosition(
          position => {
            const longitude = Math.round(position.coords.longitude * 10) / 10
            const latitude = Math.round(position.coords.latitude * 10) / 10
            setSettings(current => ({
              ...current,
              longitude,
              latitude,
              regionName: t('settings.currentLocation'),
            }))
            setGeoNote(tr(t, 'settings.located', { n: latitude.toFixed(1) + '°, ' + longitude.toFixed(1) + '°' }))
          },
          () => setGeoNote(t('settings.locateFailed')),
          { timeout: 8000, maximumAge: 600000 },
        )
      }, [t])

      const startQuiz = useCallback(() => {        const answer = HEXAGRAMS[Math.floor(Math.random() * HEXAGRAMS.length)]
        const options = [answer.name]
        while (options.length < 4) {
          const candidate = HEXAGRAMS[Math.floor(Math.random() * HEXAGRAMS.length)].name
          if (!options.includes(candidate)) options.push(candidate)
        }
        options.sort(() => Math.random() - 0.5)
        setQuiz({ hexagram: answer, options })
        setQuizPicked('')
      }, [])

      const pickQuiz = useCallback(name => {
        if (!quiz || quizPicked) return
        setQuizPicked(name)
        if (name === quiz.hexagram.name) {
          setQuizScore(score => score + 1)
        } else {
          setQuizMistakes(previous => previous.includes(quiz.hexagram.name) ? previous : previous.concat(quiz.hexagram.name))
        }
      }, [quiz, quizPicked])

      const empty = h('div', { className: 'qg-empty' },
        h('div', { className: 'qg-emptyGlyph', 'aria-hidden': 'true' },
          [0, 1, 2, 3, 4, 5].map(index => h('i', { key: index, className: index === 2 || index === 3 ? 'broken' : '' }))),
        h('h2', null, t('result.emptyTitle')),
        h('p', null, t('result.emptyText')),
        h('p', { className: 'qg-emptyHint' }, t('result.emptyHint')),
      )

      let result = empty
      if (view && reading) {
        const primary = view.primary
        const toneKey = 'result.tone.' + view.tone
        const side = view.movingInLower ? t('result.side.lower') : t('result.side.upper')
        const other = view.movingInLower ? t('result.side.upper') : t('result.side.lower')
        const bodyUseLine = view.hasMoving ? tr(t, 'result.bodyUseLine', { side, other }) : t('result.bodyUseStatic')
        const six = sixYaoRows(primary, view.changed, view.changing, new Date(reading.createdAt || Date.now()))
        const positions = positionAnalysis(primary.pattern)
        const categoryInfo = CATEGORIES.find(item => item.id === (reading.category || 'general')) || CATEGORIES[0]
        const useGod = categoryInfo.useGod
        const useGodRows = useGod && six ? six.rows.filter(row => row.relative === useGod) : []
        const useGodFu = useGod && six ? six.fuShen.filter(item => item.relative === useGod) : []
        const useGodPick = useGod ? pickUseGod(useGodRows, six ? six.triad : '') : null
        const useGodFuPick = !useGodPick && useGodFu.length ? useGodFu[0] : null
        const useGodFocus = useGodPick || (useGodFuPick ? {
          position: useGodFuPick.position,
          ganZhi: useGodFuPick.ganZhi,
          relative: useGod,
          score: 40,
          pickScore: 40,
          void: false,
          shi: false,
          moving: false,
        } : null)
        const useGodPickNote = useGodPick
          ? [
            useGodPick.shi ? '世爻' : '',
            useGodPick.moving ? '动爻' : '',
            useGodPick.void ? '空亡' : '不空',
            '评分' + useGodPick.score,
            '综合' + useGodPick.pickScore,
          ].filter(Boolean).join('·')
          : ''
        const useGodText = !useGod ? t('result.useGodGeneral')
          : useGodRows.length
            ? (useGodPick ? tr(t, 'result.useGodPick', { pos: useGodPick.position }) + '（' + useGodPickNote + '）；' : '') +
              useGodRows.map(row => tr(t, 'result.useGodRow', { pos: row.position, relative: row.relative, score: row.score })).join('；')
            : useGodFu.length
              ? (useGodFuPick ? '取伏神第' + useGodFuPick.position + '爻（' + useGodFuPick.ganZhi + '）；' : '') +
                useGodFu.map(item => tr(t, 'result.useGodFu', { relative: item.relative, gz: item.ganZhi, pos: item.position })).join('；')
              : t('result.useGodNone')
        const astroDate = reading.timestamp ? new Date(reading.timestamp) : new Date(reading.createdAt || Date.now())
        const astro = astronomyFor(astroDate, settings.longitude, settings.trueSolar, settings.latitude, settings.utcOffset)
        const nextJieOrder = astro.nextTerm ? JIE_INDICES.indexOf(astro.nextTerm.index) : -1
        const nextJieBranch = nextJieOrder >= 0 ? JIE_BRANCHES[nextJieOrder] : ''
        const hoursToNextTerm = astro.nextTerm ? (astro.nextTerm.time - astroDate) / 3600000 : Infinity
        const movingRow = six && view.changing.length ? six.rows.find(row => row.moving) : null
        const timingList = timingForecast(astroDate, { six, useGod, useGodPick: useGodFocus })
        const movingKey = view.changing.join(',')
        const matchingCorrections = corrections.filter(item => {
          if (item.hexagram && item.hexagram !== primary.name) return false
          if (item.category && item.category !== (reading.category || 'general')) return false
          if (item.moving && movingKey && item.moving !== movingKey) return false
          return true
        })
        const smallAi = smallAiVerdict({
          view, interpretation, useGodPick: useGodFocus, timingList,
          corrections: matchingCorrections, category: categoryInfo, t,
        })
        const ruleMatches = findRuleMatches(reading.question, primary.name, t(categoryInfo.key))
        const submitFollowUp = async text => {
          const question = String(text == null ? followUp : text).trim()
          if (!question) return
          setFollowUp(question)
          const tokens = question.replace(/[？?，。,.！!]/g, ' ').split(/\s+/).filter(token => token.length >= 2)
          const cached = qaEntries
            .filter(entry => entry.hexagram === primary.name && entry.category === (reading.category || 'general'))
            .map(entry => ({
              entry,
              score: tokens.filter(token => entry.question.includes(token) || entry.answer.includes(token)).length,
            }))
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)[0]
          if (cached) {
            setQaEntries(previous => previous.map(entry =>
              entry.id === cached.entry.id ? { ...entry, hits: (entry.hits || 0) + 1 } : entry))
            setFollowUpAnswer({
              headline: '问答库命中：' + cached.entry.question,
              points: [cached.entry.answer],
              advice: '来源：' + (cached.entry.source || '本机 AI 问答库') + '；缓存答案仍需结合当前卦核对。',
              disclaimer: '缓存答案只作参考。',
            })
            return
          }
          let result = answerFollowUp(question, {
            view, interpretation, useGodPick: useGodFocus, timingList,
            corrections: matchingCorrections, category: categoryInfo, t,
          })
          if (navigator.onLine !== false && (settings.searchEndpoint || (settings.aiEndpoint && settings.aiKey))) {
            setQaStatus(t('result.followUpOnline'))
            try {
              const online = await onlineFollowUpAnswer(question)
              if (online) result = online
            } catch {
              // keep local answer
            }
          }
          setQaStatus('')
          if (!result) return
          setFollowUpAnswer(result)
          if (settings.qaAutoSave) {
            const answerText = (result.points || []).join(' ')
            setQaEntries(previous => {
              const filtered = previous.filter(entry =>
                !(entry.hexagram === primary.name &&
                  entry.category === (reading.category || 'general') &&
                  entry.question === question))
              return [{
                id: 'qa-' + Date.now().toString(36),
                question,
                answer: answerText,
                source: result.source || '本地小 AI',
                hexagram: primary.name,
                category: reading.category || 'general',
                hits: 0,
                createdAt: Date.now(),
              }, ...filtered].slice(0, 300)
            })
          }
        }
        const categoryId = reading.category || 'general'
        const caseMatches = CASE_LIBRARY
          .map(item => ({
            item,
            score: (item.hexagram === primary.name ? 4 : 0) +
              (item.changed === view.changed.name ? 2 : 0) +
              (item.category === categoryId ? 1 : 0),
          }))
          .filter(entry => entry.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 3)
        const casePoints = [
          '用神：' + (useGod
            ? useGod + (useGodPick ? '，取第' + useGodPick.position + '爻（评分' + useGodPick.score + '）' : '，用神不上卦')
            : '以世爻与卦辞为主'),
          '动爻：' + (view.changing.length
            ? view.changing.map(position => lineLabel(primary.lines, position)).join('、') + '；动爻所主之事先动，静爻所主之事后应。'
            : '无动爻，事态偏静，以世应与日月生克为主。'),
          '体用：' + interpretation.bodyUseNote,
          '应期：' + (timingList.length
            ? formatDate(timingList[0].date) + ' ' + timingList[0].gz + '（' + t('result.timing' + timingList[0].tier[0].toUpperCase() + timingList[0].tier.slice(1)) + '）'
            : '未来 120 天无强信号，宜守时待机。'),
        ]
        if (caseMatches.length) {
          casePoints.push('古例：' + caseMatches.map(entry => entry.item.title + '（' + entry.item.outcome + '）').join('；'))
        }
        const watchPoints = timingList.length
          ? [
            '主应日前后 1–2 天，看是否出现“' + timingList[0].events[0] + '”的动静。',
            '看用神爻是否被冲、合、填实；空亡填实往往是落地信号。',
            '若主应无动静，按次应顺延；不要在同一天反复起卦。',
          ]
          : [
            '先观察用神爻的旺衰与动静，等下一个值日或冲合之日。',
            '无强应期时，不宜强求日期；以事象是否启动为准。',
          ]
        const movingLabels = view.changing.map(position => lineLabel(reading.lines, position))
        const movingBadge = view.changing.length === 0
          ? t('result.noMoving')
          : view.changing.length === 1
            ? tr(t, 'result.movingAt', { n: view.changing[0] })
            : tr(t, 'result.movingLines', { lines: movingLabels.join('、') })
        const exportSixChart = (asPdf = false) => {
          if (!six) return
          try {
            const canvas = document.createElement('canvas')
            canvas.width = 1400
            canvas.height = 900
            const ctx = canvas.getContext('2d')
            if (!ctx) return
            ctx.fillStyle = '#f7f1e6'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.textBaseline = 'middle'
            ctx.fillStyle = '#2a2117'
            ctx.font = '600 42px "Songti SC","STSong","SimSun",serif'
            ctx.fillText(primary.name + ' → ' + view.changed.name, 60, 62)
            ctx.font = '400 22px "PingFang SC","Microsoft YaHei",sans-serif'
            ctx.fillStyle = '#8f8069'
            ctx.fillText((reading.question || '六爻排盘') + ' · ' + formatDate(new Date(reading.createdAt || Date.now())), 60, 108)
            const columns = [
              ['六亲', 80], ['纳甲', 100], ['六神', 80], ['世应', 80], ['阴阳', 70],
              ['月/日', 90], ['空', 70], ['分', 60], ['神煞', 150], ['长生', 80], ['动', 70], ['变', 130],
            ]
            let x = 55
            ctx.font = '500 21px "PingFang SC","Microsoft YaHei",sans-serif'
            ctx.fillStyle = '#7a6a55'
            columns.forEach(([label, width]) => {
              ctx.fillText(label, x, 168)
              x += width
            })
            ctx.strokeStyle = '#cbbda6'
            ctx.beginPath()
            ctx.moveTo(55, 190)
            ctx.lineTo(1345, 190)
            ctx.stroke()
            six.rows.slice().reverse().forEach((row, index) => {
              const y = 238 + index * 92
              if (row.moving) {
                ctx.fillStyle = 'rgba(156,106,50,0.08)'
                ctx.fillRect(50, y - 34, 1300, 68)
              }
              const values = [
                row.relative, row.ganZhi, row.spirit,
                row.shi ? '世' : row.ying ? '应' : '',
                row.bit ? '阳' : '阴',
                row.monthState + '/' + row.dayState,
                row.voidState || '—',
                String(row.score),
                row.shensha.join('·') || '—',
                row.stage || '—',
                row.moving ? '动' : '静',
                (row.changedRelative || '—') + (row.changedTransform ? ' ' + row.changedTransform : ''),
              ]
              x = 55
              ctx.fillStyle = row.moving ? '#8a4f22' : '#2a2117'
              ctx.font = (row.moving ? '600 ' : '400 ') + '21px "PingFang SC","Microsoft YaHei",sans-serif'
              values.forEach((value, columnIndex) => {
                ctx.fillText(String(value).slice(0, 12), x, y)
                x += columns[columnIndex][1]
              })
            })
            ctx.fillStyle = '#9c8f7b'
            ctx.font = '400 17px "PingFang SC","Microsoft YaHei",sans-serif'
            ctx.fillText('观象起卦 · OFFLINE · ' + new Date().toLocaleDateString(), 55, 852)
            if (asPdf) {
              downloadBlob(canvasToPdfBlob(canvas), 'qigua-six-' + primary.name + '.pdf')
              setToast(t('result.pdfSaved'))
              return
            }
            canvas.toBlob(blob => {
              if (!blob) return
              downloadBlob(blob, 'qigua-six-' + primary.name + '.png')
              setToast(t('result.sixSaved'))
            }, 'image/png')
          } catch {
            setToast(t('result.shareFailed'))
          }
        }

        const deepReport = reportOpen ? [
          '《本案深度报告（离线）》',
          '问题：' + (reading.question || '未填写'),
          '分类：' + t(categoryInfo.key),
          '起卦：' + formatDateTime(astroDate),
          '',
          '一、事实层',
          '本卦：' + view.primary.name + '（' + interpretation.primary.key + '）',
          '互卦：' + view.nuclear.name + '（' + interpretation.nuclear.key + '）',
          '变卦：' + view.changed.name + '（' + interpretation.changed.key + '）',
          '四柱：' + astro.pillars.year + ' ' + astro.pillars.month + ' ' + astro.pillars.day + ' ' + astro.pillars.hour + '；月建 ' + astro.monthBranch,
          '农历：' + (astro.lunar ? astro.lunar.year + '年 ' + astro.lunar.monthName + astro.lunar.dayName : '—'),
          '动爻：' + (view.changing.length ? view.changing.map(position => lineLabel(reading.lines, position)).join('、') : '无'),
          '用神：' + (useGod || '世爻') + (useGodPick ? '，取第' + useGodPick.position + '爻（评分' + useGodPick.score + '，综合' + useGodPick.pickScore + '）' : ''),
          '体用：' + interpretation.bodyUseNote,
          '',
          '二、用神与旺衰',
          useGodRows.length
            ? useGodRows.map(row => '第' + row.position + '爻 ' + row.ganZhi + '：月' + row.monthState + ' 日' + row.dayState +
              (row.voidState ? ' 空' + row.voidState : ' 不空') + ' 评分' + row.score).join('\n')
            : (useGodFu.length ? useGodFu.map(item => '伏神 ' + item.relative + ' ' + item.ganZhi + ' 第' + item.position + '爻').join('\n') : '用神不上卦，以世爻与卦辞为主'),
          '',
          '三、动变与六亲',
          view.changing.length
            ? six.rows.filter(row => row.moving).map(row => '第' + row.position + '爻 ' + row.relative + ' ' + row.ganZhi +
              ' 动，变' + (row.changedRelative || '—') + (row.changedTransform ? '（' + row.changedTransform + '）' : '')).join('\n')
            : '无动爻，事态偏静。',
          '',
          '四、应期主次',
          timingList.length
            ? timingList.map(item => formatDate(item.date) + ' ' + item.gz + '【' + t('result.timing' + item.tier[0].toUpperCase() + item.tier.slice(1)) + '】应：' + item.events.join('；') + '；依据：' + item.reasons.join('；')).join('\n')
            : '未来 120 天无强应期，宜守时待机。',
          '',
          '五、古例参照',
          caseMatches.length
            ? caseMatches.map(entry => entry.item.title + '：' + entry.item.analysis + ' 验：' + entry.item.outcome + ' 法：' + entry.item.lesson).join('\n')
            : '暂无高度相似古例。',
          '',
          '六、个体推断',
          '综合分 ' + interpretation.overallScore + '。' + interpretation.conclusion,
          '此事的关键在' + (useGod || '世爻') + '；' + (useGodPick ? '第' + useGodPick.position + '爻' + (useGodPick.void ? '逢空，需待填实/冲空' : '不空，可直接观察其动静') + '。' : '用神不上卦，先看世应与卦辞。'),
          '宜：' + interpretation.finalParts.do,
          '防：' + interpretation.finalParts.guard,
          '',
          '七、验证与边界',
          watchPoints.join('\n'),
          '术数判断只作整理思路与验证假设，不替代医疗、法律、投资等专业意见。',
        ].join('\n') : ''

        const runAiAnalysis = async () => {
          setAiText('')
          setAiError('')
          if (!settings.aiEndpoint || !settings.aiKey) {
            setAiError(t('settings.aiNoConfig'))
            return
          }
          if (navigator.onLine === false) {
            setAiError(t('settings.aiNoConfig'))
            return
          }
          setAiLoading(true)
          try {
            const table = six ? six.rows.map(row =>
              `第${row.position}爻 ${row.ganZhi} ${row.relative} ${row.shi ? '世' : row.ying ? '应' : ''} ${row.moving ? '动' : '静'} 月${row.monthState} 日${row.dayState} 空${row.voidState || '否'} 分${row.score}`,
            ).join('\n') : '（六爻表不可用）'
            const prompt = [
              '你是严谨的易学分析助手。请针对下面这一个具体个案做个体化分析，不要套模板，不要宿命化。',
              '要求：',
              '1. 先列“事实层”：本卦、互卦、变卦、动爻、用神、体用、旺衰、空破。',
              '2. 再列“推断层”：这件事最可能怎么发展，主次分明。',
              '3. 应期按“主应/次应/参考”分层，并说明依据。',
              '4. 给出 2–4 个可验证的观察点，以及到什么日期/现象应回来复盘。',
              '5. 明确区分“确定、较可能、不确定”，不要编造卦辞或古例。',
              '',
              `问题：${reading.question || '未填写'}`,
              `分类：${t(categoryInfo.key)}`,
              `起卦时间：${formatDateTime(astroDate)}`,
              `本卦：${view.primary.name}（${interpretation.primary.key}）`,
              `互卦：${view.nuclear.name}（${interpretation.nuclear.key}）`,
              `变卦：${view.changed.name}（${interpretation.changed.key}）`,
              `用神：${useGod || '世爻'}；${useGodPick ? '取第' + useGodPick.position + '爻，评分' + useGodPick.score : '用神不上卦或取世爻'}`,
              `体用：${interpretation.bodyUseNote}`,
              `卦辞：${cleanJudgement(view.primary, isEnglish)}`,
              `动爻：${view.changing.length ? view.changing.map(position => lineLabel(reading.lines, position) + '：' + lineText(primary, position, isEnglish)).join('；') : '无'}`,
              '',
              '六爻表：',
              table,
              '',
              '应期候选：',
              timingList.length ? timingList.map(item => `${formatDate(item.date)} ${item.gz} ${item.tier} 应：${item.events.join('；')} 依据：${item.reasons.join('；')}`).join('\n') : '无强应期',
              '',
              '相似古例（只作参照）：',
              caseMatches.length ? caseMatches.map(entry => `${entry.item.title}｜${entry.item.question}｜${entry.item.analysis}｜验：${entry.item.outcome}｜法：${entry.item.lesson}`).join('\n') : '无',
              '',
              '请用中文回答，控制在 1200 字以内，结构清晰。',
            ].join('\n')
            const endpoint = settings.aiEndpoint.replace(/\/$/, '')
            const url = endpoint.endsWith('/chat/completions') ? endpoint : endpoint + '/chat/completions'
            const response = await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + settings.aiKey,
              },
              body: JSON.stringify({
                model: settings.aiModel || 'deepseek-chat',
                temperature: 0.4,
                messages: [{ role: 'user', content: prompt }],
              }),
            })
            if (!response.ok) throw new Error('HTTP ' + response.status)
            const data = await response.json()
            const content = data && data.choices && data.choices[0] && data.choices[0].message
              ? data.choices[0].message.content
              : ''
            if (!content) throw new Error('empty response')
            setAiText(content)
          } catch (reason) {
            setAiError(tr(t, 'result.aiFailed', { msg: reason && reason.message ? reason.message : String(reason) }))
          } finally {
            setAiLoading(false)
          }
        }

        const runCaseSearch = async () => {
          setSearchError('')
          setSearchResults([])
          if (!settings.searchEndpoint) {
            setSearchError(t('result.searchNoConfig'))
            return
          }
          setSearchLoading(true)
          try {
            const queries = buildSearchQueries(view.primary.name, view.changed.name, reading.question, t(categoryInfo.key))
            const endpoint = settings.searchEndpoint.replace(/\/$/, '')
            const headers = { Accept: 'application/json' }
            if (settings.searchKey) headers['X-API-Key'] = settings.searchKey
            const seen = new Set()
            const results = []
            let lastError = ''
            for (const query of queries) {
              try {
                const url = endpoint + (endpoint.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query) + '&format=json'
                const response = await fetch(url, { headers })
                if (!response.ok) throw new Error('HTTP ' + response.status)
                const data = await response.json()
                const raw = Array.isArray(data) ? data : (data.results || data.items || data.organic || [])
                raw.forEach(item => {
                  const url = item.url || item.link || item.href || ''
                  if (!url || seen.has(url) || results.length >= 24) return
                  seen.add(url)
                  results.push({
                    title: item.title || item.name || item.link || '结果',
                    url,
                    content: item.content || item.snippet || item.description || '',
                    query,
                  })
                })
              } catch (reason) {
                lastError = reason && reason.message ? reason.message : String(reason)
              }
            }
            if (!results.length) setSearchError(lastError ? tr(t, 'result.searchFailed', { msg: lastError }) : t('result.searchNoResults'))
            else setSearchResults(results)
          } catch (reason) {
            setSearchError(tr(t, 'result.searchFailed', { msg: reason && reason.message ? reason.message : String(reason) }))
          } finally {
            setSearchLoading(false)
          }
        }

        const autoBuildQa = async () => {
          if (qaStatus === t('result.qaBuilding')) return
          setQaStatus(t('result.qaBuilding'))
          const rounds = threeRoundQuestions(primary.name, view.changed.name, t(categoryInfo.key))
          const questions = rounds.map(item => item.question)
          let snippets = ''
          let batch = {}
          try {
            if (settings.searchEndpoint) {
              const endpoint = settings.searchEndpoint.replace(/\/$/, '')
              const headers = { Accept: 'application/json' }
              if (settings.searchKey) headers['X-API-Key'] = settings.searchKey
              const queries = buildSearchQueries(primary.name, view.changed.name, reading.question, t(categoryInfo.key)).slice(0, 3)
              const pieces = []
              for (const query of queries) {
                try {
                  const url = endpoint + (endpoint.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query) + '&format=json'
                  const response = await fetch(url, { headers })
                  if (!response.ok) continue
                  const data = await response.json()
                  const raw = Array.isArray(data) ? data : (data.results || data.items || data.organic || [])
                  raw.slice(0, 2).forEach(item => {
                    pieces.push((item.title || '') + '：' + (item.content || item.snippet || ''))
                  })
                } catch {
                  // continue with other queries
                }
              }
              snippets = [...new Set(pieces)].slice(0, 8).join('\n')
            }
            if (settings.aiEndpoint && settings.aiKey) {
              const endpoint = settings.aiEndpoint.replace(/\/$/, '')
              const aiUrl = endpoint.endsWith('/chat/completions') ? endpoint : endpoint + '/chat/completions'
              const prompt = [
                '你是严谨的易学分析助手。围绕下面这个具体卦，分三轮各3个用户最可能问的问题，并给出简洁回答。',
                '本卦：' + primary.name + '，变卦：' + view.changed.name + '，方向：' + t(categoryInfo.key),
                '用神：' + (useGod || '世爻') + '；体用：' + interpretation.bodyUseNote,
                '应期：' + (timingList[0] ? formatDate(timingList[0].date) + ' ' + timingList[0].gz : '无强应期'),
                snippets ? '联网检索摘要：\n' + snippets : '',
                '请只返回 JSON 数组：[{"round":1,"question":"...","answer":"..."}, ...]，共9条，答案每条80字以内，不要宿命化。',
              ].filter(Boolean).join('\n')
              const response = await fetch(aiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + settings.aiKey },
                body: JSON.stringify({ model: settings.aiModel || 'deepseek-chat', temperature: 0.3, messages: [{ role: 'user', content: prompt }] }),
              })
              if (response.ok) {
                const data = await response.json()
                const content = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : ''
                const match = content.match(/\[[\s\S]*\]/)
                if (match) {
                  JSON.parse(match[0]).forEach(item => {
                    if (item && item.question && item.answer) batch[item.question] = item.answer
                  })
                }
              }
            }
          } catch {
            // fall back to local answers
          }
          const built = rounds.map((item, index) => {
            let answer = batch[item.question] || ''
            let source = answer ? '联网 AI' : '本地小 AI'
            if (!answer) {
              const local = answerFollowUp(item.question, {
                view, interpretation, useGodPick: useGodFocus, timingList,
                corrections: matchingCorrections, category: categoryInfo, t,
              })
              answer = local ? local.headline + ' ' + local.points.join(' ') + ' ' + local.advice : ''
              if (snippets && index === 0) source = '联网检索 + 本地'
            }
            return {
              id: 'qa-' + Date.now().toString(36) + '-' + index,
              question: item.question,
              answer,
              source,
              round: item.round,
              hexagram: primary.name,
              category: reading.category || 'general',
              createdAt: Date.now(),
            }
          }).filter(item => item.answer)
          setQaEntries(previous => [...built, ...previous].slice(0, 300))
          setQaStatus(built.length ? tr(t, 'result.qaBuilt', { n: built.length }) : t('result.qaFailed'))
        }

        const onlineFollowUpAnswer = async question => {
          let snippets = ''
          let searchSource = ''
          if (settings.searchEndpoint) {
            const endpoint = settings.searchEndpoint.replace(/\/$/, '')
            const url = endpoint + (endpoint.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(question) + '&format=json'
            const headers = { Accept: 'application/json' }
            if (settings.searchKey) headers['X-API-Key'] = settings.searchKey
            const response = await fetch(url, { headers })
            if (response.ok) {
              const data = await response.json()
              const raw = Array.isArray(data) ? data : (data.results || data.items || data.organic || [])
              snippets = raw.slice(0, 3).map(item => (item.title || '') + '：' + (item.content || item.snippet || '')).join('\n')
              if (snippets) searchSource = '联网检索'
            }
          }
          if (settings.aiEndpoint && settings.aiKey) {
            const endpoint = settings.aiEndpoint.replace(/\/$/, '')
            const aiUrl = endpoint.endsWith('/chat/completions') ? endpoint : endpoint + '/chat/completions'
            const prompt = [
              '请回答这个具体易学追问，简洁、可验证，不要宿命化：' + question,
              '本卦：' + view.primary.name + '；变卦：' + view.changed.name + '；方向：' + t(categoryInfo.key),
              '用神：' + (useGod || '世爻') + (useGodFocus ? '，第' + useGodFocus.position + '爻' : ''),
              '体用：' + interpretation.bodyUseNote,
              '应期：' + (timingList[0] ? formatDate(timingList[0].date) + ' ' + timingList[0].gz : '无强应期'),
              snippets ? '联网检索摘要：\n' + snippets : '',
              '输出 150 字以内，先给结论，再给依据；明确哪些是推断。',
            ].filter(Boolean).join('\n')
            const response = await fetch(aiUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + settings.aiKey },
              body: JSON.stringify({ model: settings.aiModel || 'deepseek-chat', temperature: 0.3, messages: [{ role: 'user', content: prompt }] }),
            })
            if (response.ok) {
              const data = await response.json()
              const content = data && data.choices && data.choices[0] && data.choices[0].message
                ? data.choices[0].message.content : ''
              if (content) {
                return {
                  headline: '联网 AI 回答',
                  points: [content],
                  advice: '把这条回答当作假设，到应期再核对。',
                  disclaimer: '模型回答可能有误，需自行核对；不替代专业意见。',
                  source: '联网 AI',
                }
              }
            }
          }
          if (snippets) {
            return {
              headline: '联网检索摘要',
              points: snippets.split('\n').slice(0, 3),
              advice: '摘要只作线索，需打开原文核对。',
              disclaimer: '外部内容未经核实。',
              source: searchSource,
            }
          }
          return null
        }

        const section = (number, title, ...content) => h('section', { className: 'qg-section', key: number, 'data-section': number },
          h('div', { className: 'qg-sectionHead' },
            h('span', { className: 'qg-secNo' }, String(number).padStart(2, '0')),
            h('h3', null, title),
          ),
          content.map((child, index) => h(React.Fragment, { key: 'sec-' + number + '-' + index }, child)),
        )
        result = h('div', { className: 'qg-panel' },
          h('div', { className: 'qg-hero' },
            h('div', { className: 'qg-figure' },
              h('div', { className: 'qg-triTag' }, h('span', null, t('form.role2')), h('b', null, view.upper.name + ' ' + view.upper.symbol)),
              h(HexLines, { lines: primary.pattern, moving: view.changing }),
              h('div', { className: 'qg-triTag' }, h('span', null, t('form.role1')), h('b', null, view.lower.name + ' ' + view.lower.symbol)),
            ),
            h('div', { className: 'qg-heroText' },
              h('div', { className: 'qg-kicker' }, t('result.primary') + ' · ' + tr(t, 'result.hexNo', { n: primary.n })),
              h('h2', { className: 'qg-hexName' }, primary.name, h('span', { className: 'sym' }, primary.symbol)),
              h('div', { className: 'qg-pinyin' }, primary.pinyin),
              h('p', { className: 'qg-judge' }, cleanJudgement(primary, isEnglish)),
              h('div', { className: 'qg-badges' },
                h('span', { className: 'qg-badge' }, t('result.body') + ' ' + view.body.name + ' · ' + view.body.element),
                h('span', { className: 'qg-badge' }, t('result.use') + ' ' + view.use.name + ' · ' + view.use.element),
                h('span', { className: 'qg-badge' }, movingBadge),
                h('span', { className: 'qg-badge' }, interpretation.categoryLabel),
                h('span', { className: 'qg-badge tone-' + view.tone }, t('result.bodyUse') + ' · ' + t(toneKey)),
              ),
              reading.question
                ? h('p', { className: 'qg-question' }, h('b', null, t('result.questionLabel')), ' · ' + reading.question)
                : null,
              h('div', { className: 'qg-actions' },
                h('button', { type: 'button', className: 'qg-secondary', onClick: copy }, t('result.copy')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: shareImage }, t('result.share')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => exportWallpaper('paper') }, t('result.wallpaperPaper')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => exportWallpaper('ink') }, t('result.wallpaperInk')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => exportWallpaper('night') }, t('result.wallpaperNight')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => exportWallpaper('paper', true) }, t('result.pdf')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: openQr }, t('result.qr')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: saveUserCase }, t('result.userCase')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => { void runAiAnalysis() } }, t('result.aiAnalyze')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => setReportOpen(value => !value) }, t('result.deepReport')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: speak }, t('result.speak')),
                h('button', {
                  type: 'button',
                  className: 'qg-secondary',
                  onClick: () => { window.print() },
                }, t('result.print')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: reset }, t('result.reset')),
                toast ? h('span', { className: 'qg-toast', role: 'status' }, toast) : null,
              ),
            ),
          ),

          h('div', { className: 'qg-miniRow' },
            h(MiniHex, { kicker: t('result.nuclear'), hexagram: view.nuclear, t, en: isEnglish }),
            h(MiniHex, { kicker: t('result.changed'), hexagram: view.changed, t, en: isEnglish }),
          ),

          h('div', { className: 'qg-relatedRow' },
            h('span', { className: 'qg-relTag' }, t('result.opposite')), h('span', null, view.opposite.name + ' ' + view.opposite.symbol),
            h('span', { className: 'qg-relTag' }, t('result.reversed')), h('span', null, view.reversed.name + ' ' + view.reversed.symbol),
            h('span', { className: 'qg-relTag' }, t('result.swapped')), h('span', null, view.swapped.name + ' ' + view.swapped.symbol),
          ),

          h('div', { className: 'qg-timeline' },
            [
              ['primary', t('result.primary'), view.primary],
              ['nuclear', t('result.nuclear'), view.nuclear],
              ['changed', t('result.changed'), view.changed],
            ].map(([key, label, hexagram], index) => h(React.Fragment, { key },
              index ? h('span', { className: 'qg-timelineArrow' }, '→') : null,
              h('div', { className: 'qg-timelineStage ' + key },
                h('span', null, label),
                h('strong', null, hexagram.name),
              ),
            )),
          ),

          section(17, t('result.verifyTitle'),
            h('p', { className: 'qg-note' }, t('result.verifyHint')),
            h('div', { className: 'qg-verifyRow' },
              ['pending', 'hit', 'partial', 'miss'].map(id => h('button', {
                type: 'button',
                key: id,
                className: 'qg-verifyBtn' + ((reading.outcome || 'pending') === id ? ' active ' + id : ''),
                onClick: () => markOutcome(reading.id, id),
              }, t('records.outcome' + id[0].toUpperCase() + id.slice(1)))),
            ),
          ),

          section(1, t('result.reading'),
            h('p', { className: 'qg-readingLead' },
              h('b', null, interpretation.primary.key),
              interpretation.primary.summary,
            ),
            h('div', { className: 'qg-stageList' },
              interpretation.stages.map(stage => h('div', { className: 'qg-stage', key: stage.label },
                h('span', null, stage.label),
                h('strong', null, stage.key),
                h('p', null, stage.summary),
              )),
            ),
            h('div', { className: 'qg-readingGrid' },
              h('div', { className: 'qg-readingNote' },
                h('span', null,
                  t('result.position'),
                  h('em', {
                    className: 'qg-lineToneBadge',
                    'data-tone': interpretation.lineTone,
                    style: { fontStyle: 'normal' },
                  }, t('result.lineTone') + ' · ' + t('result.lineTone.' + interpretation.lineTone)),
                ),
                h('p', null, interpretation.lineNote),
              ),
              h('div', { className: 'qg-readingNote' },
                h('span', null, t('result.bodyUse')),
                h('p', null, interpretation.bodyUseNote),
              ),
            ),
            h('p', { className: 'qg-conclusion' },
              h('b', null,
                t('result.conclusion') + ' · ' + t('result.combined') + ' ' +
                t('result.tone.' + interpretation.combined) + t('punct.colon'),
              ),
              interpretation.conclusion,
            ),
            h('div', { className: 'qg-doAvoid' },
              h('div', { className: 'qg-do' },
                h('span', null, t('result.do')),
                h('p', null, interpretation.advice),
              ),
              h('div', { className: 'qg-guard' },
                h('span', null, t('result.guard')),
                h('p', null, interpretation.guard),
              ),
            ),
            h('p', { className: 'qg-categoryNote' },
              h('b', null, interpretation.categoryLabel + t('punct.colon')),
              interpretation.categoryAdvice,
            ),
            h('p', { className: 'qg-timing' },
              h('b', null, t('result.timing') + t('punct.colon')),
              interpretation.timing,
            ),
            h('p', { className: 'qg-timing' },
              h('b', null, t('result.seasonLabel') + t('punct.colon')),
              interpretation.seasonNote,
            ),
          ),

          section(2, t('result.derivation'),
            h('ul', { className: 'qg-derivList' }, derivations.map((item, index) => h('li', { key: index }, item))),
          ),

          section(3, t('result.judgement'),
            h('p', { className: 'qg-classic' }, cleanJudgement(primary, isEnglish)),
            h('p', { className: 'qg-tuan' }, cleanTuan(primary.tuan)),
            isEnglish && READINGS_EN[primary.name]
              ? h('p', { className: 'qg-tuanGist' },
                h('b', null, t('result.tuanGist') + t('punct.colon')),
                READINGS_EN[primary.name].summary + ' ' + t('result.tuanGistNote'))
              : null,
            COMMENTARY[primary.name] && COMMENTARY[primary.name].intro
              ? h('details', { className: 'qg-details' },
                h('summary', null, t('result.intro')),
                h('p', { className: 'qg-plain' }, COMMENTARY[primary.name].intro),
              )
              : null,
          ),

          section(4, t('result.moving'),
            view.changing.length > 0
              ? view.changing.map(position => h('div', { key: position, className: 'qg-movingBlock' },
                h('p', { className: 'qg-movingQuote' }, lineText(primary, position, isEnglish)),
                COMMENTARY[primary.name]
                  ? h('details', { className: 'qg-details' },
                    h('summary', null, t('result.xiang') + ' · ' + t('result.plain')),
                    COMMENTARY[primary.name].xiang[position - 1]
                      ? h('p', { className: 'qg-xiang' }, COMMENTARY[primary.name].xiang[position - 1])
                      : null,
                    COMMENTARY[primary.name].comments[position - 1]
                      ? h('p', { className: 'qg-plain' }, COMMENTARY[primary.name].comments[position - 1])
                      : null,
                  )
                  : null,
              ))
              : h('p', { className: 'qg-movingQuote' }, t('result.noMoving')),
            h('p', { className: 'qg-note' }, interpretation.lineNote + ' · ' + interpretation.ruleText),
            view.hasMoving ? h('p', { className: 'qg-note' }, bodyUseLine) : null,
          ),

          section(5, t('result.changed'),
            h('p', { className: 'qg-classic' }, cleanJudgement(view.changed, isEnglish)),
            h('p', { className: 'qg-tuan' }, cleanTuan(view.changed.tuan)),
          ),

          section(6, t('result.bodyUse'),
            h('div', { className: 'qg-bodyGrid' },
              h('div', { className: 'qg-bodyCell' },
                h('span', null, t('result.body')),
                h('strong', null, view.body.name), h('em', null, view.body.element),
              ),
              h('div', { className: 'qg-bodyCell' },
                h('span', null, t('result.use')),
                h('strong', null, view.use.name), h('em', null, view.use.element),
              ),
              h('div', { className: 'qg-bodyCell' },
                h('span', null, t('result.changedUse')),
                h('strong', null, view.changedUse.name), h('em', null, view.changedUse.element),
              ),
            ),
            h('div', { className: 'qg-rel' },
              h('div', { className: 'qg-relRow' },
                h('span', { className: 'qg-relTag' }, t('result.relation')),
                h('span', null, t(REL_KEY[view.relation])),
              ),
              h('div', { className: 'qg-relRow' },
                h('span', { className: 'qg-relTag' }, t('result.changedRelation')),
                h('span', null, t(REL_KEY[view.changedRelation])),
              ),
            ),
            h('p', { className: 'qg-advice' }, h('b', null, t('result.advice') + ' · ' + t(toneKey) + t('punct.colon')), ' ', t(ADVICE_KEY[view.tone])),
          ),

          section(7, t('result.image'),
            h('div', { className: 'qg-imageGrid' },
              [view.upper, view.lower].map(trigram => h('div', { className: 'qg-triCard', key: trigram.n },
                h('div', { className: 'qg-triCardHead' },
                  h('span', { className: 'qg-triSymbol' }, trigram.symbol),
                  h('strong', null, trigram.name),
                  h('span', { className: 'qg-triTagText' }, trigram.nature),
                ),
                h('p', null, trigram.nature + ' · ' + trigram.element + ' · ' + trigram.family),
                h('p', null, trigram.body + ' · ' + trigram.animal + ' · ' + trigram.direction + ' · ' + trigram.season),
              )),
            ),
          ),

          six ? section(8, t('result.liuyao'),
            h('p', { className: 'qg-note' },
              t('result.palace') + t('punct.colon') + six.palace.palace + ' · ' + six.palace.element + ' · ' + six.palace.generation +
              '　' + t('result.day') + t('punct.colon') + six.dayGZ +
              '　' + t('result.xunKong') + t('punct.colon') + six.kong.join('')),
            h('div', { className: 'qg-sixWrap' },
              h('table', { className: 'qg-sixTable' },
                h('thead', null, h('tr', null,
                  [t('result.relative'), t('result.najia'), t('result.sixSpirit'),
                    t('result.shi') + '/' + t('result.ying'), t('result.yin') + '/' + t('result.yang'),
                    t('result.monthDay'), t('result.void'), t('result.score'), t('result.shensha'),
                    t('result.stage'), t('result.movingShort'), t('result.changedRelative')]
                    .map((label, index) => h('th', { key: index }, label)),
                )),
                h('tbody', null, six.rows.slice().reverse().map(row => h('tr', {
                  key: row.position,
                  className: row.moving ? 'moving' : '',
                },
                  h('td', null, row.relative),
                  h('td', null, row.ganZhi),
                  h('td', null, row.spirit),
                  h('td', null, row.shi ? t('result.shi') : row.ying ? t('result.ying') : ''),
                  h('td', null, row.bit ? t('result.yang') : t('result.yin')),
                  h('td', null, row.monthState + '/' + row.dayState),
                  h('td', null, row.voidState || ''),
                  h('td', null, String(row.score)),
                  h('td', null, filterShensha(row.shensha, settings.shenshaMode).join('·') || '—'),
                  h('td', null, row.stage || '—'),
                  h('td', null, row.moving ? t('result.movingShort') : t('result.staticShort')),
                  h('td', null, (row.changedRelative || '—') + (row.changedTransform ? ' · ' + row.changedTransform : '')),
                ))),
              ),
            ),
            h('details', { className: 'qg-sixDetails' },
              h('summary', null, '每爻评分依据'),
              six.rows.slice().reverse().map(row => h('details', { className: 'qg-sixDetail', key: row.position },
                h('summary', null, '第' + row.position + '爻 ' + row.relative + ' · ' + row.ganZhi + ' · 评分 ' + row.score),
                h('p', null,
                  '月建' + row.monthState + '；日辰' + row.dayState +
                  (row.monthClash ? '；月破' : '') + (row.dayClash ? '；日破' : '') +
                  (row.monthCombine ? '；月合' : '') + (row.dayCombine ? '；日合' : '') +
                  (row.voidState ? '；旬空' + row.voidState : '；不空') +
                  (row.changedTransform ? '；动化' + row.changedTransform : '') +
                  (row.shensha.length ? '；神煞' + row.shensha.join('、') : '') +
                  (row.stage ? '；' + row.stage : '') + '。'),
              )),
            ),
            h('details', { className: 'qg-sixDetails' },
              h('summary', null, '神煞说明'),
              [...new Set(six.rows.flatMap(row => row.shensha))].map(name =>
                h('p', { className: 'qg-sixDetail', key: name }, h('b', null, name + '：'), SHENSHA_INFO[name] || '')),
            ),
            h('div', { className: 'qg-actions' },
              h('button', { type: 'button', className: 'qg-secondary', onClick: () => exportSixChart(false) }, t('result.exportSix')),
              h('button', { type: 'button', className: 'qg-secondary', onClick: () => exportSixChart(true) }, t('result.exportSixPdf')),
            ),
            h('p', { className: 'qg-note' },
              t('result.triad') + t('punct.colon') + (six.triad || t('result.noneText')) +
              '　' + t('result.sixHe') + t('punct.colon') + (six.sixPairs.join('、') || t('result.noneText')) +
              '　' + t('result.monthBreak') + t('punct.colon') +
              (six.monthBreaks.length ? six.monthBreaks.join('、') : t('result.noneText')) +
              '　' + t('result.dayBreak') + t('punct.colon') +
              (six.dayBreaks.length ? six.dayBreaks.join('、') : t('result.noneText'))),
            h('p', { className: 'qg-note' },
              t('result.fuShen') + t('punct.colon') +
              (six.fuShen.length
                ? six.fuShen.map(item => item.relative + ' ' + item.ganZhi + '（' + item.position + '）').join('，')
                : t('result.fuShenNone'))),
            h('p', { className: 'qg-note' }, tr(t, 'result.positionAnalysis', {
              proper: positions.proper.length ? positions.proper.join('、') : t('result.noneText'),
              center: positions.centers.length ? positions.centers.join('、') : t('result.noneText'),
              resonance: positions.responses.length ? positions.responses.join('、') : t('result.noneText'),
            })),
            h('p', { className: 'qg-note' }, t('result.liuyaoHint')),
          ) : null,

          section(9, t('result.astronomy'),
            h('div', { className: 'qg-astroGrid' },
              [['year', 'result.yearPillar'], ['month', 'result.monthPillar'], ['day', 'result.dayPillar'], ['hour', 'result.hourPillar']]
                .map(([key, label]) => h('div', { className: 'qg-astroCell', key },
                  h('span', null, t(label)),
                  h('strong', null, astro.pillars[key]),
                )),
            ),
            h('div', { className: 'qg-astroMeta' },
              h('span', null, t('result.currentTerm') + t('punct.colon') +
                (astro.currentTerm
                  ? tr(t, 'result.termLine', { name: TERM_NAMES[astro.currentTerm.index], time: formatDateTime(astro.currentTerm.time) })
                  : '—')),
              h('span', null, t('result.nextTerm') + t('punct.colon') +
                (astro.nextTerm
                  ? tr(t, 'result.termLine', { name: TERM_NAMES[astro.nextTerm.index], time: formatDateTime(astro.nextTerm.time) })
                  : '—')),
              h('span', null, t('result.monthBranch') + t('punct.colon') + astro.monthBranch),
              astro.lunar
                ? h('span', null, t('result.lunar') + t('punct.colon') +
                  astro.lunar.monthName + astro.lunar.dayName + '（' + astro.lunar.year + '）')
                : null,
              h('span', null, t('result.solarTime') + t('punct.colon') + formatDateTime(astro.solarDate)),
              h('span', null, tr(t, 'result.longitudeUsed', { n: settings.longitude })),
              h('span', null, tr(t, 'result.latitudeUsed', { n: settings.latitude })),
              astro.sun
                ? h('span', null, t('result.sunrise') + t('punct.colon') + astro.sun.sunrise +
                  '　' + t('result.sunset') + t('punct.colon') + astro.sun.sunset +
                  '　' + t('result.dayLength') + t('punct.colon') + astro.sun.dayLength + 'h')
                : null,
            ),
            h('p', { className: 'qg-note' }, t('result.astroHint')),
            hoursToNextTerm >= 0 && hoursToNextTerm <= 72 && nextJieBranch
              ? h('p', { className: 'qg-termAlert' }, tr(t, 'result.termAlert', {
                name: TERM_NAMES[astro.nextTerm.index],
                time: formatDateTime(astro.nextTerm.time),
                nextBranch: nextJieBranch,
              }))
              : null,
          ),

          section(10, t('result.timingCalendar'),
            h('p', { className: 'qg-note' }, t('result.timingIntro')),
            timingList.length
              ? h('div', null,
                ['main', 'secondary', 'reference'].map(tier => {
                  const items = timingList.filter(item => item.tier === tier)
                  if (!items.length) return null
                  const label = t('result.timing' + tier[0].toUpperCase() + tier.slice(1))
                  const hint = t('result.timing' + tier[0].toUpperCase() + tier.slice(1) + 'Hint')
                  return h('div', { className: 'qg-timingGroup', key: tier },
                    h('div', { className: 'qg-timingGroupHead' },
                      h('span', { className: 'qg-timingBadge ' + tier }, label),
                      h('span', { className: 'qg-timingHint' }, hint),
                    ),
                    h('div', { className: 'qg-timingDates' },
                      items.map(item => h('div', { className: 'qg-timingCard ' + tier, key: item.gz + item.date.getTime() },
                        h('div', { className: 'qg-timingTop' },
                          h('strong', null, formatDate(item.date)),
                          h('span', { className: 'qg-timingGz' }, item.gz),
                          h('span', { className: 'qg-timingScore' }, String(item.score)),
                        ),
                        h('p', { className: 'qg-timingEvent' },
                          h('b', null, t('result.timingEvent') + t('punct.colon')),
                          item.events.join('；'),
                        ),
                        h('p', { className: 'qg-timingReason' },
                          h('b', null, t('result.timingReason') + t('punct.colon')),
                          item.reasons.join('；'),
                        ),
                        h('p', { className: 'qg-timingAdvice' },
                          h('b', null, t('result.timingAdvice') + t('punct.colon')),
                          item.advice,
                        ),
                        h('button', {
                          type: 'button',
                          className: 'qg-timingRemind',
                          onClick: () => addReminder(item),
                        }, t('result.remind')),
                      )),
                    ),
                  )
                }),
                h('div', { className: 'qg-actions' },
                  h('button', {
                    type: 'button',
                    className: 'qg-secondary',
                    onClick: () => downloadBlob(
                      new Blob([buildIcs(timingList, '观象起卦应期')], { type: 'text/calendar;charset=utf-8' }),
                      'qigua-timing.ics',
                    ),
                  }, t('result.exportIcs')),
                ),
              )
              : h('p', { className: 'qg-note' }, t('result.timingNone')),
          ),

          section(11, t('result.finalReading'),
            h('div', { className: 'qg-finalTop' },
              h('div', { className: 'qg-scoreBox' },
                h('strong', null, String(interpretation.overallScore)),
                h('span', null, t('result.overallScore')),
              ),
              h('p', { className: 'qg-useGod' },
                h('b', null, t('result.useGod') + t('punct.colon')),
                (useGod ? useGod + ' · ' : '') + useGodText,
              ),
              useGodRows.length > 1
                ? h('details', { className: 'qg-sixDetails' },
                  h('summary', null, '用神多现（' + useGodRows.length + '）'),
                  useGodRows.slice().sort((a, b) => b.score - a.score).map(row =>
                    h('p', { className: 'qg-sixDetail', key: row.position },
                      '第' + row.position + '爻 ' + row.ganZhi + ' · 评分 ' + row.score +
                      (row.shi ? ' · 世' : row.ying ? ' · 应' : '') +
                      (row.moving ? ' · 动' : ' · 静') + (row.void ? ' · 空' : ' · 不空')),
                  ),
                )
                : null,
            ),
            h('div', { className: 'qg-finalTrinity' },
              [
                ['primary', t('result.primary')],
                ['nuclear', t('result.nuclear')],
                ['changed', t('result.changed')],
              ].map(([key, label]) => h('div', { className: 'qg-finalCard ' + key, key },
                h('span', { className: 'qg-finalLabel' }, label),
                h('p', null, interpretation.finalParts[key]),
              )),
            ),
            h('div', { className: 'qg-finalNotes' },
              h('p', null, h('b', null, t('result.bodyUse') + t('punct.colon')), interpretation.finalParts.bodyUse),
              h('p', null, h('b', null, t('result.moving') + t('punct.colon')), interpretation.finalParts.moving),
              h('p', { className: 'qg-finalConclusion' },
                h('b', null, t('result.conclusion') + t('punct.colon')), interpretation.finalParts.conclusion),
            ),
            h('div', { className: 'qg-finalActions' },
              h('div', { className: 'qg-finalAction do' },
                h('b', null, t('result.do')),
                h('p', null, interpretation.finalParts.do),
              ),
              h('div', { className: 'qg-finalAction guard' },
                h('b', null, t('result.guard')),
                h('p', null, interpretation.finalParts.guard),
              ),
            ),
            h('p', { className: 'qg-note' }, t('result.scoreHint')),
          ),

          section(12, t('result.caseAnalysis'),
            h('p', { className: 'qg-note' }, t('result.caseAnalysisIntro')),
            h('div', { className: 'qg-analysisGrid' },
              h('div', { className: 'qg-analysisCard' },
                h('strong', null, t('result.caseKey')),
                h('ul', null, casePoints.map((point, index) => h('li', { key: index }, point))),
              ),
              h('div', { className: 'qg-analysisCard' },
                h('strong', null, t('result.caseAnalog')),
                caseMatches.length
                  ? h('div', null, caseMatches.map(entry => h('div', { className: 'qg-analysisCase', key: entry.item.id },
                    h('b', null, entry.item.title),
                    h('p', null, entry.item.lesson),
                    h('span', null, entry.item.source),
                  )))
                  : h('p', { className: 'qg-note' }, t('result.caseNoMatch')),
              ),
              h('div', { className: 'qg-analysisCard' },
                h('strong', null, t('result.caseWatch')),
                h('ul', null, watchPoints.map((point, index) => h('li', { key: index }, point))),
              ),
            ),
          ),

          (aiLoading || aiText || aiError) ? section(13, t('result.aiTitle'),
            aiLoading ? h('p', { className: 'qg-note' }, t('result.aiLoading')) : null,
            aiError ? h('p', { className: 'qg-error' }, aiError) : null,
            aiText ? h('pre', { className: 'qg-aiText' }, aiText) : null,
            aiText ? h('div', { className: 'qg-actions' },
              h('button', {
                type: 'button',
                className: 'qg-secondary',
                onClick: async () => {
                  try {
                    await navigator.clipboard.writeText(aiText)
                    setToast(t('result.copied'))
                  } catch {
                    setToast(t('result.shareFailed'))
                  }
                },
              }, t('result.aiCopy')),
            ) : null,
          ) : null,

          deepReport ? section(14, t('result.deepReportTitle'),
            h('pre', { className: 'qg-aiText' }, deepReport),
            h('div', { className: 'qg-actions' },
              h('button', {
                type: 'button',
                className: 'qg-secondary',
                onClick: async () => {
                  try {
                    await navigator.clipboard.writeText(deepReport)
                    setToast(t('result.deepReportSaved'))
                  } catch {
                    setToast(t('result.shareFailed'))
                  }
                },
              }, t('result.deepReportCopy')),
            ),
          ) : null,

          section(15, t('result.direction'),
            h('p', { className: 'qg-note' }, t('result.directionHint')),
            h('div', { className: 'qg-directionRow' },
              CATEGORIES.map(item => h('button', {
                type: 'button',
                key: item.id,
                className: 'qg-direction' + ((reading.category || 'general') === item.id ? ' active' : ''),
                onClick: () => changeDirection(item.id),
              }, t(item.key))),
            ),
            smallAi
              ? h('div', { className: 'qg-smallAi' },
                h('div', { className: 'qg-smallAiHead' },
                  h('span', { className: 'qg-smallAiBadge level-' + smallAi.level }, smallAi.level + ' · ' + smallAi.confidence + '%'),
                  h('strong', null, smallAi.headline),
                ),
                h('p', { className: 'qg-smallAiDirection' }, t('result.direction') + '：' + smallAi.direction + ' · ' + smallAi.categoryAdvice),
                h('ul', null, smallAi.reasons.map((reason, index) => h('li', { key: index }, reason))),
                h('div', { className: 'qg-finalActions' },
                  h('div', { className: 'qg-finalAction do' }, h('b', null, t('result.do')), h('p', null, smallAi.actions)),
                  h('div', { className: 'qg-finalAction guard' }, h('b', null, t('result.guard')), h('p', null, smallAi.cautions)),
                ),
              )
              : null,
            h('div', { className: 'qg-followUp' },
              h('div', { className: 'qg-followUpHead' },
                h('strong', null, t('result.followUp')),
                h('span', null, t('result.followUpHint')),
              ),
              h('div', { className: 'qg-followUpInput' },
                h('input', {
                  className: 'qg-input',
                  type: 'text',
                  value: followUp,
                  maxLength: 120,
                  placeholder: t('result.followUpPlaceholder'),
                  onChange: event => setFollowUp(event.target.value),
                  onKeyDown: event => { if (event.key === 'Enter') submitFollowUp() },
                }),
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => submitFollowUp() }, t('result.followUpAsk')),
              ),
              h('div', { className: 'qg-directionRow' },
                ['什么时候有动静？', '该不该主动？', '对方态度如何？', '最大风险是什么？', '我该先做什么？'].map(text =>
                  h('button', {
                    type: 'button',
                    key: text,
                    className: 'qg-template',
                    onClick: () => submitFollowUp(text),
                  }, text)),
              ),
              h('div', { className: 'qg-actions' },
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => { void autoBuildQa() } }, t('result.qaFill')),
                qaStatus ? h('span', { className: 'qg-muted' }, qaStatus) : null,
              ),
              h('p', { className: 'qg-note' }, t('result.qaHint')),
              followUpAnswer
                ? h('div', { className: 'qg-followAnswer' },
                  h('strong', null, followUpAnswer.headline),
                  followUpAnswer.source ? h('p', { className: 'qg-note' }, '来源：' + followUpAnswer.source) : null,
                  h('ul', null, followUpAnswer.points.map((point, index) => h('li', { key: index }, point))),
                  h('p', { className: 'qg-followAdvice' }, h('b', null, t('result.do') + '：'), followUpAnswer.advice),
                  h('p', { className: 'qg-note' }, followUpAnswer.disclaimer),
                )
                : null,
              qaStatus ? h('p', { className: 'qg-note' }, qaStatus) : null,
            ),
            h('div', { className: 'qg-onlineSearch' },
              h('p', { className: 'qg-smallAiDirection' }, h('b', null, t('result.onlineSearch'))),
              h('p', { className: 'qg-note' }, t('result.onlineSearchHint')),
              h('div', { className: 'qg-actions' },
                h('a', {
                  className: 'qg-secondary',
                  href: 'https://www.bing.com/search?q=' + encodeURIComponent(view.primary.name + ' ' + (reading.question || '') + ' 六爻 案例 应验'),
                  target: '_blank',
                  rel: 'noreferrer',
                }, t('result.searchBing')),
                h('a', {
                  className: 'qg-secondary',
                  href: 'https://www.baidu.com/s?wd=' + encodeURIComponent(view.primary.name + ' ' + (reading.question || '') + ' 六爻 案例'),
                  target: '_blank',
                  rel: 'noreferrer',
                }, t('result.searchBaidu')),
                h('a', {
                  className: 'qg-secondary',
                  href: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(view.primary.name + ' 六爻 案例'),
                  target: '_blank',
                  rel: 'noreferrer',
                }, t('result.searchBilibili')),
                h('a', {
                  className: 'qg-secondary',
                  href: 'https://www.zhihu.com/search?type=content&q=' + encodeURIComponent(view.primary.name + ' ' + (reading.question || '') + ' 六爻 案例'),
                  target: '_blank',
                  rel: 'noreferrer',
                }, t('result.searchZhihu')),
                h('a', {
                  className: 'qg-secondary',
                  href: 'https://github.com/search?q=' + encodeURIComponent(view.primary.name + ' 六爻 案例 应验') + '&type=repositories',
                  target: '_blank',
                  rel: 'noreferrer',
                }, t('result.searchGithub')),
                h('a', {
                  className: 'qg-secondary',
                  href: 'https://zh.wikisource.org/w/index.php?search=' + encodeURIComponent(view.primary.name + ' 六爻'),
                  target: '_blank',
                  rel: 'noreferrer',
                }, t('result.searchWikisource')),
              ),
              h('div', { className: 'qg-actions' },
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => { void runCaseSearch() } }, t('result.searchApi')),
              ),
              searchLoading ? h('p', { className: 'qg-note' }, t('result.searchLoading')) : null,
              searchError ? h('p', { className: 'qg-error' }, searchError) : null,
              searchResults.length
                ? h('div', { className: 'qg-searchResults' },
                  searchResults.map(item => h('div', { className: 'qg-searchResult', key: item.url },
                    h('a', { href: item.url, target: '_blank', rel: 'noreferrer' },
                      h('strong', null, item.title),
                      h('p', null, item.content),
                    ),
                    h('button', {
                      type: 'button',
                      className: 'qg-ghost',
                      onClick: () => {
                        setUserCases(previous => [{
                          id: 'search-case-' + Date.now().toString(36),
                          title: item.title,
                          source: '联网检索',
                          sourceUrl: item.url,
                          category: reading.category || 'general',
                          hexagram: view.primary.name,
                          changed: view.changed.name,
                          question: reading.question || '',
                          analysis: item.content || item.title,
                          outcome: 'pending',
                          lesson: '待核对：联网检索结果，需自行验证。',
                          tags: ['联网检索', '待核对'],
                        }, ...previous].slice(0, 200))
                        setToast(t('result.searchCaseSaved'))
                      },
                    }, t('result.saveSearchCase')),
                  )),
                )
                : null,
            ),
          ),

          ruleMatches.length
            ? section(16, t('result.ruleBasis'),
              h('p', { className: 'qg-note' }, t('result.ruleBasisHint')),
              ruleMatches.map(rule => h('details', { className: 'qg-sixDetails', key: rule.id },
                h('summary', null, (rule.title || '未命名') + ' · ' + (rule.source || '')),
                h('p', { className: 'qg-ruleMeta' }, (rule.location || '') + ' ' + (rule.source || '')),
                h('p', { className: 'qg-ruleText' }, rule.text || ''),
              )),
            )
            : null,
          h('p', { className: 'qg-disclaimer' }, t('result.disclaimer')),
        )
      }

      const segmented = (options, value, onChange) => h('div', { className: 'qg-seg' },
        options.map(([id, label]) => h('button', {
          key: id,
          type: 'button',
          'aria-pressed': value === id,
          className: 'qg-segBtn',
          onClick: () => onChange(id),
        }, label)),
      )

      const triCard = (trigram, label) => h('div', { className: 'qg-triCard', key: label + trigram.n },
        h('div', { className: 'qg-triCardHead' },
          h('span', { className: 'qg-triSymbol' }, trigram.symbol),
          h('strong', null, trigram.name),
          h('span', { className: 'qg-triTagText' }, label),
        ),
        h('p', null, trigram.nature + ' · ' + trigram.element + ' · ' + trigram.family),
        h('p', null, trigram.body + ' · ' + trigram.animal + ' · ' + trigram.direction + ' · ' + trigram.season),
      )

      let libraryDetailPanel = null
      if (libraryDetail) {
        const lowerTri = trigramOf(libraryDetail.pattern.slice(0, 3))
        const upperTri = trigramOf(libraryDetail.pattern.slice(3))
        libraryDetailPanel = h('div', { className: 'qg-libraryDetail' },
          h('div', { className: 'qg-pageHead' },
            h('div', null,
              h('h2', null, libraryDetail.name + ' ' + libraryDetail.symbol),
              h('p', null, libraryDetail.pinyin + ' · ' + tr(t, 'result.hexNo', { n: libraryDetail.n })),
            ),
            h('button', { type: 'button', className: 'qg-ghost', onClick: () => setLibraryDetail(null) }, t('library.close')),
          ),
          h('div', { className: 'qg-libraryDetailTop' },
            h(HexLines, { lines: libraryDetail.pattern }),
            h('div', null,
              h('p', { className: 'qg-classic' }, cleanJudgement(libraryDetail, isEnglish)),
              h('p', { className: 'qg-tuan' }, cleanTuan(libraryDetail.tuan)),
              isEnglish && READINGS_EN[libraryDetail.name]
                ? h('p', { className: 'qg-tuanGist' },
                  h('b', null, t('result.tuanGist') + t('punct.colon')),
                  READINGS_EN[libraryDetail.name].summary + ' ' + t('result.tuanGistNote'))
                : null,
            ),
          ),
          h('div', { className: 'qg-imageGrid' },
            triCard(upperTri, t('library.upper')),
            triCard(lowerTri, t('library.lower')),
          ),
          h('div', { className: 'qg-lineTexts' },
            libraryDetail.lines.map((line, index) => h('details', { className: 'qg-details qg-lineDetail', key: index },
              h('summary', null, lineText(libraryDetail, index + 1, isEnglish)),
              COMMENTARY[libraryDetail.name] && COMMENTARY[libraryDetail.name].xiang[index]
                ? h('p', { className: 'qg-xiang' }, COMMENTARY[libraryDetail.name].xiang[index])
                : null,
              COMMENTARY[libraryDetail.name] && COMMENTARY[libraryDetail.name].comments[index]
                ? h('p', { className: 'qg-plain' }, COMMENTARY[libraryDetail.name].comments[index])
                : null,
            )),
          ),
        )
      }

      const palaceRows = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'].map(palaceName => {
        const trigram = TRIGRAMS.find(item => item.name === palaceName)
        return {
          palace: palaceName,
          element: trigram.element,
          cells: GENERATION_NAMES.map(generation => {
            const pattern = Object.keys(PALACE_MAP)
              .find(key => PALACE_MAP[key].palace === palaceName && PALACE_MAP[key].generation === generation)
            return pattern ? HEX_BY_BITS.get(pattern) : null
          }),
        }
      })

      const baguaDiagram = (layout, label) => h('div', { className: 'qg-bagua' },
        h('div', { className: 'qg-baguaTitle' }, label),
        h('div', { className: 'qg-baguaGrid' }, layout.flat().map((cell, index) => {
          if (cell === '☯') {
            return h('div', { className: 'qg-baguaCenter', key: index }, '☯')
          }
          const trigram = TRIGRAMS.find(item => item.name === cell)
          return h('div', { className: 'qg-baguaCell', key: index },
            h('span', null, trigram ? trigram.symbol : ''),
            h('strong', null, cell),
            h('em', null, trigram ? trigram.direction : ''),
          )
        })),
      )

      const matrixRows = TRIGRAMS.map(upper => h('tr', { key: upper.n },        h('th', null, upper.name + ' ' + upper.symbol),
        TRIGRAMS.map(lower => {
          const hexagram = HEX_BY_BITS.get(lower.bits.concat(upper.bits).join(''))
          return h('td', { key: lower.n },
            hexagram ? h('button', {
              type: 'button',
              className: 'qg-palaceCell',
              onClick: () => setLibraryDetail(hexagram),
            }, hexagram.name) : '—',
          )
        }),
      ))

      const termYear = new Date().getFullYear()
      const termList = TERM_NAMES.map((name, index) => ({ name, index, time: termDate(termYear, index) })).filter(item => item.time)
      const activeTerm = latestTerm(new Date()).current
      const currentMonthBranch = monthBranchPrecise(new Date())
      const messageCards = MESSAGE_GUA.map(item => ({
        ...item,
        hexagram: HEXAGRAMS.find(hexagram => hexagram.name === item.name),
      }))

      const allCases = [...userCases, ...CASE_LIBRARY]
      const userCaseStats = {
        total: userCases.length,
        reviewed: userCases.filter(item => ['hit', 'partial', 'miss'].includes(item.outcome)).length,
        hit: userCases.filter(item => item.outcome === 'hit').length,
      }
      const filteredCases = allCases.filter(item => {
        if (caseCategory !== 'all' && item.category !== caseCategory) return false
        if (!caseQuery.trim()) return true
        return [item.title, item.question, item.analysis, item.outcome, item.lesson, ...(item.tags || [])]
          .join(' ').toLowerCase().includes(caseQuery.trim().toLowerCase())
      })
      const qaStats = {
        total: qaEntries.length,
        online: qaEntries.filter(entry => entry.source && entry.source !== '本地小 AI').length,
        hits: qaEntries.reduce((total, entry) => total + (entry.hits || 0), 0),
      }
      const panshuSources = SOURCES.filter(item => (item.name || '').startsWith('盘叔命学 ·'))
      const ruleQueryText = ruleQuery.trim()
      const filteredRules = ruleQueryText
        ? RULES.filter(rule => ((rule.title || '') + ' ' + (rule.text || '') + ' ' + (rule.source || '') + ' ' + (rule.location || '')).includes(ruleQueryText)).slice(0, 50)
        : []
      const ceziPanel = h('section', { className: 'qg-pagePanel qg-ceziPanel' },
        h('div', { className: 'qg-pageHead' },
          h('div', null, h('h2', null, t('cezi.title')), h('p', null, t('cezi.intro'))),
        ),
        h('div', { className: 'qg-card qg-ceziForm' },
          h('div', { className: 'qg-field' },
            h('div', { className: 'qg-label' }, h('b', null, t('cezi.char'))),
            h('input', {
              className: 'qg-input qg-ceziCharInput', type: 'text', maxLength: 1, value: ceziChar,
              onChange: event => setCeziChar(event.target.value),
            }),
          ),
          h('div', { className: 'qg-field' },
            h('div', { className: 'qg-label' }, h('b', null, t('cezi.item'))),
            h('select', { className: 'qg-select', value: ceziItem, onChange: event => setCeziItem(event.target.value) },
              CEZI_TABLE.map(row => h('option', { key: row.key, value: row.key }, row.key + ' · ' + row.item))),
          ),
          h('div', { className: 'qg-field' },
            h('div', { className: 'qg-label' }, h('b', null, t('cezi.position'))),
            h('select', { className: 'qg-select', value: ceziPosition, onChange: event => setCeziPosition(event.target.value) },
              ['', 'top', 'mid', 'bottom'].map(value => h('option', { key: value, value },
                value ? t('cezi.position' + value[0].toUpperCase() + value.slice(1)) : t('cezi.positionNone')))),
          ),
          h('div', { className: 'qg-field' },
            h('div', { className: 'qg-label' }, h('b', null, t('cezi.size'))),
            h('select', { className: 'qg-select', value: ceziSize, onChange: event => setCeziSize(event.target.value) },
              ['', 'big', 'small'].map(value => h('option', { key: value, value },
                value ? t('cezi.size' + value[0].toUpperCase() + value.slice(1)) : t('cezi.sizeNone')))),
          ),
          h('div', { className: 'qg-actions' },
            h('button', { type: 'button', className: 'qg-primary qg-ceziRun', onClick: runCezi }, t('cezi.run')),
          ),
        ),
        ceziResult
          ? ceziResult.error
            ? h('p', { className: 'qg-error' }, ceziResult.error)
            : h('div', { className: 'qg-card qg-ceziSlip' },
              h('div', { className: 'qg-ceziChar' }, ceziResult.char),
              h('h3', null, ceziResult.gua + ' · ' + ceziResult.item),
              ceziResult.poem.map((line, index) => h('p', { key: index, className: 'qg-ceziPoem' }, line)),
              h('p', { className: 'qg-note' }, ceziResult.note || ''),
              h('p', { className: 'qg-ceziMeta' },
                '笔画 ' + ceziResult.strokes + ' → 百位数 ' + ceziResult.hundreds + '；密钥 ' + ceziResult.key + ' → 条文 ' + ceziResult.code +
                (ceziResult.position ? '；位置：' + t('cezi.position' + ceziResult.position[0].toUpperCase() + ceziResult.position.slice(1)) : '') +
                (ceziResult.size ? '；大小：' + t('cezi.size' + ceziResult.size[0].toUpperCase() + ceziResult.size.slice(1)) : ''),
              ),
              h('p', { className: 'qg-note' }, '外应只取真实所见；作者声明免费开源，自撰部分 CC BY-NC-SA 4.0，底本条文归原作者。'),
              h('a', { href: 'https://gitcode.com/jyjy2025/ziyouqiankun', target: '_blank', rel: 'noreferrer' }, '字有乾坤 v4.2.0 · 野生你盘叔'),
            )
          : null,
      )
      const libraryPanel = h('section', { className: 'qg-pagePanel' },        h('div', { className: 'qg-pageHead' },
          h('div', null,
            h('h2', null, t('library.title')),
            h('p', null, t('library.subtitle')),
          ),
        ),
        h('div', { className: 'qg-dailyCard' },
          h('div', { className: 'qg-dailyTop' }, h('span', { className: 'qg-kicker' }, t('library.daily')), h('span', { className: 'qg-muted' }, t('library.dailyHint'))),
          dailyView ? h('div', { className: 'qg-dailyMain' },
            h(HexLines, { lines: dailyView.primary.pattern, moving: dailyReading.changing }),
            h('div', null,
              h('strong', { className: 'qg-dailyName' }, dailyView.primary.name + ' ' + dailyView.primary.symbol),
              h('p', { className: 'qg-muted' }, cleanJudgement(dailyView.primary, isEnglish)),
            ),
            h('button', {
              type: 'button',
              className: 'qg-secondary',
              onClick: () => { setReading(dailyReading); setPage('cast') },
            }, t('library.view')),
          ) : null,
        ),
        h('input', {
          className: 'qg-search',
          type: 'search',
          value: librarySearch,
          placeholder: t('library.search'),
          'aria-label': t('library.search'),
          onChange: event => setLibrarySearch(event.target.value),
        }),
        libraryList.length > 0
          ? h('div', { className: 'qg-hexGrid' }, libraryList.map(hexagram => h('button', {
            type: 'button',
            key: hexagram.n,
            className: 'qg-hexCard',
            onClick: () => setLibraryDetail(hexagram),
          },
            h('span', { className: 'qg-hexCardSym' }, hexagram.symbol),
            h('span', { className: 'qg-hexCardName' }, hexagram.name),
            h('span', { className: 'qg-hexCardNo' }, tr(t, 'result.hexNo', { n: hexagram.n })),
            h('span', { className: 'qg-hexCardJudge' }, cleanJudgement(hexagram, isEnglish)),
          )))
          : h('p', { className: 'qg-emptyMini' }, t('library.noResult')),
        libraryDetailPanel,
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.trigrams')), h('p', null, t('library.basics')))),
        h('div', { className: 'qg-triGrid' },
          TRIGRAMS.map(trigram => triCard(trigram, t('library.hexagram'))),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.palaces')), h('p', null, t('library.palaceHint')))),
        h('div', { className: 'qg-palaceWrap' },
          h('table', { className: 'qg-palaceTable' },
            h('thead', null, h('tr', null,
              h('th', null, ''),
              GENERATION_NAMES.map(generation => h('th', { key: generation }, generation)),
            )),
            h('tbody', null, palaceRows.map(row => h('tr', { key: row.palace },
              h('th', null, row.palace + ' · ' + row.element),
              row.cells.map((hexagram, index) => h('td', { key: index },
                hexagram ? h('button', {
                  type: 'button',
                  className: 'qg-palaceCell',
                  onClick: () => setLibraryDetail(hexagram),
                }, hexagram.name) : '—',
              )),
            ))),
          ),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.diagrams')))),
        h('div', { className: 'qg-baguaRow' },
          baguaDiagram(BAGUA_LAYOUTS.xiantian, t('library.xiantian')),
          baguaDiagram(BAGUA_LAYOUTS.houtian, t('library.houtian')),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.matrix')), h('p', null, t('library.matrixHint')))),
        h('div', { className: 'qg-palaceWrap' },
          h('table', { className: 'qg-palaceTable qg-matrixTable' },
            h('thead', null, h('tr', null,
              h('th', null, ''),
              TRIGRAMS.map(lower => h('th', { key: lower.n }, lower.name)),
            )),
            h('tbody', null, matrixRows),
          ),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.messages')), h('p', null, t('library.messagesHint')))),
        h('div', { className: 'qg-messageGrid' },
          messageCards.map(item => h('button', {
            key: item.branch,
            type: 'button',
            className: 'qg-messageCard' + (item.branch === currentMonthBranch ? ' active' : ''),
            onClick: () => item.hexagram && setLibraryDetail(item.hexagram),
          },
            h('span', { className: 'qg-messageBranch' }, item.branch + '月'),
            h('strong', null, item.name),
            item.hexagram ? h(HexLines, { lines: item.hexagram.pattern }) : null,
          )),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.terms')), h('p', null, String(termYear)))),
        h('p', { className: 'qg-note' },
          t('library.solarHex') + t('punct.colon') +
          (activeTerm ? TERM_NAMES[activeTerm.index] : '—') + ' → ' +
          (messageCards.find(item => item.branch === currentMonthBranch) || {}).name),
        h('div', { className: 'qg-termGrid' },
          termList.map(item => h('div', {
            className: 'qg-termItem' + (activeTerm && activeTerm.index === item.index && activeTerm.year === termYear ? ' active' : ''),
            key: item.name,
          },
            h('strong', null, item.name),
            h('span', null, formatDateTime(item.time)),
          )),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' },
          h('div', null, h('h2', null, t('library.method')), h('p', null, t('library.methodHint')))),
        h('div', { className: 'qg-methodGrid' },
          NI_METHOD.map(item => h('div', { className: 'qg-methodCard', key: item.title },
            h('strong', null, item.title),
            h('p', null, item.text),
          )),
        ),
        h('p', { className: 'qg-foot' },
          h('a', {
            href: 'https://github.com/JuneYaooo/nihaisha-nishi-tcm/blob/main/references/tianji.md',
            target: '_blank',
            rel: 'noreferrer',
          }, t('library.methodSource')),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' },
          h('div', null, h('h2', null, t('library.sources')), h('p', null, t('library.sourcesHint')))),
        h('div', { className: 'qg-sourceList' },
          SOURCES.map(item => h('div', { className: 'qg-source', key: item.name },
            h('div', { className: 'qg-sourceHead' },
              h('strong', null, item.name),
              h('span', null, item.license),
            ),
            h('p', null, item.use + ' · ' + item.note),
            h('a', { href: item.url, target: '_blank', rel: 'noreferrer' }, item.url),
          )),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' },
          h('div', null, h('h2', null, t('library.panshu')), h('p', null, tr(t, 'library.panshuCount', { n: panshuSources.length })))),
        h('details', { className: 'qg-sixDetails' },
          h('summary', null, t('library.panshu') + '（' + panshuSources.length + '）'),
          panshuSources.map(item => h('div', { className: 'qg-source', key: item.name },
            h('div', { className: 'qg-sourceHead' }, h('strong', null, item.name), h('span', null, item.license)),
            h('p', null, item.use + ' · ' + item.note),
            h('a', { href: item.url, target: '_blank', rel: 'noreferrer' }, item.url),
          )),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' },
          h('div', null, h('h2', null, t('library.rules')), h('p', null, tr(t, 'library.rulesStats', { n: RULES.length })))),
        h('div', { className: 'qg-searchRow' },
          h('input', {
            className: 'qg-input',
            type: 'search',
            value: ruleQuery,
            placeholder: t('library.rulesPlaceholder'),
            onChange: event => setRuleQuery(event.target.value),
          }),
        ),
        filteredRules.length
          ? h('details', { className: 'qg-sixDetails', open: true },
            h('summary', null, tr(t, 'library.rulesFound', { n: filteredRules.length })),
            filteredRules.map(rule => h('div', { className: 'qg-correction', key: rule.id },
              h('span', null, (rule.source || '') + ' · ' + (rule.location || '')),
              h('p', null, rule.title || ''),
              h('p', { className: 'qg-ruleText' }, (rule.text || '').slice(0, 500)),
            )),
          )
          : h('p', { className: 'qg-note' }, t('library.rulesHint')),
        h('div', { className: 'qg-pageHead qg-subHead' },
          h('div', null, h('h2', null, t('library.qa')), h('p', null, tr(t, 'library.qaStats', qaStats)))),
        qaEntries.length
          ? h('details', { className: 'qg-sixDetails' },
            h('summary', null, t('library.qa') + '（' + qaEntries.length + '）'),
            qaEntries.map(item => h('div', { className: 'qg-correction', key: item.id },
              h('span', null, (item.round ? '第' + item.round + '轮 · ' : '') + (item.hexagram || '—') + ' · ' + (item.category || 'general') + ' · ' + item.source),
              h('p', null, 'Q：' + item.question),
              h('p', null, 'A：' + item.answer),
              h('button', {
                type: 'button',
                className: 'qg-ghost',
                onClick: () => setQaEntries(previous => previous.filter(entry => entry.id !== item.id)),
              }, t('records.deleteCorrection')),
            )),
          )
          : h('p', { className: 'qg-note' }, t('library.qaEmpty')),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.cases')))),
        h('div', { className: 'qg-recordFilters' },
          h('input', {
            className: 'qg-search qg-searchInline',
            type: 'search',
            value: caseQuery,
            placeholder: t('library.caseSearch'),
            onChange: event => setCaseQuery(event.target.value),
          }),
          h('select', {
            className: 'qg-select',
            value: caseCategory,
            onChange: event => setCaseCategory(event.target.value),
          },
            h('option', { value: 'all' }, t('library.caseAll')),
            CATEGORIES.map(item => h('option', { key: item.id, value: item.id }, t(item.key))),
          ),
        ),
        userCaseStats.total
          ? h('p', { className: 'qg-recordStats' }, tr(t, 'library.userCases', userCaseStats))
          : null,
        h('p', { className: 'qg-recordStats' },
          tr(t, 'library.caseCount', { n: filteredCases.length, built: CASE_LIBRARY.length, mine: userCases.length })),
        h('div', { className: 'qg-actions' },
          h('button', { type: 'button', className: 'qg-ghost', onClick: () => { if (caseFileRef.current) caseFileRef.current.click() } }, t('library.importCases')),
          h('button', { type: 'button', className: 'qg-ghost', onClick: exportCases }, t('library.exportCases')),
          h('input', {
            ref: caseFileRef,
            type: 'file',
            accept: '.json,application/json',
            style: { display: 'none' },
            onChange: event => { void importCases(event) },
          }),
        ),
        h('div', { className: 'qg-caseList' },
          filteredCases.map(item => h('article', { className: 'qg-case', key: item.id },
            h('div', { className: 'qg-caseHead' },
              h('strong', null, item.title),
              h('span', { className: 'qg-caseSource' }, item.source),
              item.source === '我的卦例'
                ? h('button', {
                  type: 'button',
                  className: 'qg-ghost',
                  onClick: () => setUserCases(previous => previous.filter(entry => entry.id !== item.id)),
                }, '×')
                : null,
            ),
            h('p', { className: 'qg-caseQ' }, h('b', null, '问：'), item.question),
            h('p', null, h('b', null, '断：'), item.analysis),
            h('p', { className: 'qg-caseOutcome' }, h('b', null, '验：'), item.outcome),
            h('p', { className: 'qg-caseLesson' }, h('b', null, '法：'), item.lesson),
            item.source === '我的卦例'
              ? h('div', { className: 'qg-verifyRow' },
                ['pending', 'hit', 'partial', 'miss'].map(id => h('button', {
                  type: 'button',
                  key: id,
                  className: 'qg-verifyBtn' + ((['hit', 'partial', 'miss'].includes(item.outcome) ? item.outcome : 'pending') === id ? ' active ' + id : ''),
                  onClick: () => setUserCases(previous => previous.map(entry =>
                    entry.id === item.id ? { ...entry, outcome: id } : entry)),
                }, t('records.outcome' + id[0].toUpperCase() + id.slice(1)))),
              )
              : null,
            h('div', { className: 'qg-caseTags' },
              (item.tags || []).map(tag => h('button', {
                type: 'button',
                className: 'qg-caseTag',
                key: tag,
                onClick: () => setCaseQuery(tag),
              }, tag)),
              item.sourceUrl ? h('a', { href: item.sourceUrl, target: '_blank', rel: 'noreferrer' }, '出处') : null,
            ),
          )),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.videos')), h('p', null, t('library.videosHint')))),
        h('div', { className: 'qg-videoList' },
          VIDEO_RESOURCES.map(item => h('a', {
            className: 'qg-videoItem',
            key: item.url,
            href: item.url,
            target: '_blank',
            rel: 'noreferrer',
          },
            h('span', { className: 'qg-videoPlatform' }, item.platform),
            h('strong', null, item.title),
            h('p', null, item.note),
          )),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.quiz')))),
        h('div', { className: 'qg-quizCard' },
          quiz
            ? h('div', null,
              h('div', { className: 'qg-quizMain' },
                h('span', { className: 'qg-quizSymbol' }, quiz.hexagram.symbol),
                h('div', null,
                  h('p', { className: 'qg-quizQ' }, t('library.quizQuestion')),
                  h('div', { className: 'qg-quizOptions' }, quiz.options.map(name => h('button', {
                    key: name,
                    type: 'button',
                    className: 'qg-quizOption' +
                      (quizPicked === name ? (name === quiz.hexagram.name ? ' correct' : ' wrong') : '') +
                      (quizPicked && name === quiz.hexagram.name ? ' correct' : ''),
                    onClick: () => pickQuiz(name),
                  }, name))),
                ),
              ),
              quizPicked ? h('p', { className: 'qg-quizResult' },
                quizPicked === quiz.hexagram.name
                  ? t('library.quizCorrect')
                  : tr(t, 'library.quizWrong', { name: quiz.hexagram.name }),
              ) : null,
              h('div', { className: 'qg-actions' },
                h('span', { className: 'qg-muted' }, tr(t, 'library.quizScore', { n: quizScore })),
                h('button', { type: 'button', className: 'qg-secondary', onClick: startQuiz }, t('library.quizNext')),
              ),
            )
            : h('div', { className: 'qg-quizEmpty' },
              h('p', { className: 'qg-muted' }, t('library.quizScore').replace('{n}', String(quizScore))),
              h('button', { type: 'button', className: 'qg-secondary', onClick: startQuiz }, t('library.quizStart')),
            ),
        ),
        h('p', { className: 'qg-mistakes' },
          t('library.mistakes') + t('punct.colon') +
          (quizMistakes.length ? quizMistakes.join('、') : t('library.noMistakes'))),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.glossary')))),
        h('div', { className: 'qg-glossary' },
          GLOSSARY.map(([term, text]) => h('div', { className: 'qg-glossaryItem', key: term },
            h('strong', null, term),
            h('p', null, text),
          )),
        ),
      )

      const reviewed = history.filter(entry => entry.outcome && entry.outcome !== 'pending')
      const outcomeStats = {
        done: reviewed.length,
        hit: reviewed.filter(entry => entry.outcome === 'hit').length,
        partial: reviewed.filter(entry => entry.outcome === 'partial').length,
        miss: reviewed.filter(entry => entry.outcome === 'miss').length,
      }
      outcomeStats.rate = outcomeStats.done
        ? Math.round(((outcomeStats.hit + outcomeStats.partial * 0.5) / outcomeStats.done) * 100)
        : 0
      const categoryOutcomeStats = CATEGORIES.map(category => {
        const entries = reviewed.filter(entry => (entry.category || 'general') === category.id)
        return {
          id: category.id,
          label: t(category.key),
          done: entries.length,
          hit: entries.filter(entry => entry.outcome === 'hit').length,
          partial: entries.filter(entry => entry.outcome === 'partial').length,
        }
      }).filter(item => item.done > 0)
      const hexOutcomeStats = {}
      reviewed.forEach(entry => {
        const preview = present(entry)
        if (!preview) return
        const name = preview.primary.name
        if (!hexOutcomeStats[name]) hexOutcomeStats[name] = { done: 0, hit: 0, partial: 0 }
        hexOutcomeStats[name].done += 1
        if (entry.outcome === 'hit') hexOutcomeStats[name].hit += 1
        if (entry.outcome === 'partial') hexOutcomeStats[name].partial += 1
      })
      const topHexStats = Object.entries(hexOutcomeStats)
        .map(([name, value]) => ({ name, ...value }))
        .sort((a, b) => (b.done - a.done) || (b.hit - a.hit))
        .slice(0, 8)
      const upcomingReminders = reminders
        .filter(item => new Date(item.date) >= new Date(new Date().toDateString()))
        .slice(0, 5)
      const overdueCount = history.filter(entry => {
        if (entry.outcome !== 'pending') return false
        if (entry.checkDate) return new Date(entry.checkDate) <= new Date(new Date().toDateString())
        return Date.now() - entry.createdAt > 30 * 86400000
      }).length
      const recordsPanel = h('section', { className: 'qg-pagePanel' },
        h('div', { className: 'qg-pageHead' },
          h('div', null,
            h('h2', null, t('records.title')),
            h('p', null, tr(t, 'records.count', { n: history.length })),
          ),
          h('div', { className: 'qg-pageActions' },
            h('button', { type: 'button', className: 'qg-ghost', onClick: exportHistory }, t('history.backup')),
            h('button', { type: 'button', className: 'qg-ghost', onClick: exportEncrypted }, t('history.encryptedBackup')),
            h('button', { type: 'button', className: 'qg-ghost', onClick: exportCsv }, t('records.exportCsv')),
            h('button', { type: 'button', className: 'qg-ghost', onClick: () => { if (fileRef.current) fileRef.current.click() } }, t('history.restore')),
          ),
        ),
        h('p', { className: 'qg-recordStats' },
          outcomeStats.done
            ? tr(t, 'records.outcomeStats', outcomeStats)
            : t('records.outcomeEmpty')),
        overdueCount
          ? h('p', { className: 'qg-termAlert' }, tr(t, 'records.overdueBanner', { n: overdueCount }))
          : null,
        categoryOutcomeStats.length
          ? h('details', { className: 'qg-sixDetails' },
            h('summary', null, t('records.byCategory')),
            categoryOutcomeStats.map(item => h('p', { className: 'qg-sixDetail', key: item.id },
              item.label + '：' + item.done + ' 条，应验 ' + item.hit + '，部分 ' + item.partial +
              '，应验率 ' + Math.round(((item.hit + item.partial * 0.5) / item.done) * 100) + '%')),
          )
          : null,
        topHexStats.length
          ? h('details', { className: 'qg-sixDetails' },
            h('summary', null, t('records.byHexagram')),
            topHexStats.map(item => h('p', { className: 'qg-sixDetail', key: item.name },
              item.name + '：' + item.done + ' 条，应验 ' + item.hit + '，部分 ' + item.partial)),
          )
          : null,
        h('details', { className: 'qg-sixDetails' },
          h('summary', null, t('records.corrections') + '（' + corrections.length + '）'),
          corrections.length
            ? corrections.map(item => h('div', { className: 'qg-correction', key: item.id },
              h('span', null, (item.hexagram || '—') + ' · ' + (item.category || 'general')),
              h('p', null, item.text),
              h('button', {
                type: 'button',
                className: 'qg-ghost',
                onClick: () => setCorrections(previous => previous.filter(entry => entry.id !== item.id)),
              }, t('records.deleteCorrection')),
            ))
            : h('p', { className: 'qg-note' }, t('records.noCorrections')),
        ),
        h('div', { className: 'qg-reminders' },
          h('div', { className: 'qg-remindersHead' },
            h('h3', null, t('records.reminders')),
            h('span', null, upcomingReminders.length ? String(upcomingReminders.length) : ''),
            h('button', {
              type: 'button',
              className: 'qg-ghost',
              onClick: async () => {
                try {
                  const permission = await window.Notification.requestPermission()
                  setHistoryNote(permission === 'granted' ? t('records.notificationsOn') : t('settings.termReminderBlocked'))
                } catch {
                  setHistoryNote(t('settings.termReminderBlocked'))
                }
              },
            }, t('records.enableNotifications')),
          ),
          upcomingReminders.length
            ? upcomingReminders.map(item => h('div', { className: 'qg-reminder', key: item.id },
              h('span', { className: 'qg-reminderDate' }, item.date.slice(5, 10).replace('-', '/')),
              h('span', null, item.title + (item.events && item.events.length ? ' · ' + item.events[0] : '')),
              h('button', {
                type: 'button',
                className: 'qg-ghost',
                onClick: () => setReminders(previous => previous.filter(existing => existing.id !== item.id)),
              }, '×'),
            ))
            : h('p', { className: 'qg-note' }, t('records.noReminders')),
        ),
        h('div', { className: 'qg-recordFilters' },
          h('div', { className: 'qg-seg' },
            [['all', t('records.all')], ['favorite', t('records.favorite')], ['verified', t('records.verified')]].map(([id, label]) =>
              h('button', {
                key: id,
                type: 'button',
                className: 'qg-segBtn',
                'aria-pressed': recordFilter === id,
                onClick: () => setRecordFilter(id),
              }, label)),
          ),
          h('select', {
            className: 'qg-select',
            value: recordCategory,
            'aria-label': t('records.category'),
            onChange: event => setRecordCategory(event.target.value),
          }, h('option', { value: 'all' }, t('records.all')),
            CATEGORIES.map(item => h('option', { key: item.id, value: item.id }, t(item.key)))),
          h('input', {
            className: 'qg-search qg-searchInline',
            type: 'search',
            value: recordSearch,
            placeholder: t('records.search'),
            'aria-label': t('records.search'),
            onChange: event => setRecordSearch(event.target.value),
          }),
        ),
        historyNote ? h('p', { className: 'qg-historyNote' }, historyNote) : null,
        compareEntries.length === 2
          ? h('div', { className: 'qg-compare' },
            h('div', { className: 'qg-compareHead' },
              h('h3', null, t('records.compare')),
              h('button', { type: 'button', className: 'qg-ghost', onClick: () => setCompareIds([]) }, t('records.clearCompare')),
            ),
            h('div', { className: 'qg-compareGrid' },
              compareEntries.map((item, index) => h('div', { className: 'qg-compareCard', key: item.entry.id },
                h('span', { className: 'qg-compareDate' }, timestamp(item.entry.createdAt)),
                h('strong', null, item.view.primary.name + ' → ' + item.view.changed.name),
                h('p', null, (item.entry.question || '—')),
                h('p', null, t('result.useGod') + '：' + (compareInterpretations[index].categoryLabel || '') + ' · ' + compareInterpretations[index].overallScore + '分'),
                h('p', null, t('records.outcome') + '：' + t('records.outcome' + (item.entry.outcome || 'pending')[0].toUpperCase() + (item.entry.outcome || 'pending').slice(1))),
                item.entry.note ? h('p', { className: 'qg-compareNote' }, item.entry.note) : null,
              )),
            ),
            h('p', { className: 'qg-note' },
              '分差 ' + (compareInterpretations[0].overallScore - compareInterpretations[1].overallScore) + '；' +
              '动爻 ' + (compareEntries[0].view.changing.join('、') || '无') + ' → ' + (compareEntries[1].view.changing.join('、') || '无') + '。'),
          )
          : null,
        filteredRecords.length === 0
          ? h('div', { className: 'qg-empty' },
            h('h2', null, t('records.empty')),
            h('p', null, history.length ? t('records.noMatch') : t('history.note')),
          )
          : h('div', { className: 'qg-recordList' }, filteredRecords.map(entry => {
            const preview = present(entry)
            if (!preview) return null
            const category = CATEGORIES.find(item => item.id === (entry.category || 'general')) || CATEGORIES[0]
            const editing = editingNote === entry.id
            return h('article', { className: 'qg-record', key: entry.id },
              h('div', { className: 'qg-recordTop' },
                h('button', { type: 'button', className: 'qg-recordMain', onClick: () => recall(entry) },
                  h('span', { className: 'qg-recordSymbol' }, preview.primary.symbol),
                  h('span', { className: 'qg-recordText' },
                    h('strong', null, preview.primary.name + ' → ' + preview.changed.name),
                    h('span', null, timestamp(entry.createdAt) + ' · ' + t(category.key) + ' · ' + entryMeta(entry)),
                  ),
                ),
                h('div', { className: 'qg-recordTools' },
                  h('button', {
                    type: 'button',
                    className: 'qg-iconBtn' + (entry.favorite ? ' active' : ''),
                    title: entry.favorite ? t('records.favoriteOn') : t('records.favoriteOff'),
                    onClick: () => updateEntry(entry.id, { favorite: !entry.favorite }),
                  }, entry.favorite ? '★' : '☆'),
                  h('button', {
                    type: 'button',
                    className: 'qg-iconBtn' + (entry.verified ? ' active' : ''),
                    title: entry.verified ? t('records.unmarkVerified') : t('records.markVerified'),
                    onClick: () => updateEntry(entry.id, { verified: !entry.verified }),
                  }, entry.verified ? '✓' : '○'),
                  h('button', {
                    type: 'button',
                    className: 'qg-iconBtn' + (compareIds.includes(entry.id) ? ' active' : ''),
                    title: compareIds.includes(entry.id) ? t('records.removeCompare') : t('records.addCompare'),
                    onClick: () => setCompareIds(previous => previous.includes(entry.id)
                      ? previous.filter(id => id !== entry.id)
                      : [...previous, entry.id].slice(-2)),
                  }, '⇄'),
                  h('button', {
                    type: 'button',
                    className: 'qg-ghost',
                    onClick: () => { commitHistory(history.filter(item => item.id !== entry.id)); setHistoryNote(t('records.delete')) },
                  }, t('records.delete')),
                ),
              ),
              h('div', { className: 'qg-outcomeRow' },
                h('div', { className: 'qg-verifyRow' },
                  h('span', { className: 'qg-verifyLabel' }, t('records.verifyLabel')),
                  ['pending', 'hit', 'partial', 'miss'].map(id => h('button', {
                    type: 'button',
                    key: id,
                    className: 'qg-verifyBtn' + ((entry.outcome || 'pending') === id ? ' active ' + id : ''),
                    'aria-pressed': (entry.outcome || 'pending') === id,
                    onClick: () => updateEntry(entry.id, { outcome: id, verified: id === 'hit' }),
                  }, t('records.outcome' + id[0].toUpperCase() + id.slice(1)))),
                ),
                h('input', {
                  className: 'qg-input qg-outcomeDate',
                  type: 'date',
                  value: entry.outcomeDate || '',
                  'aria-label': t('records.outcomeDate'),
                  onChange: event => updateEntry(entry.id, { outcomeDate: event.target.value }),
                }),
                h('input', {
                  className: 'qg-input qg-outcomeDate',
                  type: 'date',
                  value: entry.checkDate || '',
                  title: t('records.checkDate'),
                  'aria-label': t('records.checkDate'),
                  onChange: event => updateEntry(entry.id, { checkDate: event.target.value }),
                }),
                h('button', {
                  type: 'button',
                  className: 'qg-ghost',
                  onClick: () => {
                    setEditingNote(editing ? null : entry.id)
                    setNoteDraft(entry.note || '')
                  },
                }, t('records.reflection')),
                h('button', {
                  type: 'button',
                  className: 'qg-ghost',
                  onClick: () => addCorrection(entry),
                }, t('records.correction')),
                entry.outcome === 'pending' && Date.now() - entry.createdAt > 30 * 86400000
                  ? h('span', { className: 'qg-overdue' }, t('records.overdue'))
                  : null,
              ),
              entry.correction
                ? h('p', { className: 'qg-recordNote' }, t('records.correction') + '：' + entry.correction)
                : null,
              editing ? h('div', { className: 'qg-noteEditor' },
                h('textarea', {
                  className: 'qg-area',
                  rows: 3,
                  value: noteDraft,
                  placeholder: t('records.notePlaceholder'),
                  onChange: event => setNoteDraft(event.target.value),
                }),
                h('div', { className: 'qg-actions' },
                  h('button', {
                    type: 'button',
                    className: 'qg-secondary',
                    onClick: () => {
                      updateEntry(entry.id, { note: noteDraft })
                      setEditingNote(null)
                      setHistoryNote(t('records.noteSaved'))
                    },
                  }, t('records.saveNote')),
                  h('button', { type: 'button', className: 'qg-ghost', onClick: () => setEditingNote(null) }, t('common.cancel')),
                ),
              ) : (entry.note ? h('p', { className: 'qg-recordNote' }, entry.note) : null),
            )
          })),
      )

      const settingsPanel = h('section', { className: 'qg-pagePanel' },
        h('div', { className: 'qg-pageHead' },
          h('div', null, h('h2', null, t('settings.title')), h('p', null, t('settings.offline'))),
        ),
        h('div', { className: 'qg-settingsGroup' },
          h('h3', null, t('settings.appearance')),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.theme')),
            segmented([
              ['auto', t('settings.themeAuto')],
              ['light', t('settings.themeLight')],
              ['dark', t('settings.themeDark')],
            ], settings.theme, value => setSettings(current => ({ ...current, theme: value }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.font')),
            segmented([
              ['small', t('settings.fontSmall')],
              ['normal', t('settings.fontNormal')],
              ['large', t('settings.fontLarge')],
              ['xlarge', t('settings.fontXLarge')],
            ], settings.font, value => setSettings(current => ({ ...current, font: value }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.script')),
            segmented([
              ['simp', t('settings.scriptSimp')],
              ['trad', t('settings.scriptTrad')],
            ], settings.script, value => setSettings(current => ({ ...current, script: value }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.trueSolar')),
            segmented([
              [false, t('common.off')],
              [true, t('common.on')],
            ], settings.trueSolar, value => setSettings(current => ({ ...current, trueSolar: value === true }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.utcOffset')),
            h('input', {
              className: 'qg-input qg-utcOffset',
              type: 'number',
              step: '0.5',
              min: '-12',
              max: '14',
              value: settings.utcOffset == null ? '' : settings.utcOffset,
              placeholder: t('settings.utcOffsetAuto'),
              onChange: event => {
                const raw = event.target.value.trim()
                const value = raw === '' ? null : Number(raw)
                setSettings(current => ({ ...current, utcOffset: Number.isFinite(value) ? Math.max(-12, Math.min(14, value)) : null }))
              },
            }),
          ),
          h('p', { className: 'qg-foot' }, t('settings.utcOffsetHint')),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.region')),
            h('input', {
              className: 'qg-input qg-regionInput',
              type: 'text',
              list: 'qg-regionList',
              value: settings.regionName,
              placeholder: t('settings.regionPlaceholder'),
              'aria-label': t('settings.region'),
              onChange: event => {
                const value = event.target.value
                const hit = findRegion(value)
                setSettings(current => ({
                  ...current,
                  regionName: value,
                  ...(hit ? { latitude: hit.lat, longitude: hit.lon } : {}),
                }))
              },
            }),
          ),
          h('datalist', { id: 'qg-regionList' },
            REGIONS.map(region => h('option', { key: region.name, value: region.name },
              region.lat.toFixed(1) + ', ' + region.lon.toFixed(1))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.longitude')),
            h('div', { className: 'qg-coordRow' },
              h('label', null, '经 ',
                h('input', {
                  className: 'qg-input qg-coord',
                  type: 'number',
                  step: '0.1',
                  min: '-180',
                  max: '180',
                  value: settings.longitude,
                  'aria-label': t('settings.longitude'),
                  onChange: event => {
                    const value = Number(event.target.value)
                    if (Number.isFinite(value)) setSettings(current => ({ ...current, longitude: Math.max(-180, Math.min(180, value)) }))
                  },
                }),
              ),
              h('label', null, '纬 ',
                h('input', {
                  className: 'qg-input qg-coord',
                  type: 'number',
                  step: '0.1',
                  min: '-90',
                  max: '90',
                  value: settings.latitude,
                  'aria-label': t('settings.latitude'),
                  onChange: event => {
                    const value = Number(event.target.value)
                    if (Number.isFinite(value)) setSettings(current => ({ ...current, latitude: Math.max(-90, Math.min(90, value)) }))
                  },
                }),
              ),
              h('button', { type: 'button', className: 'qg-ghost', onClick: locate }, t('settings.locate')),
            ),
          ),
          h('p', { className: 'qg-foot' }, t('settings.regionHint')),
          h('p', { className: 'qg-foot' }, t('settings.longitudeHint')),
          h('p', { className: 'qg-foot' }, t('settings.latitudeHint')),
          h('p', { className: 'qg-foot' }, t('settings.trueSolarHint')),
          geoNote ? h('p', { className: 'qg-historyNote' }, geoNote) : null,
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.contrast')),
            segmented([
              [false, t('common.off')],
              [true, t('common.on')],
            ], settings.contrast, value => setSettings(current => ({ ...current, contrast: value === true }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.motion')),
            segmented([
              [false, t('common.off')],
              [true, t('common.on')],
            ], settings.motion, value => setSettings(current => ({ ...current, motion: value === true }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.sound')),
            segmented([
              [false, t('common.off')],
              [true, t('common.on')],
            ], settings.sound, value => setSettings(current => ({ ...current, sound: value === true }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.printStyle')),
            segmented([
              ['card', t('settings.printCard')],
              ['detail', t('settings.printDetail')],
              ['study', t('settings.printStudy')],
            ], settings.printStyle, value => setSettings(current => ({ ...current, printStyle: value }))),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.termReminder')),
            segmented([
              [false, t('common.off')],
              [true, t('common.on')],
            ], settings.termReminder, value => {
              if (value) void toggleTermReminder()
              else setSettings(current => ({ ...current, termReminder: false }))
            }),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.shensha')),
            segmented([
              ['all', t('settings.shenshaAll')],
              ['minimal', t('settings.shenshaMinimal')],
              ['off', t('settings.shenshaOff')],
            ], settings.shenshaMode, value => setSettings(current => ({ ...current, shenshaMode: value }))),
          ),
          h('p', { className: 'qg-foot' }, t('settings.termReminderHint')),
          h('button', { type: 'button', className: 'qg-secondary', onClick: exportTermIcs }, t('settings.termIcs')),
        ),
        h('div', { className: 'qg-settingsGroup' },
          h('h3', null, t('settings.ai')),
          h('p', { className: 'qg-muted' }, t('settings.aiHint')),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.aiEndpoint')),
            h('input', {
              className: 'qg-input qg-aiInput',
              type: 'url',
              value: settings.aiEndpoint,
              placeholder: 'https://api.deepseek.com/v1',
              onChange: event => setSettings(current => ({ ...current, aiEndpoint: event.target.value })),
            }),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.aiModel')),
            h('input', {
              className: 'qg-input qg-aiInput',
              type: 'text',
              value: settings.aiModel,
              placeholder: 'deepseek-chat',
              onChange: event => setSettings(current => ({ ...current, aiModel: event.target.value })),
            }),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.aiKey')),
            h('input', {
              className: 'qg-input qg-aiInput',
              type: 'password',
              value: settings.aiKey,
              autoComplete: 'off',
              onChange: event => setSettings(current => ({ ...current, aiKey: event.target.value })),
            }),
          ),
          h('p', { className: 'qg-muted' }, t('settings.aiKeyHint')),
          h('h3', null, t('settings.localModel')),
          h('p', { className: 'qg-muted' }, t('settings.localModelHint')),
          h('div', { className: 'qg-actions' },
            h('button', {
              type: 'button',
              className: 'qg-secondary',
              onClick: () => setSettings(current => ({
                ...current,
                aiEndpoint: 'http://127.0.0.1:8888/v1',
                aiModel: 'tianwen-minicpm5-1b',
                aiKey: 'local',
              })),
            }, t('settings.useTianwen')),
          ),
          h('h3', null, t('settings.search')),
          h('p', { className: 'qg-muted' }, t('settings.searchHint')),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.searchEndpoint')),
            h('input', {
              className: 'qg-input qg-aiInput',
              type: 'url',
              value: settings.searchEndpoint,
              placeholder: 'https://searx.example.com/search',
              onChange: event => setSettings(current => ({ ...current, searchEndpoint: event.target.value })),
            }),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.searchKey')),
            h('input', {
              className: 'qg-input qg-aiInput',
              type: 'password',
              value: settings.searchKey,
              autoComplete: 'off',
              onChange: event => setSettings(current => ({ ...current, searchKey: event.target.value })),
            }),
          ),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.qaAutoSave')),
            segmented([
              [false, t('common.off')],
              [true, t('common.on')],
            ], settings.qaAutoSave, value => setSettings(current => ({ ...current, qaAutoSave: value === true }))),
          ),
          h('p', { className: 'qg-muted' }, t('settings.qaAutoSaveHint')),
          h('h3', null, t('settings.data')),
          h('div', { className: 'qg-settingRow' },
            h('span', null, t('settings.autoBackup')),
            segmented([
              [false, t('common.off')],
              [true, t('common.on')],
            ], settings.autoBackup, value => setSettings(current => ({ ...current, autoBackup: value === true }))),
          ),
          h('p', { className: 'qg-foot' }, t('settings.autoBackupHint')),
          autoSnapshot ? h('button', { type: 'button', className: 'qg-secondary', onClick: restoreAutoBackup },
            tr(t, 'settings.autoRestore', { n: autoSnapshot.history.length })) : null,
          h('p', { className: 'qg-muted' }, tr(t, 'settings.dataCount', { n: history.length })),
          h('div', { className: 'qg-actions' },
            h('button', { type: 'button', className: 'qg-secondary', onClick: exportHistory }, t('settings.backup')),
            h('button', { type: 'button', className: 'qg-secondary', onClick: exportEncrypted }, t('history.encryptedBackup')),
            h('button', { type: 'button', className: 'qg-secondary', onClick: () => { if (fileRef.current) fileRef.current.click() } }, t('settings.restore')),
            h('button', { type: 'button', className: 'qg-secondary', onClick: exportCsv }, t('records.exportCsv')),
            h('button', { type: 'button', className: 'qg-ghost', onClick: clearHistory }, t('settings.clear')),
          ),
        ),
        h('div', { className: 'qg-settingsGroup' },
          h('h3', null, t('settings.about')),
          h('p', null, t('settings.version')),
          h('h3', null, t('settings.limits')),
          h('p', { className: 'qg-muted' }, t('settings.limitsText')),
          h('p', { className: 'qg-muted' }, t('settings.privacy')),
          h('p', { className: 'qg-muted' }, t('settings.license')),
          h('p', { className: 'qg-muted' }, t('settings.healthNote')),
          h('div', { className: 'qg-actions' },
            h('button', {
              type: 'button',
              className: 'qg-ghost',
              onClick: () => setSettings({
                theme: 'auto', font: 'normal', script: 'simp', contrast: false, motion: false,
                longitude: 121.5, latitude: 31.2, regionName: '上海',
                trueSolar: true, sound: true, printStyle: 'card', termReminder: false,
                shenshaMode: 'all', autoBackup: true, utcOffset: null, aiEndpoint: '', aiModel: 'deepseek-chat', aiKey: '',
                searchEndpoint: '', searchKey: '', qaAutoSave: true,
              }),
            }, t('settings.reset')),
          ),
        ),
      )

      let qrSvg = ''
      if (qrOpen && qrPayload) {
        try {
          const qr = qrcode(0, 'M')
          qr.addData(qrPayload)
          qr.make()
          qrSvg = qr.createSvgTag({ cellSize: 5, margin: 2 })
        } catch {
          qrSvg = ''
        }
      }

      return h('div', {
        ref: pageRef,
        className: 'qg-page',
        'data-theme': settings.theme,
        'data-font': settings.font,
        'data-contrast': settings.contrast ? 'high' : 'normal',
        'data-motion': settings.motion ? 'reduced' : 'normal',
        'data-print': settings.printStyle,
      },
        h('style', null, CSS),
        h('div', { className: 'qg-wrap' },
          h('header', { className: 'qg-head' },
            h('div', { className: 'qg-brand' },
              h('div', { className: 'qg-seal' }, t('panel.seal')),
              h('div', null,
                h('h1', { className: 'qg-title' }, t('panel.title')),
                h('p', { className: 'qg-sub' }, t('panel.subtitle')),
              ),
            ),
            h('div', { className: 'qg-headRight' }, h('span', { className: 'qg-overline' }, t('panel.overline'))),
          ),

          h('nav', { className: 'qg-nav', 'aria-label': t('panel.title') },
            [['cast', 'nav.cast'], ['cezi', 'nav.cezi'], ['library', 'nav.library'], ['records', 'nav.records'], ['settings', 'nav.settings']].map(([id, key]) =>
              h('button', {
                key: id,
                type: 'button',
                className: 'qg-navBtn' + (page === id ? ' active' : ''),
                'aria-current': page === id ? 'page' : undefined,
                onClick: () => setPage(id),
              }, t(key)))),
          h('input', {
            ref: fileRef,
            type: 'file',
            accept: '.json,application/json',
            style: { display: 'none' },
            onChange: event => { void importHistory(event) },
          }),

          page === 'cast' ? h('div', { className: 'qg-grid' },
            h('aside', { className: 'qg-card qg-form' },
              h('div', { className: 'qg-tabs', role: 'tablist', 'aria-label': t('panel.title') },
                ['numbers', 'text', 'time', 'coin', 'manual', 'daily'].map(id => tabButton(id, t('mode.' + id))),
              ),

              h('div', { className: 'qg-field' },
                h('div', { className: 'qg-label' },
                  h('b', null, t('form.question')),
                  h('button', {
                    type: 'button',
                    className: 'qg-voice',
                    onClick: startVoice,
                    'aria-label': t('form.voice'),
                  }, '🎙 ' + t('form.voice')),
                ),
                h('input', {
                  className: 'qg-input',
                  type: 'text',
                  maxLength: 80,
                  value: question,
                  placeholder: t('form.questionPlaceholder'),
                  onChange: event => setQuestion(event.target.value),
                }),
                QUESTION_TEMPLATES.filter(item => item.category === category).length
                  ? h('div', { className: 'qg-templateRow' },
                    h('span', null, t('form.templates')),
                    QUESTION_TEMPLATES.filter(item => item.category === category).slice(0, 3).map(item =>
                      h('button', {
                        key: item.text,
                        type: 'button',
                        className: 'qg-template',
                        onClick: () => setQuestion(item.text),
                      }, item.text)),
                  )
                  : null,
              ),

              h('div', { className: 'qg-field' },
                h('div', { className: 'qg-label' }, h('b', null, t('form.category'))),
                h('select', {
                  className: 'qg-select qg-selectFull',
                  value: category,
                  'aria-label': t('form.category'),
                  onChange: event => setCategory(event.target.value),
                }, CATEGORIES.map(item => h('option', { key: item.id, value: item.id }, t(item.key)))),
                h('p', { className: 'qg-foot' }, t('form.categoryHint')),
              ),

              tab === 'numbers'
                ? h('div', { className: 'qg-nums' }, [0, 1, 2].map(numberField))
                : tab === 'text'
                  ? h('div', { className: 'qg-field' },
                    h('div', { className: 'qg-label' },
                      h('b', null, t('form.text')),
                      h('span', null, hanCount + ' / ' + TEXT_MAX),
                    ),
                    h('textarea', {
                      className: 'qg-area',
                      rows: 4,
                      maxLength: 120,
                      value: text,
                      placeholder: t('form.textPlaceholder'),
                      onChange: event => setText(event.target.value),
                    }),
                  )
                  : tab === 'time'
                    ? h('div', { className: 'qg-field' },
                      h('div', { className: 'qg-label' },
                        h('b', null, t('form.time')),
                        h('button', {
                          type: 'button',
                          className: 'qg-ghost',
                          onClick: () => setTimeValue(localDateTimeValue(new Date())),
                        }, t('form.timeNow')),
                      ),
                      h('input', {
                        className: 'qg-input',
                        type: 'datetime-local',
                        value: timeValue,
                        onChange: event => setTimeValue(event.target.value),
                      }),
                      h('p', { className: 'qg-foot' }, t('form.datetimeHint')),
                    )
                    : tab === 'coin'
                      ? h('div', { className: 'qg-coinBox' },
                        h('div', { className: 'qg-coinRow' }, [0, 1, 2].map(index => h('span', {
                          key: index,
                          className: 'qg-coin' + (coinAnim ? ' flip' : ''),
                          style: { animationDelay: (index * 0.08) + 's' },
                        }, '正'))),
                        h('p', null, t('form.coinHint')),
                      )
                      : tab === 'manual'
                        ? h('div', { className: 'qg-manual' },
                          [5, 4, 3, 2, 1, 0].map(index => {
                            const moving = manualChanging.includes(index + 1)
                            return h('div', { className: 'qg-manualRow', key: index },
                              h('span', { className: 'qg-manualLabel' }, String(index + 1)),
                              h('button', {
                                type: 'button',
                                className: 'qg-manualToggle' + (manualLines[index] ? ' yang' : ' yin'),
                                'aria-pressed': manualLines[index] === 1,
                                onClick: () => setManualLines(prev => prev.map((value, at) => (at === index ? (value ? 0 : 1) : value))),
                              }, manualLines[index] ? '阳' : '阴'),
                              h('button', {
                                type: 'button',
                                className: 'qg-manualMove' + (moving ? ' active' : ''),
                                'aria-pressed': moving,
                                onClick: () => setManualChanging(prev => (
                                  moving ? prev.filter(position => position !== index + 1) : prev.concat(index + 1).sort((a, b) => a - b)
                                )),
                              }, moving ? '动' : '静'),
                            )
                          }),
                          h('p', { className: 'qg-foot' }, t('form.manualHint')),
                        )
                        : h('div', { className: 'qg-coinBox' },
                          h('div', { className: 'qg-coinDots', 'aria-hidden': 'true' }, '☯'),
                          h('p', null, t('form.dailyHint')),
                        ),

              error ? h('p', { className: 'qg-error', role: 'alert' }, error) : null,

              h('button', { type: 'button', className: 'qg-primary', onClick: cast },
                tab === 'coin' ? t('form.castCoin')
                  : tab === 'daily' ? t('form.castDaily')
                    : tab === 'time' ? t('form.castTime') : t('form.cast')),

              h('p', { className: 'qg-hint' }, t(
                tab === 'numbers' ? 'form.hintNumbers'
                  : tab === 'text' ? 'form.hintText'
                    : tab === 'time' ? 'form.timeHint'
                      : tab === 'coin' ? 'form.coinHint'
                        : tab === 'manual' ? 'form.manualHint' : 'form.dailyHint',
              )),
              tab === 'text' ? h('p', { className: 'qg-foot' }, t('form.singleNote')) : null,

              h('div', { className: 'qg-history' },
                h('div', { className: 'qg-historyHead' },
                  h('h3', null, t('history.title')),
                  h('div', { className: 'qg-historyTools' },
                    history.length > 0
                      ? h('button', { type: 'button', className: 'qg-ghost', onClick: exportHistory }, t('history.backup'))
                      : null,
                    h('button', {
                      type: 'button',
                      className: 'qg-ghost',
                      onClick: () => { if (fileRef.current) fileRef.current.click() },
                    }, t('history.restore')),
                    history.length > 0
                      ? h('button', { type: 'button', className: 'qg-ghost', onClick: clearHistory }, t('history.clear'))
                      : null,
                  ),
                ),
                historyNote ? h('p', { className: 'qg-historyNote', role: 'status' }, historyNote) : null,
                history.length > 0
                  ? h('div', { className: 'qg-historyList' }, historyRows)
                  : h('p', { className: 'qg-emptyMini' }, t('history.empty')),
                h('p', { className: 'qg-foot qg-historyHint' }, t('history.note')),
              ),

              h('p', { className: 'qg-foot' }, t('panel.foot')),
              h('p', { className: 'qg-foot' }, t('panel.shortcuts')),
            ),

            h('section', { className: 'qg-result', ref: resultRef, 'aria-live': 'polite', tabIndex: -1 }, result),
          ) : page === 'cezi' ? ceziPanel : page === 'library' ? libraryPanel : page === 'records' ? recordsPanel : settingsPanel,

          qrOpen ? h('div', { className: 'qg-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('qr.title') },
            h('div', { className: 'qg-modalCard' },
              h('div', { className: 'qg-modalHead' },
                h('h2', null, t('qr.title')),
                h('button', { type: 'button', className: 'qg-ghost', onClick: () => { setQrOpen(false); setQrCameraOn(false) } }, t('qr.close')),
              ),
              h('p', { className: 'qg-note' }, t('qr.hint')),
              qrSvg
                ? h('div', { className: 'qg-qrBox', dangerouslySetInnerHTML: { __html: qrSvg } })
                : h('p', { className: 'qg-error' }, t('qr.importFailed')),
              qrCameraOn ? h('video', { ref: qrVideoRef, className: 'qg-video', muted: true, playsInline: true }) : null,
              h('textarea', {
                className: 'qg-area qg-qrCode',
                readOnly: true,
                value: qrPayload,
                'aria-label': t('qr.copy'),
              }),
              h('div', { className: 'qg-actions' },
                h('button', { type: 'button', className: 'qg-secondary', onClick: copyQr }, t('qr.copy')),
                h('button', {
                  type: 'button',
                  className: 'qg-secondary',
                  onClick: () => setQrCameraOn(value => !value),
                }, qrCameraOn ? t('qr.stopCamera') : t('qr.camera')),
                h('label', { className: 'qg-secondary qg-fileLabel' },
                  t('qr.scan'),
                  h('input', {
                    type: 'file',
                    accept: 'image/*',
                    style: { display: 'none' },
                    onChange: event => { void scanQr(event) },
                  }),
                ),
              ),
              h('textarea', {
                className: 'qg-area',
                rows: 3,
                value: qrImport,
                placeholder: t('qr.importPlaceholder'),
                onChange: event => setQrImport(event.target.value),
              }),
              h('div', { className: 'qg-actions' },
                h('button', { type: 'button', className: 'qg-secondary', onClick: () => importQrText(qrImport) }, t('qr.import')),
                h('button', { type: 'button', className: 'qg-ghost', onClick: () => { setQrOpen(false); setQrCameraOn(false) } }, t('common.cancel')),
              ),
              qrMsg ? h('p', { className: 'qg-error' }, qrMsg) : null,
            ),
          ) : null,
        ),
      )
    }

    const ADVICE_KEY = {
      good: 'result.adviceGood',
      even: 'result.adviceEven',
      hard: 'result.adviceHard',
    }

    // ── registration ────────────────────────────────────────────────────────
    const inject = ['slots', 'locale']

    function apply(ctx) {
      const t = ctx.locale.bind(NS)

      ctx.effect(
        () => ctx.locale.register(NS, { en: DICT.en, zh: DICT.zh }),
        'qigua: dictionaries',
      )

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 23,
        label: () => t('entry.label'),
      }, QiguaGlyph))

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
      }, () => h(QiguaPanel, { ctx, t })))
    }

    return { inject, apply }
  },
})
