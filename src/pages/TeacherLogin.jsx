import React, { useState } from 'react';
import OTPInput from '../components/OTPInput.jsx';
import { requestTeacherOtp, verifyTeacherOtp, waitForServer, searchSchools } from '../utils/api.js';

export default function TeacherLogin() {
  const [step, setStep] = useState('credential');
  const [credential, setCredential] = useState('');
  const [schoolQuery, setSchoolQuery] = useState('');
  const [schoolResults, setSchoolResults] = useState([]);
  const [schoolId, setSchoolId] = useState('');
  const [schoolSearching, setSchoolSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [waking, setWaking] = useState(false);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState('');

  async function handleRequestOtp(e) {
    e.preventDefault();
    const value = credential.trim();
    if (!schoolId) { setError('Select your school before continuing.'); return; }
    if (!value) return;
    setLoading(true);
    setError('');
    try {
      // Wait for Render to wake up before sending the OTP request
      const ready = await waitForServer({ onWaiting: () => setWaking(true) });
      setWaking(false);
      if (!ready) {
        setError('Server is taking too long to respond. Please try again.');
        setLoading(false);
        return;
      }
      const isEmail = value.includes('@');
      const data = await requestTeacherOtp(
        isEmail ? undefined : value,
        isEmail ? value : undefined,
        'teacher',
        schoolId
      );
      setSessionId(data.session_id);
      setStep('otp');
    } catch (err) {
      const errorMsg = err.response?.data?.error ||
        (err.response?.status === 404 ? 'Teacher not found. Check your phone or email.' :
         err.response?.status === 400 ? 'Invalid format. Try 254712345678 or your email.' :
         err.message || 'Failed to send OTP. Try again.');
      setError(errorMsg);
    }
    setLoading(false);
  }

  async function handleVerify(code) {
    setLoading(true);
    setError('');
    try {
      const data = await verifyTeacherOtp(sessionId, code, 'teacher');
      sessionStorage.setItem('teacher_id', data.teacher_id);
      sessionStorage.setItem('school_id', data.school_id);
      sessionStorage.setItem('role', data.role || 'teacher');
      sessionStorage.setItem('session_id', data.session_id || '');
      window.location.hash = '#/home';
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid or expired code');
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-[#f7f4fa] lg:grid lg:grid-cols-2">
      

      <aside className="relative hidden min-h-screen overflow-hidden bg-gradient-to-br from-[#38204f] via-[#5d3978] to-[#7b4f9b] px-10 py-12 text-white lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:justify-between xl:px-14">
   <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
   <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full border border-white/10" />
   <div className="relative flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold">T</div><div><div className="text-lg font-semibold">CBC School Platform</div><div className="text-xs text-white/65">Teacher workspace</div></div></div>
   <div className="relative max-w-lg py-12"><p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-white/65">Secure portal access</p><h1 className="text-4xl font-bold leading-tight xl:text-5xl">Spend more time teaching. Less time searching.</h1><p className="mt-5 max-w-md text-base leading-7 text-white/75">Quick access to your school, classes, learner records and CBC assessment activities.</p><div className="mt-9 space-y-4"><div className="flex items-center gap-3 text-sm text-white/85"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs">✓</span>Access your assigned school</div><div className="flex items-center gap-3 text-sm text-white/85"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs">✓</span>Record attendance and assessments</div><div className="flex items-center gap-3 text-sm text-white/85"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs">✓</span>Keep learner progress organised</div></div></div>
   <p className="relative text-xs text-white/55">CBC School Platform · Teacher workspace</p>
 </aside><div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10 lg:col-start-2">
        {/* Header */}
        <div className="mb-7 text-center lg:hidden">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-4" style={{ backgroundColor: '#7B4F9B' }}>
            <span className="text-2xl font-bold text-white">E</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Education APP</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.7)' }}>Powered by Smarternow Data Venture</p>
        </div>

        {/* Feature highlights */}
        <div className="hidden">
          <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.95)' }}>
            Free digital tools for Kenyan teachers. Track attendance, record CBC assessments, and generate report cards — offline first.
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {['Offline attendance', 'CBC assessments', 'Report cards', 'Free for schools'].map(f => (
              <div key={f} className="flex items-center gap-1.5 px-3 py-2 rounded-lg" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
                <span style={{ color: '#81C784' }}>✓</span>
                <span style={{ color: 'rgba(255,255,255,0.85)' }}>{f}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Login card */}
        <div className="rounded-3xl border border-[#ece5f1] bg-white p-7 shadow-[0_20px_60px_rgba(56,32,79,0.09)] sm:p-9"><div className="mb-7"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8b6aa0]">Teacher workspace</p><h2 className="text-3xl font-bold tracking-tight text-[#30213f]">{step === 'credential' ? 'Welcome back' : 'Verify your account'}</h2><p className="mt-2 text-sm leading-6 text-[#766d7d]">Sign in securely to access your school workspace.</p></div>
          {step === 'credential' && (
            <form onSubmit={handleRequestOtp}>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#555' }}>
                School
              </label>
              <input
                type="search"
                placeholder="Type your school name"
                value={schoolQuery}
                onChange={async e => {
                  const value = e.target.value;
                  setSchoolQuery(value);
                  setSchoolId('');
                  if (value.trim().length < 2) { setSchoolResults([]); return; }
                  setSchoolSearching(true);
                  try {
                    const result = await searchSchools(value.trim());
                    setSchoolResults(result.schools || []);
                  } catch { setSchoolResults([]); }
                  finally { setSchoolSearching(false); }
                }}
                className="input-field mb-2"
                autoComplete="organization"
                required
              />
              {schoolResults.length > 0 && (
                <select
                  value={schoolId}
                  onChange={e => {
                    const selected = schoolResults.find(s => s.school_id === e.target.value);
                    setSchoolId(e.target.value);
                    if (selected) setSchoolQuery(selected.school_name);
                  }}
                  className="input-field mb-4"
                  required
                >
                  <option value="">Select matching school</option>
                  {schoolResults.map(s => <option key={s.school_id} value={s.school_id}>{s.school_name}{s.region ? ` — ${s.region}` : ''}</option>)}
                </select>
              )}
              {schoolSearching && <p className="text-xs mb-3" style={{ color: '#888' }}>Searching schools…</p>}
              {schoolId && <p className="text-xs mb-3" style={{ color: '#2E7D32' }}>School selected</p>}
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#555' }}>
                Phone or Email
              </label>
              <input
                type="text"
                placeholder="254712345678 or you@email.com"
                value={credential}
                onChange={e => setCredential(e.target.value)}
                className="input-field mb-4"
                autoFocus
                autoComplete="email tel"
                required
              />
              <button type="submit" disabled={loading} className="btn-primary">
                {waking ? 'Please wait…' : loading ? 'Sending OTP...' : 'Continue'}
              </button>
              <p className="text-xs text-center mt-3" style={{ color: '#aaa' }}>
                Your staff access is verified against the school you selected
              </p>
            </form>
          )}

          {step === 'otp' && (
            <div>
              <p className="text-sm mb-1 text-center" style={{ color: '#666' }}>
                Enter the code sent to
              </p>
              <p className="text-base font-semibold mb-5 text-center" style={{ color: '#7B4F9B' }}>
                {credential}
              </p>
              <OTPInput onComplete={handleVerify} />
              <button
                onClick={() => { setStep('credential'); setError(''); }}
                className="w-full mt-3 text-center text-sm"
                style={{ color: '#888' }}
              >
                ← Use a different phone or email
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-3 p-3 rounded-lg text-sm text-center" style={{ backgroundColor: '#FFEBEE', color: '#C62828' }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
