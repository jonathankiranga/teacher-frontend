import React, { useEffect, useState } from 'react';
import { deleteTeacherSignature, getTeacherSignature, uploadTeacherSignature } from '../utils/api.js';

export default function TeacherSignatureManager() {
  const [signature, setSignature] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadSignature() {
    setLoading(true);
    try {
      const data = await getTeacherSignature();
      setSignature(data.signature_data_url || null);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load your saved signature.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadSignature(); }, []);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setMessage('');
    setError('');
    if (file.type !== 'image/png' || !file.name.toLowerCase().endsWith('.png')) {
      setError('Select a PNG image file.');
      return;
    }
    if (file.size > 512 * 1024) {
      setError('The PNG file must be 512 KB or smaller.');
      return;
    }
    setSaving(true);
    try {
      await uploadTeacherSignature(file);
      setMessage('Signature saved. It will appear on reports for classes where you are the designated class teacher.');
      await loadSignature();
    } catch (err) {
      setError(err.response?.data?.error || 'Signature upload failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Remove your saved signature from future reports?')) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await deleteTeacherSignature();
      setSignature(null);
      setMessage('Saved signature removed.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not remove signature.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={{ maxWidth: 680, margin: '14px auto 0', padding: '0 12px' }}>
      <div style={{ background: '#fff', borderRadius: 12, padding: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#333' }}>My Report Signature</div>
        <p style={{ fontSize: 12, color: '#777', margin: '5px 0 10px' }}>Upload your handwritten signature as a PNG (maximum 512 KB). It is used on reports only for classes where you are the designated class teacher.</p>
        {loading ? <p style={{ fontSize: 12, color: '#888' }}>Loading signature…</p> : signature ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: 6, background: '#fff' }}>
              <img src={signature} alt="Your saved signature" style={{ display: 'block', maxWidth: 190, maxHeight: 65, objectFit: 'contain' }} />
            </div>
            <span style={{ fontSize: 11, color: '#2E7D32' }}>Signature saved</span>
          </div>
        ) : <p style={{ fontSize: 12, color: '#999', marginBottom: 10 }}>No signature uploaded.</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '8px 13px', borderRadius: 8, background: '#7B4F9B', color: '#fff', fontSize: 12, fontWeight: 600, cursor: saving ? 'wait' : 'pointer', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'Saving…' : signature ? 'Replace PNG' : 'Upload PNG'}
            <input type="file" accept=".png,image/png" onChange={handleFile} disabled={saving} style={{ display: 'none' }} />
          </label>
          {signature && <button type="button" onClick={handleDelete} disabled={saving} style={{ padding: '8px 13px', borderRadius: 8, border: '1px solid #E5E7EB', color: '#B91C1C', fontSize: 12 }}>Remove</button>}
        </div>
        {message && <p role="status" style={{ fontSize: 12, color: '#2E7D32', marginTop: 8 }}>{message}</p>}
        {error && <p role="alert" style={{ fontSize: 12, color: '#C62828', marginTop: 8 }}>{error}</p>}
      </div>
    </section>
  );
}
