import { useState, useEffect } from 'react';

const EMPTY = { number: '', address: '', lat: 33.228, lon: -8.498 };

export default function BinModal({ mode, bin, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode === 'edit' && bin) {
      setForm({ number: bin.number, address: bin.address, lat: bin.lat, lon: bin.lon });
    } else {
      setForm({ ...EMPTY, ...bin });
    }
  }, [mode, bin]);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = mode === 'edit' ? `/api/bins/${bin.id}` : '/api/bins';
      const res = await fetch(url, {
        method: mode === 'edit' ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      onSaved(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this bin?')) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/bins/${bin.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      onSaved(null);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{mode === 'edit' ? 'Edit bin' : 'Add bin'}</h2>
        {error && <p className="modal-error">{error}</p>}
        <form onSubmit={handleSubmit}>
          <label>
            Bin number
            <input type="number" value={form.number} onChange={e => set('number', e.target.value)} required min="1" />
          </label>
          <label>
            Address
            <input type="text" value={form.address} onChange={e => set('address', e.target.value)} required placeholder="e.g. Sector 3, Block B" />
          </label>
          <label>
            Latitude
            <input type="number" step="any" value={form.lat} onChange={e => set('lat', parseFloat(e.target.value) || 0)} required />
          </label>
          <label>
            Longitude
            <input type="number" step="any" value={form.lon} onChange={e => set('lon', parseFloat(e.target.value) || 0)} required />
          </label>
          <div className="modal-actions">
            {mode === 'edit' && (
              <button type="button" className="btn-danger" onClick={handleDelete} disabled={saving}>Delete</button>
            )}
            <div className="modal-right">
              <button type="button" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
