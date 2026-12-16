export type AnalysisMode = 'text' | 'image' | 'qr' | 'upi'

export type AnalysisFlag = {
  title: string
  description: string
}

export type AnalysisResult = {
  riskScore: number
  riskLevel: string
  category: string
  redFlags: AnalysisFlag[]
  explanation: string
  explanationHi?: string
  recommendedAction: string
  recommendedActionHi?: string
  upiId?: string
}

export type ThreatIntelligence = {
  stats?: Record<string, number | string>
  dailyTrends?: Array<{ label: string; value: number }>
  reports?: Array<{ handle: string; type: string; category: string; reportedAt: string }>
}

type AnalyzeInput = {
  mode: AnalysisMode
  message: string
  upiId: string
  amount: string
  note: string
  file: File | null
}

const baseUrl = () => process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/$/, '')

async function readJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof payload?.message === 'string' ? payload.message : `Analysis service returned an error (${response.status}).`
    throw new Error(message)
  }
  if (!payload || typeof payload !== 'object') throw new Error('The analysis service returned an invalid response.')
  return payload as T
}

function validateAnalysis(payload: AnalysisResult): AnalysisResult {
  if (typeof payload.riskScore !== 'number' || !Number.isFinite(payload.riskScore) || typeof payload.category !== 'string' || typeof payload.explanation !== 'string' || typeof payload.recommendedAction !== 'string' || !Array.isArray(payload.redFlags)) {
    throw new Error('The analysis service returned an incomplete result. No assessment was displayed.')
  }
  return payload
}

export async function analyzeInput(input: AnalyzeInput): Promise<AnalysisResult> {
  const base = baseUrl()
  if (!base) throw new Error('Analysis service is not configured. Set NEXT_PUBLIC_API_BASE_URL to connect it, then try again.')
  const endpoint = input.mode === 'text' ? '/api/analyze/text' : input.mode === 'image' ? '/api/analyze/image' : input.mode === 'qr' ? '/api/analyze/qr' : '/api/analyze/upi'
  let body: BodyInit
  const headers: HeadersInit = {}
  if (input.mode === 'image' || input.mode === 'qr') {
    if (!input.file) throw new Error('Choose an image before analyzing.')
    body = new FormData()
    body.append('file', input.file)
  } else if (input.mode === 'upi') {
    body = JSON.stringify({ upiId: input.upiId.trim(), amount: input.amount || undefined, note: input.note.trim() || undefined })
    headers['Content-Type'] = 'application/json'
  } else {
    body = JSON.stringify({ text: input.message.trim() })
    headers['Content-Type'] = 'application/json'
  }
  const response = await fetch(`${base}${endpoint}`, { method: 'POST', headers, body, signal: AbortSignal.timeout(30000) })
  return validateAnalysis(await readJson<AnalysisResult>(response))
}

export async function getThreatIntelligence(): Promise<ThreatIntelligence | null> {
  const base = baseUrl()
  if (!base) return null
  const response = await fetch(`${base}/api/threat-intelligence`, { signal: AbortSignal.timeout(12000), cache: 'no-store' })
  const data = await readJson<ThreatIntelligence>(response)
  if (data.stats && typeof data.stats !== 'object') throw new Error('Invalid threat intelligence response.')
  if (data.reports && !Array.isArray(data.reports)) throw new Error('Invalid threat intelligence response.')
  if (data.dailyTrends && !Array.isArray(data.dailyTrends)) throw new Error('Invalid threat intelligence response.')
  return data
}

export async function reportSuspicious(upiId: string, category: string): Promise<void> {
  const base = baseUrl()
  if (!base) throw new Error('Threat reporting service is not configured.')
  const response = await fetch(`${base}/api/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ upiId, category }),
    signal: AbortSignal.timeout(20000),
  })
  await readJson<unknown>(response)
}
