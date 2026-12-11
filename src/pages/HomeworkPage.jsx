import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createHomework, getHomework, getHomeworkOptions, publishHomework, withdrawHomework } from '../utils/api.js';

const fieldStyle = { width: '100%', border: '1px solid #DDD5E5', borderRadius: 9, padding: '10px 11px', fontSize: 13, background: '#fff' };

export default function HomeworkPage() {
  const navigate = useNavigate();
  const teacherId = sessionStorage.getItem('teacher_id');
  const [options, setOptions] = useState({ classes: [], learning_areas: [], students: [] });
  const [assignments, setAssignments] = useState([]);
  const [classId, setClassId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [issuedAt, setIssuedAt] = useState(new Date().toISOString().slice(0, 10));
  const [dueAt, setDueAt] = useState('');
  const [recipientMode, setRecipientMode] = useState('class');
  const [studentIds, setStudentIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const classStudents = useMemo(
    () => options.students.filter(student => String(student.class_id) === String(classId)),
    [options.students, classId]
  );

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [o, a] = await Promise.all([getHomeworkOptions(), getHomework()]);
      setOptions(o);
      setAssignments(a.assignments || []);
    } catch (e) {
      setError(e.response?.data?.error || 'Unable to load homework.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!teacherId) { navigate('/teacher/login', { replace: true }); return; }
    load();
  }, [teacherId, navigate]);

  function toggleStudent(id) {
    setStudentIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true); setError(''); setNotice('');
    try {
      const result = await createHomework({
        title, instructions, class_id: Number(classId), area_id: areaId ? Number(areaId) : null,
        issued_at: issuedAt, due_at: dueAt || null, recipient_mode: recipientMode,
        student_ids: recipientMode === 'selected' ? studentIds : []
      });
      setNotice('Draft saved. Review it below and publish when ready.');
      setTitle(''); setInstructions(''); setDueAt(''); setStudentIds([]);
      await load();
      if (result.assignment_id) document.getElementById('homework-list')?.scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      setError(e.response?.data?.error || 'Unable to save homework.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish(id) {
    setError(''); setNotice('');
    try { await publishHomework(id); setNotice('Homework published for its selected students.'); await load(); }
    catch (e) { setError(e.response?.data?.error || 'Unable to publish homework.'); }
  }

  async function handleWithdraw(id) {
    if (!window.confirm('Withdraw this homework? It will no longer appear in the Parent Portal.')) return;
    setError(''); setNotice('');
    try { await withdrawHomework(id); setNotice('Homework withdrawn.'); await load(); }
    catch (e) { setError(e.response?.data?.error || 'Unable to withdraw homework.'); }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F8F7FA', paddingBottom: 78 }}>
      <header style={{ background: '#fff', borderBottom: '1px solid #EEE8F2', padding: '14px 16px' }}>
        <div style={{ maxWidth: 850, margin: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button onClick={() => navigate('/home')} className="btn-ghost text-sm">Back</button>
          <h1 style={{ fontWeight: 800, color: '#33253E' }}>Homework & Assignments</h1>
          <span style={{ width: 42 }} />
        </div>
      </header>
      <main style={{ maxWidth: 850, margin: 'auto', padding: 16 }}>
        <section style={{ background: '#fff', border: '1px solid #EEE8F2', borderRadius: 14, padding: 16 }}>
          <h2 style={{ fontWeight: 800, color: '#33253E', marginBottom: 4 }}>Create homework</h2>
          <p style={{ fontSize: 12, color: '#81778A', marginBottom: 14 }}>Save as a draft first. Drafts are not visible to parents until published.</p>
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
            <div>
              <label className="block text-xs font-semibold mb-1">Title *</label>
              <input style={fieldStyle} value={title} onChange={e => setTitle(e.target.value)} maxLength={180} required placeholder="e.g. Fractions practice" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Instructions</label>
              <textarea style={{ ...fieldStyle, minHeight: 105, resize: 'vertical' }} value={instructions} onChange={e => setInstructions(e.target.value)} placeholder="Explain what the learner should do..." />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Class *</label>
                <select style={fieldStyle} value={classId} onChange={e => { setClassId(e.target.value); setStudentIds([]); }} required>
                  <option value="">Select class</option>
                  {options.classes.map(c => <option key={c.class_id} value={c.class_id}>{c.class_name}{c.stream ? ' · ' + c.stream : ''}</option>)}
                </select>
              </div>
              <div><label className="block text-xs font-semibold mb-1">Learning area (optional)</label>
                <select style={fieldStyle} value={areaId} onChange={e => setAreaId(e.target.value)}>
                  <option value="">Select learning area</option>
                  {options.learning_areas.map(a => <option key={a.area_id} value={a.area_id}>{a.area_name}</option>)}
                </select>
              </div>
              <div><label className="block text-xs font-semibold mb-1">Date issued</label><input type="date" style={fieldStyle} value={issuedAt} onChange={e => setIssuedAt(e.target.value)} required /></div>
              <div><label className="block text-xs font-semibold mb-1">Due date (optional)</label><input type="datetime-local" style={fieldStyle} value={dueAt} onChange={e => setDueAt(e.target.value)} /></div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-2">Assign to</label>
              <div className="flex gap-4 text-sm">
                <label className="flex items-center gap-2"><input type="radio" checked={recipientMode === 'class'} onChange={() => setRecipientMode('class')} /> Entire class</label>
                <label className="flex items-center gap-2"><input type="radio" checked={recipientMode === 'selected'} onChange={() => setRecipientMode('selected')} /> Selected students</label>
              </div>
              {recipientMode === 'selected' && (
                <div style={{ marginTop: 10, border: '1px solid #EEE8F2', borderRadius: 9, padding: 10, maxHeight: 190, overflowY: 'auto' }}>
                  {!classId ? <p className="text-xs text-gray-500">Select a class first.</p> : classStudents.length === 0 ? <p className="text-xs text-gray-500">No active students in this class.</p> :
                    classStudents.map(student => <label key={student.student_id} className="flex items-center gap-2 py-1.5 text-sm">
                      <input type="checkbox" checked={studentIds.includes(student.student_id)} onChange={() => toggleStudent(student.student_id)} />
                      {student.full_name}
                    </label>)}
                </div>
              )}
            </div>
            {error && <p style={{ color: '#B42318', fontSize: 12 }}>{error}</p>}
            {notice && <p style={{ color: '#247A45', fontSize: 12 }}>{notice}</p>}
            <button type="submit" disabled={saving || !classId || (recipientMode === 'selected' && !studentIds.length)} className="btn-primary">
              {saving ? 'Saving draft...' : 'Save homework draft'}
            </button>
          </form>
        </section>

        <section id="homework-list" style={{ marginTop: 20 }}>
          <div className="flex items-center justify-between mb-3"><h2 style={{ fontWeight: 800, color: '#33253E' }}>Your homework</h2><button onClick={load} className="btn-ghost text-xs">Refresh</button></div>
          {loading ? <p className="text-sm text-gray-500 py-6 text-center">Loading assignments...</p> :
            assignments.length === 0 ? <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-500">No homework created yet.</div> :
            <div className="space-y-3">{assignments.map(a => (
              <article key={a.assignment_id} className="bg-white rounded-xl border border-[#EEE8F2] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><h3 className="font-bold text-sm text-[#33253E]">{a.title}</h3><p className="text-xs text-gray-500 mt-1">{a.class_name}{a.area_name ? ' · ' + a.area_name : ''}</p></div>
                  <span className="text-[10px] font-bold uppercase rounded-full px-2 py-1" style={{ background: a.status === 'published' ? '#EAF6EF' : a.status === 'withdrawn' ? '#FDECEC' : '#F2EEF5', color: a.status === 'published' ? '#247A45' : a.status === 'withdrawn' ? '#B42318' : '#684184' }}>{a.status}</span>
                </div>
                {a.instructions && <p className="text-xs text-gray-600 mt-3 whitespace-pre-wrap">{a.instructions}</p>}
                <div className="flex flex-wrap gap-3 text-[11px] text-gray-500 mt-3"><span>{a.recipient_count} students</span><span>{a.viewed_count || 0} viewed</span>{a.due_at && <span>Due {new Date(a.due_at).toLocaleString()}</span>}</div>
                {a.status === 'draft' && <button onClick={() => handlePublish(a.assignment_id)} className="btn-primary text-xs mt-3">Publish</button>}
                {a.status === 'published' && <button onClick={() => handleWithdraw(a.assignment_id)} className="btn-secondary text-xs mt-3">Withdraw</button>}
              </article>
            ))}</div>}
        </section>
      </main>
    </div>
  );
}
