export const sample = await (await fetch('sample.json')).json()
export const day = '2026-12-15'
export const fields = {
  id:'番号', type:'種類', owner:'所有者', user:'使う人', osUpdate:'OS更新', lastChecked:'最終確認日',
  checker:'OS確認者', basis:'OSの根拠', software:'業務ソフト更新', virus:'対策・定義',
  lock:'画面ロック', carry:'持ち出し', contact:'紛失時の連絡先', stop:'止め方',
  location:'業務データの場所', storage:'本体への保存', cabinet:'退社時の保管', rule:'私物の利用条件',
  desk:'机上の重要書類・媒体'
}
export const choices = {
  type:['ノートパソコン','共用パソコン','会社スマホ','私物スマホ'],
  owner:['会社','本人'], osUpdate:['完了','再起動待ち','未完了'],
  software:['完了','未完了'], virus:['導入・定義更新あり','定義未更新','未導入'],
  lock:['離席時にロック','表示したまま','ロックあり','ロックなし'],
  carry:['社内のみ','許可あり','社外で使用'], storage:['保存あり','保存なし'],
  cabinet:['施錠記録あり','施錠なし'], rule:['決まりあり','決まりなし'],
  desk:['放置あり','放置なし']
}
export const mapping = [
  ['OSと業務ソフトの更新','osUpdate lastChecked checker basis software'],
  ['ウイルス対策と定義の更新','virus'],
  ['机上の書類・媒体の放置','desk'],
  ['持ち出し時の盗難・紛失対策','carry lock contact stop location storage'],
  ['離席時の覗き見・操作の防止','lock'],
  ['退社時の施錠保管','cabinet'],
  ['私物を業務に使う決まり','rule contact stop storage']
]
export const unknown = ['未確認','未聞き取り','不明']
export const display = (r,k) => r[k] ?? (k === 'lastChecked' ? '不明' : '未確認')
export function requireValue(ok,message='項目・値・形式を確認してください。') {
  if (!ok) throw Error(message)
}
export function clean(s, multiline=false) {
  requireValue(typeof s === 'string' && s.length <= 4000)
  requireValue(multiline || !/[\r\n\u2028\u2029]/.test(s),'1行の欄に改行は使えません。')
  const t = s.normalize('NFKC').toLowerCase().replace(/[\s]+/g,' ').replace(/[‐‑−ー](?=\d)/g,'-')
  const domains = t.match(/(?:[a-z0-9-]+\.)+[a-z]{2,}/g) || []
  const forbidden = /(?:password|passwd|パスワード|pw|pwd)["'”’]?\s*[:=]\s*\S|(?:sk-|ghp_|akia|bearer\s+)[\w-]{5,}|-----begin|@|<\s*script|(?:\d{1,3}\.){3}\d|(?:[\da-f]{0,4}:){2,}[\da-f:]*|[^\s.]+\.(?:日本|中国)|[一-龥ぁ-んァ-ン]+\.[a-z]{2,}/
  // 日付を境に数字の並びを区切る。電話番号内の空白や改行は引き続き検査する。
  const phoneText = t.replace(/(?<![\d-])[1-9]\d{3}-\d{2}-\d{2}(?![\d-])/g,
    value => validDate(value) ? '日付' : value)
  requireValue(!/(?:\d[ ()+.-]*){9}\d/.test(phoneText) && !forbidden.test(t) && !/(?:authorization|api[ _-]?(?:key|キー))["']?\s*[:= ]\s*\S/.test(t)
    && domains.every(d=>/(^|\.)example\.invalid$/.test(d)),
    '認証情報・連絡先・外部の接続先・スクリプトに似た入力は保存できません。')
  return s.trim() || null
}
function validDate(s) {
  return /^[1-9]\d{3}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10) === s
}
export function date(s) {
  requireValue(validDate(s),'実在する日付を YYYY-MM-DD で入力してください。')
  return s
}
export function keys(o,allowed) {
  requireValue(o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(k=>allowed.includes(k)),
    '想定外の項目があります。')
}
export function sameContent(a,b) {
  if (a===b) return true
  if (!a || !b || typeof a!=='object' || typeof b!=='object') return false
  if (Array.isArray(a)!==Array.isArray(b)) return false
  const names=Object.keys(a)
  return names.length===Object.keys(b).length &&
    names.every(k=>Object.hasOwn(b,k) && sameContent(a[k],b[k]))
}
const userFields = ['lock','carry','location','storage','desk']

export function normalize(input) {
  keys(input,['memo','devices'])
  requireValue(Array.isArray(input.devices) && input.devices.length && input.devices.length<=30,'端末は1〜30台です。')
  const ids = new Set()
  const devices = input.devices.map(row=>{
    keys(row,[...Object.keys(fields),'proof'])
    const r = {}
    for (const k in fields) {
      const v = row[k] == null ? null : clean(row[k])
      if (v && choices[k]) requireValue([...choices[k],...unknown].includes(v),fields[k]+'の選択肢を確認してください。')
      if (v && k==='lastChecked') requireValue(date(v)<=day,'確認日は一覧作成日以前にしてください。')
      if (v && ['contact','checker'].includes(k)) requireValue(v==='保守会社A' || /^[一-龥ぁ-んァ-ンー]+$/.test(v),'役割名で入力してください。')
      r[k]=v
    }
    if (row.proof != null) {
      keys(row.proof,Object.keys(fields).filter(k=>!osFields.includes(k)))
      for (const [k,p] of Object.entries(row.proof)) {
        keys(p,['date','checker','basis'])
        const checked=p.date==null?null:clean(p.date)
        if (checked) requireValue(date(checked)<=day,'確認日は一覧作成日以前にしてください。')
        const checker=p.checker==null?null:clean(p.checker)
        const basis=p.basis==null?null:clean(p.basis,true)
        const proof={date:checked,checker,basis}
        if (!proof.date&&!proof.checker&&!proof.basis) continue
        r.proof ??= {}
        r.proof[k]=proof
      }
    }
    requireValue(/^[NSMP][1-9]\d?$/.test(r.id) && !ids.has(r.id) && choices.type.includes(r.type),
      '番号は N・S・M・P と1〜99の組み合わせで重複なく指定し、種類を選んでください。')
    ids.add(r.id)
    return r
  })
  return {memo:input.memo===null?null:clean(input.memo,true),devices}
}

const osFields=['osUpdate','lastChecked','checker','basis']
export const recordFields=Object.keys(fields).filter(k=>!osFields.slice(1).includes(k))

function proofOf(row,k) {
  if (!row) return
  if (k!=='osUpdate') return row.proof?.[k]
  if (row.lastChecked || row.checker || row.basis) {
    return {date:row.lastChecked,checker:row.checker,basis:row.basis}
  }
}

export function setProof(row,k,proof) {
  if (k==='osUpdate') {
    row.lastChecked=proof?.date ?? null
    row.checker=proof?.checker ?? null
    row.basis=proof?.basis ?? null
  } else if (proof) {
    row.proof ??= {}
    row.proof[k]=proof
  } else if (row.proof) {
    delete row.proof[k]
    if (!Object.keys(row.proof).length) delete row.proof
  }
}

// 同梱資料の読み込みと分け、JSON編集では既存の確認情報だけを維持する。
export function applyEdits(input,previous) {
  const next=normalize(input)
  const cleared=[]
  for (const row of next.devices) {
    const old=previous.find(device=>device.id===row.id)
    const sameUser=old && old.owner===row.owner && old.user===row.user
    const removed=[]
    for (const k of recordFields) {
      if (!sameUser && userFields.includes(k)) {
        row[k]='未聞き取り'
        removed.push(fields[k]+'（未聞き取り）')
      }
      const before=proofOf(old,k), after=proofOf(row,k)
      if (sameUser && old.type===row.type && old[k]===row[k] && sameContent(before,after)) continue
      if (before || after) {
        setProof(row,k,null)
        if (sameUser || !userFields.includes(k)) removed.push(fields[k])
      }
    }
    if (removed.length) cleared.push(row.id+'　'+removed.join('、'))
  }
  return {next,cleared}
}

export function targets(devices,i) {
  if (i===3) return devices.filter(row=>row.carry!=='社内のみ')
  if (i===6) return devices.filter(row=>row.type==='私物スマホ' || row.owner==='本人')
  return devices
}

export function evidence(devices,i) {
  const groups = new Map()
  const gaps = []
  const rows=targets(devices,i)
  if (i===3 && !rows.length) {
    return {lines:[devices.map(row=>row.id).join('・')+'　持ち出しは全台「社内のみ」のため、対象端末はありません。'],gaps}
  }
  for (const row of rows) {
    for (const k of mapping[i][1].split(' ')) {
      const v = display(row,k)
      const label = fields[k]+' '+v
      if (!groups.has(label)) groups.set(label,[])
      groups.get(label).push(row.id)
      if ([...unknown,'未決定','再起動待ち','未完了','定義未更新','未導入','放置あり','表示したまま',
        'ロックなし','施錠なし','決まりなし','保存あり'].includes(v)) gaps.push(row.id+' '+label)
    }
  }
  if (!groups.size) gaps.push('対象端末の聞き取りが必要です。')
  return {lines:[...groups].map(([label,ids])=>ids.join('・')+'　'+label),gaps}
}

// OSの確認情報を他の欄に転記しない。
export function ledger(row) {
  const result = {id:row.id}
  for (const k in fields) {
    const known = !unknown.includes(display(row,k))
    const proof = osFields.includes(k) ? {date:row.lastChecked,checker:row.checker,basis:row.basis} : row.proof?.[k]
    result[k+'Record'] = {
      value:row[k], state:display(row,k),
      date:known ? proof?.date ?? null : null,
      checker:known ? proof?.checker ?? null : null,
      basis:known ? proof?.basis ?? null : null
    }
  }
  return result
}
