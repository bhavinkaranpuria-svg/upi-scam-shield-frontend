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

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`The analysis service response is missing or has an invalid "${field}" field.`)
  }
  return value
}

function normalizeAnalysis(payload: unknown, requestedUpiId?: string): AnalysisResult {
  const response = asRecord(payload)
  if (!response) {
    throw new Error('The analysis service returned an invalid response object.')
  }

  const riskScore = response.risk_score
  if (typeof riskScore !== 'number' || !Number.isFinite(riskScore) || riskScore < 0 || riskScore > 100) {
    throw new Error('The analysis service response must include a numeric "risk_score" between 0 and 100.')
  }

  const flags = response.detected_flags
  if (!Array.isArray(flags)) {
    throw new Error('The analysis service response is missing or has an invalid "detected_flags" array.')
  }
  const redFlags = flags.map((value, index) => {
    const flag = asRecord(value)
    if (!flag) {
      throw new Error(`The analysis service response contains an invalid detected_flags item at index ${index}.`)
    }
    return {
      title: requiredString(flag.flag, `detected_flags[${index}].flag`),
      description: requiredString(flag.description, `detected_flags[${index}].description`),
    }
  })

  const explanation = asRecord(response.explanation)
  if (!explanation) {
    throw new Error('The analysis service response is missing or has an invalid "explanation" object.')
  }
  const recommendedAction = asRecord(response.recommended_action)
  if (!recommendedAction) {
    throw new Error('The analysis service response is missing or has an invalid "recommended_action" object.')
  }

  return {
    riskScore,
    riskLevel: requiredString(response.risk_level, 'risk_level'),
    category: requiredString(response.scam_type, 'scam_type'),
    redFlags,
    explanation: requiredString(explanation.en, 'explanation.en'),
    explanationHi: requiredString(explanation.hi, 'explanation.hi'),
    recommendedAction: requiredString(recommendedAction.en, 'recommended_action.en'),
    recommendedActionHi: requiredString(recommendedAction.hi, 'recommended_action.hi'),
    ...(requestedUpiId ? { upiId: requestedUpiId } : {}),
  }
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
    body = JSON.stringify({ upi_id: input.upiId.trim(), amount: input.amount || undefined, note: input.note.trim() || undefined })
    headers['Content-Type'] = 'application/json'
  } else {
    body = JSON.stringify({ text: input.message.trim() })
    headers['Content-Type'] = 'application/json'
  }
  const response = await fetch(`${base}${endpoint}`, { method: 'POST', headers, body, signal: AbortSignal.timeout(30000) })
  return normalizeAnalysis(await readJson<unknown>(response), input.mode === 'upi' ? input.upiId.trim() : undefined)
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
