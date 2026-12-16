'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, Check, ChevronDown, CircleAlert, Clipboard, CloudUpload, FileImage, Globe2, History, Languages, Link2, LockKeyhole, Menu, MessageSquareText, QrCode, RefreshCw, ScanLine, Shield, ShieldAlert, ShieldCheck, Smartphone, Sparkles, Upload, X } from 'lucide-react'
import { analyzeInput, getThreatIntelligence, reportSuspicious, type AnalysisResult, type ThreatIntelligence } from '@/lib/scam-shield-api'

type Mode = 'text' | 'image' | 'qr' | 'upi'
type Language = 'en' | 'hi'

const copy = {
  en: {
    nav: ['Home', 'How it works', 'Threat intelligence', 'About'],
    scan: 'Scan for scams',
    eyebrow: 'A smarter way to stay safe',
    headline: 'Stop UPI scams before they reach your money.',
    subhead: 'A second opinion for suspicious payment requests, messages and QR codes. Understand the signals before you act.',
    primary: 'Scan a message', secondary: 'See how it works',
    trust: ['Clear, explainable signals', 'English & Hindi', 'Your input stays yours'],
    scannerLabel: 'SCAM SCANNER', scannerTitle: 'Check before you pay.', scannerSub: 'Paste a message, add a screenshot, scan a QR code, or check a UPI ID.',
    tabs: ['Message', 'Screenshot', 'QR code', 'UPI ID'],
    textLabel: 'Paste the message you received', textHint: 'Include the sender and any links for a more useful analysis.',
    placeholder: 'Example: Your account will be blocked today. Verify your KYC now at…',
    analyze: 'Analyze message', clear: 'Clear', upload: 'Drop an image here, or browse', imageHint: 'PNG, JPG or WEBP · up to 8 MB', qrHint: 'Upload a QR code image to inspect it.', upiLabel: 'UPI ID to check', amount: 'Amount (optional)', note: 'Payment note (optional)', upiPlaceholder: 'name@bank', notePlaceholder: 'What is this payment for?', analyzeUpi: 'Check UPI ID', reminder: 'Never approve a payment request just to receive money.', reminderSub: 'Receiving money never requires your UPI PIN or a collect request approval.',
    results: 'Analysis', noResult: 'Your analysis will appear here', noResultSub: 'Submit something suspicious to see the evidence and recommended next steps.',
    risk: 'Risk score', classification: 'Assessment', redFlags: 'Signals to review', explanation: 'What this means', action: 'Recommended next step', scanAnother: 'Scan another', copyResult: 'Copy summary', copied: 'Summary copied', low: 'Lower risk signals', suspicious: 'Suspicious signals', high: 'High risk signals', notSafe: 'A lower score is not a guarantee that something is safe.',
    activity: 'Threat intelligence', activitySub: 'Verified community reports, when available.', loading: 'Checking verified reports…', empty: 'No verified threat intelligence is available right now.', emptySub: 'This area will populate only with data returned by the configured service.',
    how: 'How it works', howSub: 'A transparent review, from the first signal to a safer next step.',
    steps: ['Share a suspicious item', 'Inspect the signals', 'Get a plain-language assessment', 'Choose a safer next step'],
    about: 'Built for safer everyday payments', aboutSub: 'UPI Scam Shield helps people pause, understand suspicious signals, and make informed decisions. It is an assistive tool—not a bank, payment provider, or guarantee of safety.',
    privacy: 'Privacy-minded by design', privacySub: 'Analysis is sent only to the API you configure. Avoid submitting passwords, PINs, OTPs, or other secrets.',
    limitations: 'Know the limits', limitationsSub: 'Scams change quickly. No automated assessment can confirm that a request is safe. When in doubt, verify with the person or organization through a channel you already trust.',
    footer: 'A little pause can protect a lot.', report: 'Report this UPI ID', reporting: 'Sending report…', reported: 'Report submitted', lang: 'हिन्दी', apiMissing: 'Analysis could not be completed. Check that the analysis service is configured and try again.',
    demoNote: 'No result is shown until the configured analysis service responds.', intelligence: 'VERIFIED COMMUNITY SIGNALS', backendError: 'Threat intelligence is temporarily unavailable.',
  },
  hi: {
    nav: ['होम', 'कैसे काम करता है', 'खतरे की जानकारी', 'हमारे बारे में'],
    scan: 'स्कैम जाँचें', eyebrow: 'सुरक्षा का एक बेहतर तरीका', headline: 'UPI स्कैम को आपके पैसे तक पहुँचने से पहले रोकें।',
    subhead: 'संदिग्ध भुगतान अनुरोध, संदेश और QR कोड के लिए एक दूसरी राय। कोई कदम उठाने से पहले संकेतों को समझें।',
    primary: 'संदेश जाँचें', secondary: 'जानें कैसे काम करता है', trust: ['स्पष्ट और समझने योग्य संकेत', 'अंग्रेज़ी और हिंदी', 'आपकी जानकारी आपकी'],
    scannerLabel: 'स्कैम स्कैनर', scannerTitle: 'भुगतान से पहले जाँचें।', scannerSub: 'संदेश पेस्ट करें, स्क्रीनशॉट जोड़ें, QR कोड स्कैन करें या UPI ID जाँचें।',
    tabs: ['संदेश', 'स्क्रीनशॉट', 'QR कोड', 'UPI ID'], textLabel: 'मिला हुआ संदेश पेस्ट करें', textHint: 'बेहतर जाँच के लिए भेजने वाले का नाम और लिंक शामिल करें।', placeholder: 'उदाहरण: आपका खाता आज बंद हो जाएगा। अभी KYC सत्यापित करें…', analyze: 'संदेश जाँचें', clear: 'मिटाएँ', upload: 'यहाँ इमेज छोड़ें या ब्राउज़ करें', imageHint: 'PNG, JPG या WEBP · अधिकतम 8 MB', qrHint: 'QR कोड जाँचने के लिए उसकी इमेज अपलोड करें।', upiLabel: 'जाँचने के लिए UPI ID', amount: 'राशि (वैकल्पिक)', note: 'भुगतान नोट (वैकल्पिक)', upiPlaceholder: 'name@bank', notePlaceholder: 'यह भुगतान किस लिए है?', analyzeUpi: 'UPI ID जाँचें', reminder: 'पैसे पाने के लिए कभी भी भुगतान अनुरोध स्वीकार न करें।', reminderSub: 'पैसे पाने के लिए UPI PIN या कलेक्ट अनुरोध स्वीकार करना ज़रूरी नहीं है।',
    results: 'जाँच', noResult: 'जाँच का परिणाम यहाँ दिखेगा', noResultSub: 'संकेत और अगले कदम देखने के लिए कोई संदिग्ध जानकारी भेजें।', risk: 'जोखिम स्कोर', classification: 'आकलन', redFlags: 'जाँचने योग्य संकेत', explanation: 'इसका क्या अर्थ है', action: 'अगला सुरक्षित कदम', scanAnother: 'फिर से जाँचें', copyResult: 'सारांश कॉपी करें', copied: 'सारांश कॉपी हुआ', low: 'कम जोखिम संकेत', suspicious: 'संदिग्ध संकेत', high: 'उच्च जोखिम संकेत', notSafe: 'कम स्कोर का मतलब यह नहीं कि चीज़ सुरक्षित है।',
    activity: 'खतरे की जानकारी', activitySub: 'उपलब्ध होने पर सत्यापित सामुदायिक रिपोर्ट।', loading: 'सत्यापित रिपोर्ट जाँची जा रही हैं…', empty: 'अभी कोई सत्यापित खतरे की जानकारी उपलब्ध नहीं है।', emptySub: 'यहाँ केवल कॉन्फ़िगर की गई सेवा से प्राप्त जानकारी दिखाई जाएगी।', how: 'यह कैसे काम करता है', howSub: 'पहले संकेत से सुरक्षित अगले कदम तक एक पारदर्शी जाँच।', steps: ['संदिग्ध चीज़ साझा करें', 'संकेतों की जाँच करें', 'सरल भाषा में आकलन पाएँ', 'सुरक्षित अगला कदम चुनें'], about: 'रोज़मर्रा के सुरक्षित भुगतान के लिए', aboutSub: 'UPI Scam Shield लोगों को रुकने, संदिग्ध संकेत समझने और सोच-समझकर निर्णय लेने में मदद करता है। यह सहायक टूल है—बैंक, भुगतान सेवा या सुरक्षा की गारंटी नहीं।', privacy: 'गोपनीयता का ध्यान', privacySub: 'जानकारी केवल आपके कॉन्फ़िगर किए API को भेजी जाती है। पासवर्ड, PIN, OTP या अन्य गोपनीय जानकारी न भेजें।', limitations: 'सीमाओं को समझें', limitationsSub: 'स्कैम तेज़ी से बदलते हैं। कोई स्वचालित जाँच यह पुष्टि नहीं कर सकती कि अनुरोध सुरक्षित है। संदेह होने पर पहले से विश्वसनीय माध्यम से पुष्टि करें।', footer: 'एक पल रुकना बहुत कुछ बचा सकता है।', report: 'इस UPI ID की रिपोर्ट करें', reporting: 'रिपोर्ट भेजी जा रही है…', reported: 'रिपोर्ट भेजी गई', lang: 'English', apiMissing: 'जाँच पूरी नहीं हो सकी। विश्लेषण सेवा कॉन्फ़िगर करके फिर कोशिश करें।', demoNote: 'कॉन्फ़िगर की गई विश्लेषण सेवा का उत्तर मिलने तक कोई परिणाम नहीं दिखाया जाएगा।', intelligence: 'सत्यापित सामुदायिक संकेत', backendError: 'खतरे की जानकारी अभी उपलब्ध नहीं है।',
  },
} as const

function RiskPill({ score, language }: { score: number; language: Language }) {
  const tone = score >= 70 ? 'risk-high' : score >= 35 ? 'risk-medium' : 'risk-low'
  const label = score >= 70 ? copy[language].high : score >= 35 ? copy[language].suspicious : copy[language].low
  return <span className={`risk-pill ${tone}`}><span className="risk-dot" />{label}</span>
}

function Header({ language, setLanguage }: { language: Language; setLanguage: (value: Language) => void }) {
  const t = copy[language]
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [
    { label: t.nav[0], href: '#home' }, { label: t.nav[1], href: '#how-it-works' },
    { label: t.nav[2], href: '#intelligence' }, { label: t.nav[3], href: '#about' },
  ]
  return <header className="site-header"><a className="brand" href="#home" aria-label="UPI Scam Shield home"><span className="brand-mark"><ShieldCheck size={21} strokeWidth={2.3} /></span><span>UPI Scam <b>Shield</b></span></a>
    <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`} aria-label="Main navigation">{links.map(link => <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>{link.label}</a>)}</nav>
    <div className="header-actions"><button className="language-button" onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')} aria-label="Switch language"><Globe2 size={16} />{t.lang}</button><a href="#scanner" className="button button-primary header-cta">{t.scan}<ArrowRight size={16} /></a><button className="mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button></div>
  </header>
}

function Hero({ language }: { language: Language }) {
  const t = copy[language]
  return <section className="hero" id="home"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" />{t.eyebrow}</div><h1>{t.headline}</h1><p className="hero-lede">{t.subhead}</p><div className="hero-actions"><a href="#scanner" className="button button-primary">{t.primary}<ArrowRight size={17} /></a><a href="#how-it-works" className="button button-secondary">{t.secondary}<ArrowDownRight size={16} /></a></div><ul className="trust-list">{t.trust.map((item, index) => <li key={item}><span className="trust-icon">{index === 0 ? <BadgeCheck /> : index === 1 ? <Languages /> : <LockKeyhole />}</span>{item}</li>)}</ul></div>
    <div className="hero-visual" aria-label="Illustration of a protected UPI payment"><div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" /><div className="visual-card card-top"><span className="mini-icon mini-green"><Check size={17} /></span><span><b>Payment protected</b><small>Request reviewed</small></span><span className="card-check"><Check size={15} /></span></div><div className="shield-illustration"><div className="shield-inner"><Shield size={86} strokeWidth={1.3} /><span className="shield-check"><Check size={25} strokeWidth={2.5} /></span></div><span className="shield-caption">PAUSE · CHECK · PROCEED</span></div><div className="visual-card card-bottom"><span className="mini-icon mini-blue"><ScanLine size={17} /></span><span><b>One moment of care</b><small>Can make all the difference</small></span><span className="card-arrow"><ArrowUpRight size={17} /></span></div></div>
  </section>
}

function UploadBox({ mode, onFile, file, language }: { mode: Mode; onFile: (file: File | null) => void; file: File | null; language: Language }) {
  const t = copy[language]
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const acceptFile = (candidate?: File) => {
    if (!candidate) return
    const validType = ['image/png', 'image/jpeg', 'image/webp'].includes(candidate.type)
    if (!validType || candidate.size > 8 * 1024 * 1024) {
      onFile(null)
      window.dispatchEvent(new CustomEvent('shield-notice', { detail: language === 'en' ? 'Choose a PNG, JPG or WEBP image under 8 MB.' : '8 MB से छोटी PNG, JPG या WEBP इमेज चुनें।' }))
      return
    }
    onFile(candidate)
  }
  return <div className={`upload-zone ${dragging ? 'upload-dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); acceptFile(event.dataTransfer.files[0]) }}>
    <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label={mode === 'qr' ? 'Upload a QR code image' : 'Upload a screenshot'} onChange={event => acceptFile(event.target.files?.[0])} />
    {file ? <div className="file-preview"><FileImage size={22} /><span><b>{file.name}</b><small>{(file.size / 1024 / 1024).toFixed(2)} MB</small></span><button onClick={() => { onFile(null); if (inputRef.current) inputRef.current.value = '' }} aria-label="Remove uploaded image"><X size={18} /></button></div> : <><span className="upload-icon">{mode === 'qr' ? <QrCode size={24} /> : <CloudUpload size={25} />}</span><b>{t.upload}</b><span className="upload-hint">{t.imageHint}</span><button type="button" className="button button-secondary browse-button" onClick={() => inputRef.current?.click()}><Upload size={15} />Browse files</button></>}
    {file && <button type="button" className="button button-secondary change-file" onClick={() => inputRef.current?.click()}><RefreshCw size={14} />Change image</button>}
  </div>
}

function ResultsPanel({ result, language, onReset, onReport, reportState, notice }: { result: AnalysisResult | null; language: Language; onReset: () => void; onReport: () => void; reportState: string; notice: (message: string) => void }) {
  const t = copy[language]
  const [copied, setCopied] = useState(false)
  if (!result) return <section className="results-panel"><div className="panel-heading"><div><span className="section-kicker">{t.results}</span><h3>{t.noResult}</h3></div><span className="panel-lock"><LockKeyhole size={17} /></span></div><div className="empty-result"><div className="empty-result-icon"><ShieldAlert size={29} /></div><p>{t.noResultSub}</p><div className="result-empty-bottom"><span><CircleAlert size={14} />{t.demoNote}</span></div></div></section>
  const score = Math.max(0, Math.min(100, Math.round(result.riskScore)))
  const summary = `${t.risk}: ${score}/100 (${result.riskLevel}). ${t.classification}: ${result.category}. ${result.explanation} ${t.action}: ${result.recommendedAction}`
  const copySummary = async () => { try { await navigator.clipboard.writeText(summary); setCopied(true); notice(t.copied); window.setTimeout(() => setCopied(false), 1800) } catch { notice(language === 'en' ? 'Could not copy the summary.' : 'सारांश कॉपी नहीं हो सका।') } }
  return <section className="results-panel" aria-live="polite"><div className="panel-heading"><div><span className="section-kicker">{t.results}</span><h3>{t.classification}</h3></div><div className="result-actions"><button className="icon-button" onClick={copySummary} aria-label={t.copyResult}>{copied ? <Check size={17} /> : <Clipboard size={17} />}</button><button className="icon-button" onClick={onReset} aria-label={t.scanAnother}><RefreshCw size={17} /></button></div></div>
    <div className="score-row"><div className={`score-ring ${score >= 70 ? 'score-danger' : score >= 35 ? 'score-warning' : ''}`} style={{ '--score': `${score * 3.6}deg` } as React.CSSProperties}><div className="score-ring-inner"><strong>{score}</strong><span>/ 100</span></div></div><div className="score-detail"><span className="section-kicker">{t.risk}</span><RiskPill score={score} language={language} /><span className="score-category">{result.category}</span><span className="score-caution"><AlertTriangle size={14} />{t.notSafe}</span></div></div>
    <div className="analysis-block"><h4>{t.redFlags}</h4>{result.redFlags.length ? <ul className="flag-list">{result.redFlags.map((flag, index) => <li key={`${flag.title}-${index}`}><span className="flag-symbol"><AlertTriangle size={16} /></span><span><b>{flag.title}</b><small>{flag.description}</small></span></li>)}</ul> : <p className="analysis-copy">{language === 'en' ? 'No specific signals were returned. Stay cautious and verify independently.' : 'कोई विशेष संकेत नहीं मिले। सतर्क रहें और स्वयं पुष्टि करें।'}</p>}</div>
    <div className="analysis-block"><h4>{t.explanation}</h4><p className="analysis-copy">{language === 'hi' && result.explanationHi ? result.explanationHi : result.explanation}</p></div><div className="recommendation"><span className="recommendation-icon"><ShieldCheck size={19} /></span><div><span className="section-kicker">{t.action}</span><p>{language === 'hi' && result.recommendedActionHi ? result.recommendedActionHi : result.recommendedAction}</p></div></div>
    {result.upiId && <button className="report-button" onClick={onReport} disabled={reportState === 'sending' || reportState === 'sent'}><AlertTriangle size={15} />{reportState === 'sending' ? t.reporting : reportState === 'sent' ? t.reported : t.report}</button>}
    <button className="button button-secondary full-button" onClick={onReset}>{t.scanAnother}<ArrowRight size={15} /></button>
  </section>
}

function Scanner({ language, notice }: { language: Language; notice: (message: string) => void }) {
  const t = copy[language]
  const [mode, setMode] = useState<Mode>('text')
  const [message, setMessage] = useState('')
  const [upiId, setUpiId] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState('')
  const [reportState, setReportState] = useState('')
  const tRef = useRef<HTMLTextAreaElement>(null)
  const canSubmit = mode === 'text' ? message.trim().length >= 5 : mode === 'upi' ? /^[\w.-]{2,256}@[\w.-]{2,64}$/.test(upiId.trim()) : !!file
  const clear = () => { setMessage(''); setUpiId(''); setAmount(''); setNote(''); setFile(null); setResult(null); setError(''); setReportState('') }
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!canSubmit) { setError(mode === 'text' ? (language === 'en' ? 'Enter at least 5 characters to continue.' : 'आगे बढ़ने के लिए कम से कम 5 अक्षर लिखें।') : mode === 'upi' ? (language === 'en' ? 'Enter a valid UPI ID, such as name@bank.' : 'सही UPI ID लिखें, जैसे name@bank।') : (language === 'en' ? 'Choose an image before analyzing.' : 'जाँच से पहले इमेज चुनें।')); return }
    setLoading(true)
    try { const response = await analyzeInput({ mode, message, upiId, amount, note, file }); setResult(response) }
    catch (reason) { setError(reason instanceof Error ? reason.message : t.apiMissing) }
    finally { setLoading(false) }
  }
  const submitReport = async () => {
    if (!result?.upiId) return
    setReportState('sending')
    try { await reportSuspicious(result.upiId, result.category); setReportState('sent'); notice(t.reported) }
    catch (reason) { setReportState(''); notice(reason instanceof Error ? reason.message : t.backendError) }
  }
  const resetResult = () => { setResult(null); setError(''); setReportState('') }
  const modes: { id: Mode; icon: typeof MessageSquareText }[] = [{ id: 'text', icon: MessageSquareText }, { id: 'image', icon: Smartphone }, { id: 'qr', icon: QrCode }, { id: 'upi', icon: Link2 }]
  return <section className="scanner-section section-wrap" id="scanner"><div className="section-intro"><span className="section-kicker">{t.scannerLabel}</span><h2>{t.scannerTitle}</h2><p>{t.scannerSub}</p></div>
    <div className="scanner-grid"><form className="scanner-panel" onSubmit={submit} noValidate><div className="scanner-panel-top"><div className="scanner-status"><span className="status-live" />{language === 'en' ? 'PRIVATE ANALYSIS' : 'निजी जाँच'}</div><span className="scanner-top-icon"><ScanLine size={18} /></span></div>
      <div className="mode-tabs" role="tablist" aria-label="Choose an analysis type">{modes.map(({ id, icon: Icon }, i) => <button type="button" key={id} role="tab" aria-selected={mode === id} className={`mode-tab ${mode === id ? 'mode-active' : ''}`} onClick={() => { setMode(id); setError('') }}><Icon size={16} /><span>{t.tabs[i]}</span></button>)}</div>
      <div className="form-content">{mode === 'text' && <div className="field-block"><label htmlFor="message-input">{t.textLabel}</label><p className="field-hint">{t.textHint}</p><textarea ref={tRef} id="message-input" value={message} maxLength={5000} onChange={event => setMessage(event.target.value)} placeholder={t.placeholder} rows={7} /><div className="textarea-footer"><span>{message.length} / 5,000</span><button type="button" onClick={() => { setMessage(''); setResult(null); setError(''); tRef.current?.focus() }}>{t.clear}</button></div></div>}
        {(mode === 'image' || mode === 'qr') && <div className="field-block"><label>{mode === 'qr' ? t.tabs[2] : t.tabs[1]}</label><p className="field-hint">{mode === 'qr' ? t.qrHint : t.textHint}</p><UploadBox mode={mode} file={file} onFile={setFile} language={language} /></div>}
        {mode === 'upi' && <div className="field-block"><label htmlFor="upi-id">{t.upiLabel}</label><p className="field-hint">{language === 'en' ? 'We will check the ID with your configured analysis service.' : 'आपकी कॉन्फ़िगर की गई जाँच सेवा इस ID की समीक्षा करेगी।'}</p><div className="upi-input-wrap"><Link2 size={17} /><input id="upi-id" value={upiId} onChange={event => setUpiId(event.target.value)} placeholder={t.upiPlaceholder} autoComplete="off" /></div><div className="optional-fields"><div><label htmlFor="amount">{t.amount}</label><input id="amount" type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} placeholder="₹ 0.00" /></div><div><label htmlFor="note">{t.note}</label><input id="note" value={note} onChange={event => setNote(event.target.value)} placeholder={t.notePlaceholder} maxLength={160} /></div></div></div>}
        {error && <p className="form-error" role="alert"><CircleAlert size={15} />{error}</p>}
        <button className="button button-primary analyze-button" disabled={loading}>{loading ? <><span className="spinner" />{language === 'en' ? 'Checking with analysis service…' : 'जाँच सेवा से समीक्षा हो रही है…'}</> : <>{mode === 'upi' ? t.analyzeUpi : t.analyze}<ArrowRight size={17} /></>}</button>
        <div className="service-note"><LockKeyhole size={13} />{language === 'en' ? 'Your data is sent only to your configured analysis service.' : 'आपकी जानकारी केवल कॉन्फ़िगर की गई जाँच सेवा को भेजी जाती है।'}</div>
      </div></form>
      <ResultsPanel result={result} language={language} onReset={resetResult} onReport={submitReport} reportState={reportState} notice={notice} />
    </div>
    <div className="safety-callout"><span className="safety-icon"><ShieldAlert size={20} /></span><div><b>{t.reminder}</b><span>{t.reminderSub}</span></div><ArrowRight className="safety-arrow" size={18} /></div>
  </section>
}

function Intelligence({ language }: { language: Language }) {
  const t = copy[language]
  const [data, setData] = useState<ThreatIntelligence | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading')
  useEffect(() => { let active = true; getThreatIntelligence().then(value => { if (active) { setData(value); setState(value && (value.reports?.length || value.dailyTrends?.length || value.stats) ? 'ready' : 'empty') } }).catch(() => { if (active) setState('error') }); return () => { active = false } }, [])
  return <section className="intel-section section-wrap" id="intelligence"><div className="section-intro intel-intro"><span className="section-kicker">{t.intelligence}</span><h2>{t.activity}</h2><p>{t.activitySub}</p></div>
    <div className="intel-panel"><div className="intel-panel-head"><div><span className="intel-live-dot" />{language === 'en' ? 'COMMUNITY MONITOR' : 'सामुदायिक मॉनिटर'}</div><span className="verified-tag"><BadgeCheck size={14} />{language === 'en' ? 'Verified only' : 'केवल सत्यापित'}</span></div>
      {state === 'loading' && <div className="intel-message"><span className="spinner" />{t.loading}</div>}
      {state === 'error' && <div className="intel-message"><CircleAlert size={19} />{t.backendError}</div>}
      {state === 'empty' && <div className="intel-empty"><div className="intel-empty-icon"><History size={24} /></div><h3>{t.empty}</h3><p>{t.emptySub}</p></div>}
      {state === 'ready' && <div className="intel-data"><div className="intel-stat-row">{data?.stats && Object.entries(data.stats).map(([key, value]) => <div className="intel-stat" key={key}><span>{key}</span><b>{value}</b></div>)}</div>{data?.dailyTrends?.length ? <div className="trend-chart" aria-label="Threat report trends"><div className="trend-caption">{language === 'en' ? 'Reported trends' : 'रिपोर्ट किए गए रुझान'}</div><div className="trend-bars">{data.dailyTrends.map((item, index) => <div className="trend-column" key={`${item.label}-${index}`}><span style={{ height: `${Math.max(8, Math.min(100, item.value))}%` }} /><small>{item.label}</small></div>)}</div></div> : null}<ul className="reported-list">{data?.reports?.map((item, index) => <li key={`${item.handle}-${index}`}><span className="report-type">{item.type}</span><b>{item.handle}</b><span>{item.category}</span><time>{item.reportedAt}</time></li>)}</ul></div>}
    </div><p className="intel-disclaimer"><LockKeyhole size={13} />{language === 'en' ? 'Only reports from the configured service appear here. No statistics are estimated or fabricated.' : 'यहाँ केवल कॉन्फ़िगर की गई सेवा की रिपोर्ट दिखाई जाती हैं। कोई आँकड़ा अनुमान से नहीं बनाया जाता।'}</p></section>
}

function HowItWorks({ language }: { language: Language }) {
  const t = copy[language]
  const icons = [MessageSquareText, ScanLine, Sparkles, ShieldCheck]
  return <section className="how-section section-wrap" id="how-it-works"><div className="section-intro"><span className="section-kicker">{language === 'en' ? 'THE PROCESS' : 'प्रक्रिया'}</span><h2>{t.how}</h2><p>{t.howSub}</p></div><div className="steps-grid">{t.steps.map((step, index) => { const Icon = icons[index]; return <article className="step-card" key={step}><span className="step-index">{String(index + 1).padStart(2, '0')}</span><span className="step-icon"><Icon size={21} /></span><h3>{step}</h3><p>{[language === 'en' ? 'Choose a message, image, QR code or UPI ID to review.' : 'जाँच के लिए संदेश, इमेज, QR कोड या UPI ID चुनें।', language === 'en' ? 'Signals are checked by the analysis service you configure.' : 'आपकी कॉन्फ़िगर की गई सेवा संकेतों की जाँच करती है।', language === 'en' ? 'See the returned signals, category and explanation.' : 'मिले हुए संकेत, श्रेणी और स्पष्टीकरण देखें।', language === 'en' ? 'Use the recommendation and verify through trusted channels.' : 'सुझाव अपनाएँ और विश्वसनीय माध्यम से पुष्टि करें।'][index]}</p></article> })}</div></section>
}

function About({ language }: { language: Language }) {
  const t = copy[language]
  return <section className="about-section section-wrap" id="about"><div className="about-heading"><span className="section-kicker">{language === 'en' ? 'ABOUT THE SHIELD' : 'शील्ड के बारे में'}</span><h2>{t.about}</h2><p>{t.aboutSub}</p></div><div className="about-notes"><article><span className="about-icon"><LockKeyhole size={18} /></span><div><h3>{t.privacy}</h3><p>{t.privacySub}</p></div></article><article><span className="about-icon"><AlertTriangle size={18} /></span><div><h3>{language === 'en' ? 'Use your judgement' : 'अपना विवेक इस्तेमाल करें'}</h3><p>{t.limitationsSub}</p></div></article></div></section>
}

export default function Page() {
  const [language, setLanguage] = useState<Language>('en')
  const [noticeText, setNoticeText] = useState('')
  const t = copy[language]
  const showNotice = (message: string) => { setNoticeText(message); window.setTimeout(() => setNoticeText(''), 3200) }
  useEffect(() => { const handler = (event: Event) => showNotice((event as CustomEvent<string>).detail); window.addEventListener('shield-notice', handler); return () => window.removeEventListener('shield-notice', handler) }, [])
  return <main className="app-shell"><Header language={language} setLanguage={setLanguage} /><Hero language={language} /><div className="trust-strip"><span><ShieldCheck size={16} />{language === 'en' ? 'SECURITY THAT PUTS PEOPLE FIRST' : 'लोगों की सुरक्षा सबसे पहले'}</span><span className="trust-strip-rule" /><span>{language === 'en' ? 'Pause. Verify. Then pay.' : 'रुकें। जाँचें। फिर भुगतान करें।'}</span></div><Scanner language={language} notice={showNotice} /><Intelligence language={language} /><HowItWorks language={language} /><About language={language} /><footer className="site-footer"><a className="brand footer-brand" href="#home"><span className="brand-mark"><ShieldCheck size={19} /></span><span>UPI Scam <b>Shield</b></span></a><span>{t.footer}</span><span className="footer-legal">{language === 'en' ? 'Not affiliated with any bank or payment provider.' : 'किसी बैंक या भुगतान सेवा से संबद्ध नहीं।'}</span></footer>{noticeText && <div className="toast-message" role="status"><Check size={16} />{noticeText}</div>}</main>
}
