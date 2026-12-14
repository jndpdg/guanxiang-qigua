
    // 鈹€鈹€ helpers 鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€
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

    /** 鍒濅節 / 涓婂叚 style label for the moving line. */
    function lineLabel(lines, moving) {
      const yang = lines[moving - 1] === 1
      if (moving === 1) return yang ? '鍒濅節' : '鍒濆叚'
      if (moving === 6) return yang ? '涓婁節' : '涓婂叚'
      return (yang ? '涔? : '鍏?) + CN_POS[moving]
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
      if (md >= 204 && md < 306) return '瀵?
      if (md >= 306 && md < 405) return '鍗?
      if (md >= 405 && md < 506) return '杈?
      if (md >= 506 && md < 606) return '宸?
      if (md >= 606 && md < 707) return '鍗?
      if (md >= 707 && md < 808) return '鏈?
      if (md >= 808 && md < 908) return '鐢?
      if (md >= 908 && md < 1008) return '閰?
      if (md >= 1008 && md < 1107) return '鎴?
      if (md >= 1107 && md < 1207) return '浜?
      if (md >= 1207 || md < 106) return '瀛?
      return '涓?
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
      const yearStem = '鐢蹭箼涓欎竵鎴婂繁搴氳緵澹櫢'.indexOf(yearGZ[0])
      const branch = monthBranchPrecise(date)
      const offset = MONTH_BRANCHES.indexOf(branch)
      const start = (yearStem % 5) * 2 + 2
      const stem = '鐢蹭箼涓欎竵鎴婂繁搴氳緵澹櫢'[(start + Math.max(offset, 0)) % 10]
      return stem + branch
    }

    function dayPillar(date) {
      return dayGanZhi(date)
    }

    function hourPillar(date) {
      const hour = date.getHours()
      const branchIndex = Math.floor(((hour + 1) % 24) / 2)
      const branch = '瀛愪笐瀵呭嵂杈板烦鍗堟湭鐢抽厜鎴屼亥'[branchIndex]
      const dayGZ = dayGanZhi(date)
      const dayStem = '鐢蹭箼涓欎竵鎴婂繁搴氳緵澹櫢'.indexOf(dayGZ[0])
      const stem = '鐢蹭箼涓欎竵鎴婂繁搴氳緵澹櫢'[((dayStem % 5) * 2 + branchIndex) % 10]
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
        const monthNames = ['姝?, '浜?, '涓?, '鍥?, '浜?, '鍏?, '涓?, '鍏?, '涔?, '鍗?, '鍐?, '鑵?]
        const dayNames = ['鍒濅竴', '鍒濅簩', '鍒濅笁', '鍒濆洓', '鍒濅簲', '鍒濆叚', '鍒濅竷', '鍒濆叓', '鍒濅節', '鍒濆崄',
          '鍗佷竴', '鍗佷簩', '鍗佷笁', '鍗佸洓', '鍗佷簲', '鍗佸叚', '鍗佷竷', '鍗佸叓', '鍗佷節', '浜屽崄',
          '寤夸竴', '寤夸簩', '寤夸笁', '寤垮洓', '寤夸簲', '寤垮叚', '寤夸竷', '寤垮叓', '寤夸節', '涓夊崄']
        return {
          year: lunarYear,
          month,
          day: day - starts[index] + 1,
          leap,
          monthName: (leap ? '闂? : '') + monthNames[month - 1] + '鏈?,
          dayName: dayNames[day - starts[index]] || String(day - starts[index] + 1),
        }
      }
      return null
    }

    function trueSolarDate(date, longitude) {      const month = date.getMonth() + 1
      const day = date.getDate()
      const start = new Date(date.getFullYear(), 0, 1)
      const dayOfYear = Math.floor((date - start) / 86400000) + 1
      const b = 2 * Math.PI * (dayOfYear - 81) / 364
      const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
      const standardMeridian = 15 * (-date.getTimezoneOffset() / 60)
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

    function astronomyFor(date, longitude, useTrueSolar) {
      const solarDate = useTrueSolar ? trueSolarDate(date, longitude) : date
      const terms = latestTerm(date)
      return {
        solarDate,
        currentTerm: terms.current,
        nextTerm: terms.next,
        monthBranch: monthBranchPrecise(date),
        lunar: solarToLunar(date),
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
      const season = ['瀵?, '鍗?, '杈?].includes(branch) ? '鏄?
        : ['宸?, '鍗?, '鏈?].includes(branch) ? '澶?
          : ['鐢?, '閰?, '鎴?].includes(branch) ? '绉? : '鍐?
      let strength
      if (element === seasonElement) strength = '鏃?
      else if (GENERATES[seasonElement] === element) strength = '鐩?
      else if (GENERATES[element] === seasonElement) strength = '浼?
      else if (OVERCOMES[element] === seasonElement) strength = '鍥?
      else strength = '姝?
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
      return hexagram.judgement.replace('涔撅紝鏈崷銆?, '涔撅細').replace('鍧わ紝鏈崷銆?, '鍧わ細')
    }

    function lineText(hexagram, position, english = false) {
      const translated = ENGLISH[String(hexagram.n)]
      if (english && translated && translated.lines[position - 1]) return translated.lines[position - 1]
      return hexagram.lines[position - 1]
    }

    function cleanTuan(text) {
      return String(text || '').replace(/^褰朳锔?锛歖\s*/, '')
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

    /** Read the moving line's own wording: 鍚?/ 鍑?/ 鎮?/ 鍚?and friends. */
    function lineToneOf(text) {
      const source = String(text || '')
      const withoutRegretGone = source.replace(/鎮斾骸/g, '')
      const positive = ['鍏冨悏', '澶у悏', '缁堝悏', '鍚?, '鏃犲拵', '鍒?, '浜?].filter(word => source.includes(word)).length
      const negative = ['鍑?, '鍘?, '鍚?, '鎮?].filter(word => withoutRegretGone.includes(word)).length
      if (positive > negative) return 'good'
      if (negative > positive) return 'hard'
      return 'even'
    }

    function buildInterpretation(core, view, t) {
      const primaryReading = READINGS[view.primary.name] || { key: '', summary: '', advice: '' }
      const nuclearReading = READINGS[view.nuclear.name] || { key: '', summary: '', advice: '' }
      const changedReading = READINGS[view.changed.name] || { key: '', summary: '', advice: '' }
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
        ? t('result.noMoving') + ' 路 ' + t('result.ruleNoMoving')
        : changing.length === 1
          ? labels[0] + '锛? + t('result.position.' + changing[0])
          : t('result.movingLines', { lines: labels.join('銆?) }) + ' 路 ' + t(ruleKey)
      const category = CATEGORIES.find(item => item.id === core.category) || CATEGORIES[0]
      const date = new Date(core.createdAt || Date.now())
      const bodySeason = seasonInfo(view.body.element, date)
      const useSeason = seasonInfo(view.use.element, date)
      const overallScore = Math.max(5, Math.min(95, Math.round(
        50 + (REL_SCORE[view.relation] + REL_SCORE[view.changedRelation]) * 7 + (TONE_SCORE[lineTone] - 1) * 10,
      )))
      const finalReading = [
        t('result.primary') + ' ' + view.primary.name + '锛? + primaryReading.key + '锛夛細' + primaryReading.summary,
        t('result.nuclear') + ' ' + view.nuclear.name + '锛? + nuclearReading.key + '锛夛細' + nuclearReading.summary,
        t('result.changed') + ' ' + view.changed.name + '锛? + changedReading.key + '锛夛細' + changedReading.summary,
        t('result.bodyUse') + '锛? + t(REL_KEY[view.relation]).replace(/[銆?]$/, '') + '锛? +
          t(REL_KEY[view.changedRelation]).replace(/[銆?]$/, '') + '銆?,
        t('result.moving') + '锛? + lineNote,
        t('result.conclusion') + '锛? + t('result.conclusion' + combined[0].toUpperCase() + combined.slice(1)),
        t('result.do') + '锛? + primaryReading.advice + ' ' + t('result.guard') + '锛? + changedReading.advice,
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
            rel: t(REL_KEY[view.relation]).replace(/[銆?]$/, ''),
            changed: t(REL_KEY[view.changedRelation]).replace(/[銆?]$/, ''),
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
        advice: primaryReading.advice,
        guard: changedReading.advice,
      }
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

    function coinCore(question, category, t) {
      const throws = []
      for (let i = 0; i < 6; i += 1) {
        const coins = []
        for (let j = 0; j < 3; j += 1) coins.push(Math.random() < 0.5 ? 3 : 2)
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
            coins: item.coins.join('路'),
            value: item.value,
            changing: moves ? tr(t, 'deriv.coinChanging', { side }) : t('deriv.coinStatic'),
          }))
        })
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
        const lineText = core.lines.map((bit, index) => (index + 1) + (bit ? '闃? : '闃?)).join('銆?)
        const changing = core.changing && core.changing.length
          ? core.changing.map(position => lineLabel(core.lines, position)).join('銆?)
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
      const week = ['鏃?, '涓€', '浜?, '涓?, '鍥?, '浜?, '鍏?][date.getDay()]
      return pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' 鍛? + week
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
        lines.push(
          'BEGIN:VEVENT',
          'UID:qigua-' + Date.now() + '-' + index + '@local',
          'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'),
          'DTSTART;VALUE=DATE:' + icsDate(item.date),
          'DTEND;VALUE=DATE:' + icsDate(new Date(item.date.getTime() + 86400000)),
          'SUMMARY:' + summary + ' 路 ' + item.gz,
          'DESCRIPTION:' + (item.reason === 'branch' ? '鍊煎姩鐖讳箣鏀? : '鍚堢敤绁炰簲琛?),
          'END:VEVENT',
        )
      })
      lines.push('END:VCALENDAR')
      return lines.join('\r\n')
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

    // 鈹€鈹€ history 鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€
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
          note: typeof entry.note === 'string' ? entry.note : '',
          id: (typeof entry.id === 'string' && entry.id)
            ? entry.id
            : 'import-' + entry.createdAt.toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          createdAt: Number(entry.createdAt),
        })
      }
      return entries.sort((a, b) => b.createdAt - a.createdAt)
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
          longitude: parsed && Number.isFinite(parsed.longitude) ? parsed.longitude : 120,
          trueSolar: parsed ? parsed.trueSolar !== false : true,
          sound: parsed ? parsed.sound !== false : true,
          printStyle: parsed && ['card', 'detail', 'study'].includes(parsed.printStyle) ? parsed.printStyle : 'card',
        }
      } catch {
        return {
          theme: 'auto', font: 'normal', script: 'simp', contrast: false, motion: false,
          longitude: 120, trueSolar: true, sound: true, printStyle: 'card',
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

    // 鈹€鈹€ view atoms 鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€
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

    // 鈹€鈹€ panel 鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€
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
      const [settings, setSettings] = useState(readSettings)
      const [geoNote, setGeoNote] = useState('')
      const [librarySearch, setLibrarySearch] = useState('')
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
      const [recordSearch, setRecordSearch] = useState('')
      const [recordFilter, setRecordFilter] = useState('all')
      const [recordCategory, setRecordCategory] = useState('all')
      const [editingNote, setEditingNote] = useState(null)
      const [noteDraft, setNoteDraft] = useState('')
      const resultRef = useRef(null)
      const pageRef = useRef(null)
      const fileRef = useRef(null)

      const view = useMemo(() => (reading ? present(reading) : null), [reading])
      const isEnglish = t('punct.colon') !== '锛?
      const interpretation = useMemo(
        () => (reading && view ? buildInterpretation(reading, view, t) : null),
        [reading, view, t],
      )
      const derivations = useMemo(() => (reading ? derivationItems(reading, t) : []), [reading, t])
      const hanCount = useMemo(() => Array.from(text).filter(isHan).length, [text])

      useEffect(() => { writeSettings(settings) }, [settings])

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
      }, [])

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
            const date = settings.trueSolar ? trueSolarDate(picked, settings.longitude) : picked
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

      const reset = useCallback(() => {
        setReading(null)
        setError('')
        setToast('')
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
        derivations.forEach(item => lines.push('路 ' + item))
        const read = buildInterpretation(reading, view, t)
        lines.push(t('result.reading') + colon)
        lines.push('路 ' + read.primary.key + '锛? + read.primary.summary)
        read.stages.forEach(stage => lines.push('路 ' + stage.label + '锛? + stage.key + '锛? + stage.summary))
        lines.push('路 ' + read.lineNote)
        lines.push('路 ' + read.bodyUseNote)
        lines.push(t('result.conclusion') + colon + read.conclusion)
        lines.push(t('result.do') + colon + read.advice)
        lines.push(t('result.guard') + colon + read.guard)
        lines.push(
          t('result.primary') + colon + view.primary.name + ' ' + view.primary.symbol +
          '锛? + tr(t, 'result.hexNo', { n: view.primary.n }) + '锛?,
        )
        lines.push(t('result.judgement') + colon + cleanJudgement(view.primary, isEnglish))
        const movingLabels = view.changing.map(position => lineLabel(reading.lines, position))
        const movingTexts = view.changing.map(position => lineText(view.primary, position, isEnglish))
        lines.push(t('result.moving') + colon + (view.changing.length
          ? movingLabels.join('銆?) + '銆€' + movingTexts.join(' / ')
          : t('result.noMoving')))
        lines.push(t('result.rule') + colon + (interpretation ? interpretation.ruleText : ''))
        lines.push(t('result.category') + colon + (interpretation ? interpretation.categoryLabel : ''))
        lines.push(t('result.timing') + colon + (interpretation ? interpretation.timing : ''))
        lines.push(
          t('result.changed') + colon + view.changed.name + ' ' + view.changed.symbol +
          '锛? + tr(t, 'result.hexNo', { n: view.changed.n }) + '锛?,
        )
        lines.push(t('result.judgement') + colon + cleanJudgement(view.changed, isEnglish))
        lines.push(t('result.related') + colon + t('result.opposite') + colon + view.opposite.name +
          '锛? + t('result.reversed') + colon + view.reversed.name +
          '锛? + t('result.swapped') + colon + view.swapped.name)
        lines.push(t('result.bodyUse') + colon + t('result.body') + colon + view.body.name + view.body.element +
          '锛? + t('result.use') + colon + view.use.name + view.use.element)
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

      const exportWallpaper = useCallback(() => {
        if (!view || !interpretation) return
        try {
          const canvas = document.createElement('canvas')
          canvas.width = 1440
          canvas.height = 2560
          const ctx = canvas.getContext('2d')
          if (!ctx) throw new Error('canvas')
          const gradient = ctx.createLinearGradient(0, 0, 0, 2560)
          gradient.addColorStop(0, '#f5eee2')
          gradient.addColorStop(1, '#e9dfcd')
          ctx.fillStyle = gradient
          ctx.fillRect(0, 0, 1440, 2560)
          ctx.strokeStyle = '#c9b99f'
          ctx.lineWidth = 3
          ctx.strokeRect(64, 64, 1312, 2432)
          ctx.fillStyle = '#9c8f7b'
          ctx.font = '500 32px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText('瑙傝薄璧峰崷 路 GUAN XIANG', 110, 150)
          drawHexagram(ctx, view.primary.pattern, view.changing, 420, 380, 600, 76, '#2a2117', '#a86535')
          ctx.fillStyle = '#2a2117'
          ctx.font = '600 150px "Songti SC","STSong","SimSun",serif'
          ctx.fillText(view.primary.name, 110, 1420)
          ctx.font = '400 44px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillStyle = '#8f8069'
          ctx.fillText(view.primary.pinyin.toUpperCase() + ' 路 ' + tr(t, 'result.hexNo', { n: view.primary.n }), 116, 1490)
          ctx.fillStyle = '#2a2117'
          ctx.font = '400 48px "Songti SC","STSong","SimSun",serif'
          const end = wrapCanvasText(ctx, cleanJudgement(view.primary, isEnglish), 110, 1600, 1200, 72, 6)
          ctx.fillStyle = '#9c6a32'
          ctx.font = '600 58px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText(interpretation.primary.key, 110, end + 90)
          ctx.fillStyle = '#6d6253'
          ctx.font = '400 40px "PingFang SC","Microsoft YaHei",sans-serif'
          wrapCanvasText(ctx, interpretation.primary.summary, 110, end + 170, 1200, 64, 6)
          ctx.fillStyle = '#9c6a32'
          ctx.font = '600 110px "Songti SC","STSong","SimSun",serif'
          ctx.fillText(String(interpretation.overallScore), 1120, 2330)
          ctx.fillStyle = '#8f8069'
          ctx.font = '400 30px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillText(t('result.overallScore'), 1110, 2380)
          ctx.fillText(t('result.disclaimer'), 110, 2420)
          canvas.toBlob(blob => {
            if (!blob) { setToast(t('result.shareFailed')); return }
            downloadBlob(blob, 'qigua-wallpaper-' + view.primary.name + '.png')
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
          ctx.fillText('瑙傝薄璧峰崷 路 GUAN XIANG', 84, 110)
          ctx.fillStyle = '#2a2117'
          ctx.font = '600 56px "Songti SC","STSong","SimSun",serif'
          ctx.fillText(view.primary.name, 84, 210)
          ctx.font = '400 24px "PingFang SC","Microsoft YaHei",sans-serif'
          ctx.fillStyle = '#8f8069'
          ctx.fillText(view.primary.pinyin.toUpperCase() + ' 路 ' + tr(t, 'result.hexNo', { n: view.primary.n }), 88, 250)
          drawHexagram(ctx, view.primary.pattern, view.changing, 84, 300, 230, 30, '#2a2117', '#b06a2b')
          ctx.fillStyle = '#2a2117'
          ctx.font = '400 27px "Songti SC","STSong","SimSun",serif'
          let cursor = 330
          cursor = wrapCanvasText(ctx, cleanJudgement(view.primary, isEnglish), 390, 330, 590, 44, 6)
          if (reading.question) {
            ctx.fillStyle = '#8f8069'
            ctx.font = '400 22px "PingFang SC","Microsoft YaHei",sans-serif'
            ctx.fillText(t('result.questionLabel') + '锛? + reading.question, 88, Math.max(cursor, 520) + 20)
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
            settings.longitude, settings.trueSolar,
          )
          ctx.fillStyle = '#8f8069'
          ctx.font = '400 19px "PingFang SC","Microsoft YaHei",sans-serif'
          const metaY = y + 40
          ctx.fillText(
            t('result.fourPillars') + ' ' + astro.pillars.year + ' 路 ' + astro.pillars.month + ' 路 ' +
            astro.pillars.day + ' 路 ' + astro.pillars.hour + '銆€' +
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
          ctx.fillText('OFFLINE 路 ' + new Date().toLocaleDateString(), 760, 1340)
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
          view.primary.name + '銆? + cleanJudgement(view.primary, isEnglish),
          interpretation.primary.key + '銆? + interpretation.primary.summary,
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
            placeholder: '鈥?,
            value: nums[index],
            'aria-label': t(labels[index]) + ' 路 ' + t(roles[index]),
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
          title: preview.primary.name + ' 鈫?' + preview.changed.name + ' 路 ' + meta,
        },
          h('span', { className: 'qg-historyMark' }, preview.primary.name.slice(0, 1)),
          h('span', { className: 'qg-historyBody' },
            h('span', { className: 'qg-historyName' },
              (entry.favorite ? '鈽?' : '') + (entry.verified ? '鉁?' : '') +
              preview.primary.name + ' 鈫?' + preview.changed.name,
            ),
            h('span', { className: 'qg-historyMeta' }, timestamp(entry.createdAt) + ' 路 ' + meta),
          ),
        )
      }).filter(Boolean)

      const updateEntry = useCallback((id, patch) => {
        commitHistory(history.map(entry => (entry.id === id ? { ...entry, ...patch } : entry)))
      }, [history, commitHistory])

      const exportCsv = useCallback(() => {
        if (!history.length) return
        const escape = value => '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'
        const header = ['createdAt', 'mode', 'category', 'question', 'primary', 'changed', 'moving', 'favorite', 'verified', 'note']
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

      const locate = useCallback(() => {        if (!navigator.geolocation) {
          setGeoNote(t('settings.locateFailed'))
          return
        }
        navigator.geolocation.getCurrentPosition(
          position => {
            const longitude = Math.round(position.coords.longitude * 10) / 10
            setSettings(current => ({ ...current, longitude }))
            setGeoNote(tr(t, 'settings.located', { n: longitude }))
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
        const useGodText = !useGod ? t('result.useGodGeneral')
          : useGodRows.length
            ? useGodRows.map(row => tr(t, 'result.useGodRow', { pos: row.position, relative: row.relative, score: row.score })).join('锛?)
            : useGodFu.length
              ? useGodFu.map(item => tr(t, 'result.useGodFu', { relative: item.relative, gz: item.ganZhi, pos: item.position })).join('锛?)
              : t('result.useGodNone')
        const astroDate = reading.timestamp ? new Date(reading.timestamp) : new Date(reading.createdAt || Date.now())
        const astro = astronomyFor(astroDate, settings.longitude, settings.trueSolar)
        const nextJieOrder = astro.nextTerm ? JIE_INDICES.indexOf(astro.nextTerm.index) : -1
        const nextJieBranch = nextJieOrder >= 0 ? JIE_BRANCHES[nextJieOrder] : ''
        const hoursToNextTerm = astro.nextTerm ? (astro.nextTerm.time - astroDate) / 3600000 : Infinity
        const movingRow = six && view.changing.length ? six.rows.find(row => row.moving) : null
        const timingList = timingCandidates(astroDate, movingRow ? movingRow.ganZhi.slice(-1) : '', view.use.element)
        const movingLabels = view.changing.map(position => lineLabel(reading.lines, position))
        const movingBadge = view.changing.length === 0
          ? t('result.noMoving')
          : view.changing.length === 1
            ? tr(t, 'result.movingAt', { n: view.changing[0] })
            : tr(t, 'result.movingLines', { lines: movingLabels.join('銆?) })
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
              h('div', { className: 'qg-kicker' }, t('result.primary') + ' 路 ' + tr(t, 'result.hexNo', { n: primary.n })),
              h('h2', { className: 'qg-hexName' }, primary.name, h('span', { className: 'sym' }, primary.symbol)),
              h('div', { className: 'qg-pinyin' }, primary.pinyin),
              h('p', { className: 'qg-judge' }, cleanJudgement(primary, isEnglish)),
              h('div', { className: 'qg-badges' },
                h('span', { className: 'qg-badge' }, t('result.body') + ' ' + view.body.name + ' 路 ' + view.body.element),
                h('span', { className: 'qg-badge' }, t('result.use') + ' ' + view.use.name + ' 路 ' + view.use.element),
                h('span', { className: 'qg-badge' }, movingBadge),
                h('span', { className: 'qg-badge' }, interpretation.categoryLabel),
                h('span', { className: 'qg-badge tone-' + view.tone }, t('result.bodyUse') + ' 路 ' + t(toneKey)),
              ),
              reading.question
                ? h('p', { className: 'qg-question' }, h('b', null, t('result.questionLabel')), ' 路 ' + reading.question)
                : null,
              h('div', { className: 'qg-actions' },
                h('button', { type: 'button', className: 'qg-secondary', onClick: copy }, t('result.copy')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: shareImage }, t('result.share')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: exportWallpaper }, t('result.wallpaper')),
                h('button', { type: 'button', className: 'qg-secondary', onClick: openQr }, t('result.qr')),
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
                  }, t('result.lineTone') + ' 路 ' + t('result.lineTone.' + interpretation.lineTone)),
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
                t('result.conclusion') + ' 路 ' + t('result.combined') + ' ' +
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
                    h('summary', null, t('result.xiang') + ' 路 ' + t('result.plain')),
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
            h('p', { className: 'qg-note' }, interpretation.lineNote + ' 路 ' + interpretation.ruleText),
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
            h('p', { className: 'qg-advice' }, h('b', null, t('result.advice') + ' 路 ' + t(toneKey) + t('punct.colon')), ' ', t(ADVICE_KEY[view.tone])),
          ),

          section(7, t('result.image'),
            h('div', { className: 'qg-imageGrid' },
              [view.upper, view.lower].map(trigram => h('div', { className: 'qg-triCard', key: trigram.n },
                h('div', { className: 'qg-triCardHead' },
                  h('span', { className: 'qg-triSymbol' }, trigram.symbol),
                  h('strong', null, trigram.name),
                  h('span', { className: 'qg-triTagText' }, trigram.nature),
                ),
                h('p', null, trigram.nature + ' 路 ' + trigram.element + ' 路 ' + trigram.family),
                h('p', null, trigram.body + ' 路 ' + trigram.animal + ' 路 ' + trigram.direction + ' 路 ' + trigram.season),
              )),
            ),
          ),

          six ? section(8, t('result.liuyao'),
            h('p', { className: 'qg-note' },
              t('result.palace') + t('punct.colon') + six.palace.palace + ' 路 ' + six.palace.element + ' 路 ' + six.palace.generation +
              '銆€' + t('result.day') + t('punct.colon') + six.dayGZ +
              '銆€' + t('result.xunKong') + t('punct.colon') + six.kong.join('')),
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
                  h('td', null, row.shensha.join('路') || '鈥?),
                  h('td', null, row.stage || '鈥?),
                  h('td', null, row.moving ? t('result.movingShort') : t('result.staticShort')),
                  h('td', null, (row.changedRelative || '鈥?) + (row.changedTransform ? ' 路 ' + row.changedTransform : '')),
                ))),
              ),
            ),
            h('p', { className: 'qg-note' },
              t('result.triad') + t('punct.colon') + (six.triad || t('result.noneText')) +
              '銆€' + t('result.sixHe') + t('punct.colon') + (six.sixPairs.join('銆?) || t('result.noneText')) +
              '銆€' + t('result.monthBreak') + t('punct.colon') +
              (six.monthBreaks.length ? six.monthBreaks.join('銆?) : t('result.noneText')) +
              '銆€' + t('result.dayBreak') + t('punct.colon') +
              (six.dayBreaks.length ? six.dayBreaks.join('銆?) : t('result.noneText'))),
            h('p', { className: 'qg-note' },
              t('result.fuShen') + t('punct.colon') +
              (six.fuShen.length
                ? six.fuShen.map(item => item.relative + ' ' + item.ganZhi + '锛? + item.position + '锛?).join('锛?)
                : t('result.fuShenNone'))),
            h('p', { className: 'qg-note' }, tr(t, 'result.positionAnalysis', {
              proper: positions.proper.length ? positions.proper.join('銆?) : t('result.noneText'),
              center: positions.centers.length ? positions.centers.join('銆?) : t('result.noneText'),
              resonance: positions.responses.length ? positions.responses.join('銆?) : t('result.noneText'),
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
                  : '鈥?)),
              h('span', null, t('result.nextTerm') + t('punct.colon') +
                (astro.nextTerm
                  ? tr(t, 'result.termLine', { name: TERM_NAMES[astro.nextTerm.index], time: formatDateTime(astro.nextTerm.time) })
                  : '鈥?)),
              h('span', null, t('result.monthBranch') + t('punct.colon') + astro.monthBranch),
              astro.lunar
                ? h('span', null, t('result.lunar') + t('punct.colon') +
                  astro.lunar.monthName + astro.lunar.dayName + '锛? + astro.lunar.year + '锛?)
                : null,
              h('span', null, t('result.solarTime') + t('punct.colon') + formatDateTime(astro.solarDate)),
              h('span', null, tr(t, 'result.longitudeUsed', { n: settings.longitude })),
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
            timingList.length
              ? h('div', null,
                h('div', { className: 'qg-timingDates' },
                  timingList.map(item => h('div', { className: 'qg-timingDate', key: item.gz + item.date.getTime() },
                    h('strong', null, formatDate(item.date)),
                    h('span', null, item.gz),
                    h('em', null, t(item.reason === 'branch' ? 'result.reasonBranch' : 'result.reasonElement')),
                  )),
                ),
                h('div', { className: 'qg-actions' },
                  h('button', {
                    type: 'button',
                    className: 'qg-secondary',
                    onClick: () => downloadBlob(
                      new Blob([buildIcs(timingList, '瑙傝薄璧峰崷搴旀湡')], { type: 'text/calendar;charset=utf-8' }),
                      'qigua-timing.ics',
                    ),
                  }, t('result.exportIcs')),
                ),
              )
              : h('p', { className: 'qg-note' }, t('result.timingNone')),
          ),

          section(11, t('result.finalReading'),
            h('div', { className: 'qg-overall' },
              h('div', { className: 'qg-scoreBox' },
                h('strong', null, String(interpretation.overallScore)),
                h('span', null, t('result.overallScore')),
              ),
              h('div', null,
                h('p', { className: 'qg-useGod' },
                  h('b', null, t('result.useGod') + t('punct.colon')),
                  (useGod ? useGod + ' 路 ' : '') + useGodText,
                ),
                h('p', { className: 'qg-finalText' }, interpretation.finalReading),
              ),
            ),
            h('p', { className: 'qg-note' }, t('result.scoreHint')),
          ),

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
        h('p', null, trigram.nature + ' 路 ' + trigram.element + ' 路 ' + trigram.family),
        h('p', null, trigram.body + ' 路 ' + trigram.animal + ' 路 ' + trigram.direction + ' 路 ' + trigram.season),
      )

      let libraryDetailPanel = null
      if (libraryDetail) {
        const lowerTri = trigramOf(libraryDetail.pattern.slice(0, 3))
        const upperTri = trigramOf(libraryDetail.pattern.slice(3))
        libraryDetailPanel = h('div', { className: 'qg-libraryDetail' },
          h('div', { className: 'qg-pageHead' },
            h('div', null,
              h('h2', null, libraryDetail.name + ' ' + libraryDetail.symbol),
              h('p', null, libraryDetail.pinyin + ' 路 ' + tr(t, 'result.hexNo', { n: libraryDetail.n })),
            ),
            h('button', { type: 'button', className: 'qg-ghost', onClick: () => setLibraryDetail(null) }, t('library.close')),
          ),
          h('div', { className: 'qg-libraryDetailTop' },
            h(HexLines, { lines: libraryDetail.pattern }),
            h('div', null,
              h('p', { className: 'qg-classic' }, cleanJudgement(libraryDetail, isEnglish)),
              h('p', { className: 'qg-tuan' }, cleanTuan(libraryDetail.tuan)),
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

      const palaceRows = ['涔?, '鍏?, '绂?, '闇?, '宸?, '鍧?, '鑹?, '鍧?].map(palaceName => {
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
          if (cell === '鈽?) {
            return h('div', { className: 'qg-baguaCenter', key: index }, '鈽?)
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
            }, hexagram.name) : '鈥?,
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
              h('th', null, row.palace + ' 路 ' + row.element),
              row.cells.map((hexagram, index) => h('td', { key: index },
                hexagram ? h('button', {
                  type: 'button',
                  className: 'qg-palaceCell',
                  onClick: () => setLibraryDetail(hexagram),
                }, hexagram.name) : '鈥?,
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
            h('span', { className: 'qg-messageBranch' }, item.branch + '鏈?),
            h('strong', null, item.name),
            item.hexagram ? h(HexLines, { lines: item.hexagram.pattern }) : null,
          )),
        ),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.terms')), h('p', null, String(termYear)))),
        h('p', { className: 'qg-note' },
          t('library.solarHex') + t('punct.colon') +
          (activeTerm ? TERM_NAMES[activeTerm.index] : '鈥?) + ' 鈫?' +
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
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.cases')))),
        h('div', { className: 'qg-caseList' },
          CASES.map(item => h('div', { className: 'qg-case', key: item.title },
            h('strong', null, item.title),
            h('p', null, item.text),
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
          (quizMistakes.length ? quizMistakes.join('銆?) : t('library.noMistakes'))),
        h('div', { className: 'qg-pageHead qg-subHead' }, h('div', null, h('h2', null, t('library.glossary')))),
        h('div', { className: 'qg-glossary' },
          GLOSSARY.map(([term, text]) => h('div', { className: 'qg-glossaryItem', key: term },
            h('strong', null, term),
            h('p', null, text),
          )),
        ),
      )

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
                    h('strong', null, preview.primary.name + ' 鈫?' + preview.changed.name),
                    h('span', null, timestamp(entry.createdAt) + ' 路 ' + t(category.key) + ' 路 ' + entryMeta(entry)),
                  ),
                ),
                h('div', { className: 'qg-recordTools' },
                  h('button', {
                    type: 'button',
                    className: 'qg-iconBtn' + (entry.favorite ? ' active' : ''),
                    title: entry.favorite ? t('records.favoriteOn') : t('records.favoriteOff'),
                    onClick: () => updateEntry(entry.id, { favorite: !entry.favorite }),
                  }, entry.favorite ? '鈽? : '鈽?),
                  h('button', {
                    type: 'button',
                    className: 'qg-iconBtn' + (entry.verified ? ' active' : ''),
                    title: entry.verified ? t('records.unmarkVerified') : t('records.markVerified'),
                    onClick: () => updateEntry(entry.id, { verified: !entry.verified }),
                  }, entry.verified ? '鉁? : '鈼?),
                  h('button', {
                    type: 'button',
                    className: 'qg-ghost',
                    onClick: () => {
                      setEditingNote(editing ? null : entry.id)
                      setNoteDraft(entry.note || '')
                    },
                  }, t('records.note')),
                  h('button', {
                    type: 'button',
                    className: 'qg-ghost',
                    onClick: () => { commitHistory(history.filter(item => item.id !== entry.id)); setHistoryNote(t('records.delete')) },
                  }, t('records.delete')),
                ),
              ),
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
            h('span', null, t('settings.longitude')),
            h('div', { className: 'qg-longitudeRow' },
              h('input', {
                className: 'qg-input qg-longitude',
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
              h('button', { type: 'button', className: 'qg-ghost', onClick: locate }, t('settings.locate')),
            ),
          ),
          h('p', { className: 'qg-foot' }, t('settings.longitudeHint')),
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
        ),
        h('div', { className: 'qg-settingsGroup' },
          h('h3', null, t('settings.data')),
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
          h('p', { className: 'qg-muted' }, t('settings.privacy')),
          h('p', { className: 'qg-muted' }, t('settings.license')),
          h('p', { className: 'qg-muted' }, t('settings.healthNote')),
          h('div', { className: 'qg-actions' },
            h('button', {
              type: 'button',
              className: 'qg-ghost',
              onClick: () => setSettings({
                theme: 'auto', font: 'normal', script: 'simp', contrast: false, motion: false,
                longitude: 120, trueSolar: true, sound: true, printStyle: 'card',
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
            [['cast', 'nav.cast'], ['library', 'nav.library'], ['records', 'nav.records'], ['settings', 'nav.settings']].map(([id, key]) =>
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
                h('div', { className: 'qg-label' }, h('b', null, t('form.question'))),
                h('input', {
                  className: 'qg-input',
                  type: 'text',
                  maxLength: 80,
                  value: question,
                  placeholder: t('form.questionPlaceholder'),
                  onChange: event => setQuestion(event.target.value),
                }),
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
                        }, '姝?))),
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
                              }, manualLines[index] ? '闃? : '闃?),
                              h('button', {
                                type: 'button',
                                className: 'qg-manualMove' + (moving ? ' active' : ''),
                                'aria-pressed': moving,
                                onClick: () => setManualChanging(prev => (
                                  moving ? prev.filter(position => position !== index + 1) : prev.concat(index + 1).sort((a, b) => a - b)
                                )),
                              }, moving ? '鍔? : '闈?),
                            )
                          }),
                          h('p', { className: 'qg-foot' }, t('form.manualHint')),
                        )
                        : h('div', { className: 'qg-coinBox' },
                          h('div', { className: 'qg-coinDots', 'aria-hidden': 'true' }, '鈽?),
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
          ) : page === 'library' ? libraryPanel : page === 'records' ? recordsPanel : settingsPanel,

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

    // 鈹€鈹€ registration 鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€鈹€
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

