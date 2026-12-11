import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addHomeworkLink, createHomework, getHomework, getHomeworkOptions, publishHomework, uploadHomeworkAttachment, withdrawHomework } from '../utils/api.js';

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
  const [termExpiresAt, setTermExpiresAt] = useState('');
  const [files, setFiles] = useState([]);
  const [resourceLinks, setResourceLinks] = useState('');
  const [draftLinks, setDraftLinks] = useState({});
  const [uploadingLinksId, setUploadingLinksId] = useState(null);
  const [draftFiles, setDraftFiles] = useState({});
  const [uploadingDraftId, setUploadingDraftId] = useState(null);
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
        issued_at: issuedAt, due_at: dueAt || null, term_expires_at: termExpiresAt, recipient_mode: recipientMode,
        student_ids: recipientMode === 'selected' ? studentIds : []
      });
      const urls = resourceLinks.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
      const failedLinks = [];
      for (const url of urls) {
        try { await addHomeworkLink(result.assignment_id, url); }
        catch (_) { failedLinks.push(url); }
      }
      if (failedLinks.length) setDraftLinks(current => ({ ...current, [result.assignment_id]: failedLinks.join('\\n') }));
      const failedFiles = [];
      for (const file of files) {
        try { await uploadHomeworkAttachment(result.assignment_id, file); }
        catch (_) { failedFiles.push(file); }
      }
      if (failedFiles.length) setDraftFiles(current => ({ ...current, [result.assignment_id]: failedFiles }));
      setNotice(failedFiles.length || failedLinks.length
        ? 'Draft saved. ' + failedFiles.length + ' attachment(s) and ' + failedLinks.length + ' link(s) failed. Review the draft before publishing.'
        : 'Draft saved with its attachments and learning links. Review it below and publish when ready.');
      setTitle(''); setInstructions(''); setDueAt(''); setTermExpiresAt(''); setFiles([]); setResourceLinks(''); setStudentIds([]);
      await load();
      if (result.assignment_id) document.getElementById('homework-list')?.scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      setError(e.response?.data?.error || 'Unable to save homework.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDraftUpload(id) {
    const selected = draftFiles[id] || [];
    if (!selected.length) return;
    setUploadingDraftId(id); setError(''); setNotice('');
    const remaining = selected.slice();
    try {
      while (remaining.length) {
        await uploadHomeworkAttachment(id, remaining[0]);
        remaining.shift();
        setDraftFiles(current => ({ ...current, [id]: remaining.slice() }));
      }
      setNotice('All selected attachments uploaded successfully.');
    } catch (e) {
      setDraftFiles(current => ({ ...current, [id]: remaining.slice() }));
      setError(e.response?.data?.error || 'One or more attachments could not be uploaded. Select the remaining files and retry.');
    } finally {
      setUploadingDraftId(null);
    }
  }

  async function handleDraftLinks(id) {
    const urls = String(draftLinks[id] || '').split(/\r?\n/).map(value => value.trim()).filter(Boolean);
    if (!urls.length) return;
    setUploadingLinksId(id); setError('');
    const failed = [];
    for (const url of urls) {
      try { await addHomeworkLink(id, url); }
      catch (_) { failed.push(url); }
    }
    setDraftLinks(current => ({ ...current, [id]: failed.join('\n') }));
    setNotice(failed.length ? failed.length + ' link(s) still need correction.' : 'Learning links added successfully.');
    setUploadingLinksId(null);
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
              <div><label className="block text-xs font-semibold mb-1">Term expiry date *</label><input type="date" style={fieldStyle} value={termExpiresAt} onChange={e => setTermExpiresAt(e.target.value)} required /><p className="text-[11px] text-gray-500 mt-1">Attachments will be removed from server storage after this date. Homework history remains in the database.</p></div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">External learning links (optional)</label>
              <textarea style={{ ...fieldStyle, minHeight: 75, resize: "vertical" }} value={resourceLinks} onChange={e => setResourceLinks(e.target.value)} placeholder="Enter one HTTP or HTTPS URL per line" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Attachments (optional)</label>
              <input type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.mp3,.wav,.m4a,.ogg,.mp4,.webm,.mov" onChange={e => setFiles(Array.from(e.target.files || []))} style={fieldStyle} />
              <p className="text-[11px] text-gray-500 mt-1">PDF, Word, images, audio and video. Maximum 25 MB per file.</p>
              {files.length > 0 && <ul className="text-xs text-gray-600 mt-2 space-y-1">{files.map((file, index) => <li key={file.name + index}>{file.name} · {(file.size / 1048576).toFixed(1)} MB</li>)}</ul>}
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
            <button type="submit" disabled={saving || !classId || !termExpiresAt || (recipientMode === 'selected' && !studentIds.length)} className="btn-primary">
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
                <div className="flex flex-wrap gap-3 text-[11px] text-gray-500 mt-3"><span>{a.recipient_count} students</span><span>{a.viewed_count || 0} viewed</span>{a.due_at && <span>Due {new Date(a.due_at).toLocaleString()}</span>}{a.term_expires_at && <span>Files expire {new Date(a.term_expires_at).toLocaleDateString()}</span>}</div>
                {a.status === 'draft' && <div className="mt-3 space-y-2">
                  <input type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp,.mp3,.wav,.m4a,.ogg,.mp4,.webm,.mov" onChange={e => setDraftFiles(current => ({ ...current, [a.assignment_id]: Array.from(e.target.files || []) }))} style={fieldStyle} />
                  {(draftFiles[a.assignment_id] || []).length > 0 && <p className="text-[11px] text-gray-500">{draftFiles[a.assignment_id].length} file(s) selected for upload.</p>}
                  <textarea style={{ ...fieldStyle, minHeight: 58, resize: "vertical" }} value={draftLinks[a.assignment_id] || ""} onChange={e => setDraftLinks(current => ({ ...current, [a.assignment_id]: e.target.value }))} placeholder="Add one HTTP/HTTPS learning link per line" />
                  <div className="flex gap-2">
                    <button onClick={() => handleDraftLinks(a.assignment_id)} disabled={uploadingLinksId === a.assignment_id || !String(draftLinks[a.assignment_id] || "").trim()} className="btn-secondary text-xs">{uploadingLinksId === a.assignment_id ? "Adding links…" : "Add learning links"}</button>
                    <button onClick={() => handleDraftUpload(a.assignment_id)} disabled={uploadingDraftId === a.assignment_id || !(draftFiles[a.assignment_id] || []).length} className="btn-secondary text-xs">{uploadingDraftId === a.assignment_id ? 'Uploading…' : 'Upload attachments'}</button>
                    <button onClick={() => handlePublish(a.assignment_id)} disabled={uploadingDraftId === a.assignment_id || uploadingLinksId === a.assignment_id || (draftFiles[a.assignment_id] || []).length > 0 || Boolean(String(draftLinks[a.assignment_id] || "").trim())} className="btn-primary text-xs">Publish</button>
                  </div>
                </div>}
                {a.status === 'published' && <button onClick={() => handleWithdraw(a.assignment_id)} className="btn-secondary text-xs mt-3">Withdraw</button>}
              </article>
            ))}</div>}
        </section>
      </main>
    </div>
  );
}
