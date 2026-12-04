import React, { useState } from 'react';
import OTPInput from '../components/OTPInput.jsx';
import { requestTeacherOtp, verifyTeacherOtp, selectTeacherSchool } from '../utils/api.js';

export default function TeacherLogin() {
  const [step, setStep] = useState('credential');
  const [credential, setCredential] = useState('');
  const [schools, setSchools] = useState([]);
  const [schoolId, setSchoolId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState('');

  async function handleRequestOtp(e) {
    e.preventDefault();
    const email = credential.trim().toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
      setError('Enter your registered email address.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await requestTeacherOtp(email);
      setSessionId(data.session_id);
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Unable to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(code) {
    setLoading(true);
    setError('');
    try {
      const data = await verifyTeacherOtp(sessionId, code);
      const teacherSchools = (data.schools || []).filter(s => Array.isArray(s.roles) && s.roles.includes('teacher'));
      if (!data.verified || !teacherSchools.length) {
        throw new Error('No active teacher school membership was found for this email.');
      }
      setSchools(teacherSchools);
      setSchoolId('');
      setStep('school');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Invalid or expired code');
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectSchool() {
    setLoading(true);
    setError('');
    try {
      if (!schoolId) throw new Error('Select one of the schools linked to your verified account.');
      const data = await selectTeacherSchool(sessionId, schoolId);
      if (data.role !== 'teacher') throw new Error('This account is not registered as a teacher in the selected school.');
      sessionStorage.setItem('teacher_id', data.teacher_id);
      sessionStorage.setItem('school_id', data.school_id);
      sessionStorage.setItem('role', data.role);
      sessionStorage.setItem('session_id', data.session_id || sessionId);
      window.location.hash = '#/home';
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Unable to open the selected school.');
    } finally {
      setLoading(false);
    }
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
          <h1 className="text-xl font-bold text-[#30213f]">CBC School Platform</h1>
          <p className="text-sm mt-1" style={{ color: '#81758b' }}>Teacher Portal</p>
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
        <div className="rounded-3xl border border-[#ece5f1] bg-white p-7 shadow-[0_20px_60px_rgba(56,32,79,0.09)] sm:p-9"><div className="mb-7"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8b6aa0]">Teacher workspace</p><h2 className="text-3xl font-bold tracking-tight text-[#30213f]">{step === 'credential' ? 'Welcome back' : step === 'otp' ? 'Verify your account' : 'Select your school'}</h2><p className="mt-2 text-sm leading-6 text-[#766d7d]">Sign in securely to access your school workspace.</p></div>
          {step === 'credential' && (
            <form onSubmit={handleRequestOtp}>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#555' }}>
                Registered Email Address
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                value={credential}
                onChange={e => setCredential(e.target.value)}
                className="input-field mb-4"
                autoFocus
                autoComplete="email"
                required
              />
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>
              <p className="text-xs text-center mt-3" style={{ color: '#aaa' }}>
                Verify your email first. Your linked schools will be displayed after OTP verification.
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

          {step === 'school' && (
            <div>
              <p className="mb-3 text-sm text-[#766d7d]">Your email has been verified. Select the school where you are registered as a teacher.</p>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#555' }}>Your linked schools</label>
              <select value={schoolId} onChange={e => setSchoolId(e.target.value)} className="input-field mb-4" required>
                <option value="">Select your school</option>
                {schools.map(s => <option key={s.school_id} value={s.school_id}>{s.school_name}</option>)}
              </select>
              <button type="button" onClick={handleSelectSchool} disabled={loading || !schoolId} className="btn-primary">
                {loading ? 'Opening teacher workspace...' : 'Continue to Teacher Portal'}
              </button>
              <button type="button" onClick={() => { setStep('credential'); setSchools([]); setSchoolId(''); setError(''); }} className="w-full mt-3 text-center text-sm" style={{ color: '#888' }}>
                Use a different email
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
