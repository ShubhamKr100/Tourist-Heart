import { useEffect, useState } from 'react';
import { api } from '../api';

const types = ['image/jpeg', 'image/png', 'image/webp'];
const maxSize = 2 * 1024 * 1024;

function readBytes(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Could not read this photo.'));
    reader.readAsDataURL(file);
  });
}

export default function PhotoDraftAssistant({ hostId, existingImages, onApply }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [notes, setNotes] = useState('');
  const [service, setService] = useState('both');
  const [draft, setDraft] = useState(null);
  const [applyFields, setApplyFields] = useState(['title', 'description', 'stayDescription', 'mealDescription']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => uploads.forEach((item) => URL.revokeObjectURL(item.preview)), [uploads]);

  function addUploads(event) {
    const files = Array.from(event.target.files || []);
    if (files.length + selected.length + uploads.length > 3) { setError('Choose up to 3 photos in total.'); event.target.value = ''; return; }
    if (files.some((file) => !types.includes(file.type) || file.size > maxSize || !file.size)) { setError('Use JPEG, PNG, or WebP photos under 2 MB each.'); event.target.value = ''; return; }
    setUploads((current) => [...current, ...files.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    setError(''); event.target.value = '';
  }

  async function generate() {
    setError(''); setBusy(true); setDraft(null);
    try {
      if (!selected.length && !uploads.length) throw new Error('Choose at least one photo.');
      const photos = [];
      for (const index of selected) {
        const response = await fetch(existingImages[index]);
        if (!response.ok) throw new Error('Could not read a saved photo. Upload it from your device instead.');
        const blob = await response.blob();
        if (!types.includes(blob.type) || blob.size > maxSize) throw new Error('Saved photo must be JPEG, PNG, or WebP under 2 MB.');
        photos.push({ mimeType: blob.type, data: await readBytes(blob) });
      }
      for (const { file } of uploads) photos.push({ mimeType: file.type, data: await readBytes(file) });
      const { data } = await api.post('/host/myprofile/draft', { hostId, photos, notes, service });
      setDraft(data);
    } catch (err) { setError(err.response?.data?.message || err.message || 'Could not make a draft. Try again or edit manually.'); }
    finally { setBusy(false); }
  }

  return <section className="service-card photo-draft">
    <button type="button" className="button-secondary" onClick={() => setOpen(!open)}>{open ? 'Close AI draft' : 'Draft with AI'}</button>
    {open && <div className="photo-draft-body"><p>Choose up to 3 room or meal photos. Check every AI suggestion before saving.</p>
      <div className="edit-image-preview">{existingImages.map((url, index) => <label key={`${url}-${index}`}><img src={url} alt={`Saved photo ${index + 1}`} /><input type="checkbox" checked={selected.includes(index)} onChange={() => { setSelected((current) => current.includes(index) ? current.filter((item) => item !== index) : current.length + uploads.length < 3 ? [...current, index] : current); setError(''); }} /> Use photo {index + 1}</label>)}</div>
      <label>Upload photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addUploads} /></label>
      <div className="edit-image-preview">{uploads.map((item) => <div key={item.preview}><img src={item.preview} alt="Upload preview" /><button type="button" className="button-secondary" onClick={() => setUploads((current) => current.filter((entry) => entry !== item))}>Remove</button></div>)}</div>
      <label>Draft type<select value={service} onChange={(event) => setService(event.target.value)}><option value="stay">Stay</option><option value="meal">Meal</option><option value="both">Stay and meal</option></select></label>
      <label>Notes (optional)<textarea value={notes} maxLength={1000} onChange={(event) => setNotes(event.target.value)} placeholder="Add facts you want included." /></label>
      <button type="button" className="cta-button" onClick={generate} disabled={busy || selected.length + uploads.length > 3}>{busy ? 'Making draft...' : draft ? 'Retry draft' : 'Make draft'}</button>
      {error && <p className="error-message" role="alert">{error}</p>}
      {draft && <div className="draft-preview"><h3>Edit draft</h3><p>Clear a checkbox to keep the current form text.</p>{[['title', 'Title'], ['description', 'Description'], ['stayDescription', 'Stay description'], ['mealDescription', 'Meal description']].filter(([key]) => key === 'title' || key === 'description' || service !== (key === 'stayDescription' ? 'meal' : 'stay')).map(([key, label]) => <div key={key}><label className="draft-check"><input type="checkbox" checked={applyFields.includes(key)} onChange={() => setApplyFields((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])} /> Apply {label.toLowerCase()}</label><label>{label}<textarea value={draft[key] || ''} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} /></label></div>)}
        <p><strong>Suggested tags:</strong> {draft.tags?.join(', ') || 'None'}. Tags are not saved.</p><h4>Details to confirm</h4><ul>{draft.detailsToConfirm?.map((item) => <li key={item}>{item}</li>)}</ul>
        <button type="button" className="cta-button" onClick={() => { onApply(draft, applyFields); setOpen(false); }}>Apply draft to form</button><button type="button" className="button-secondary" onClick={() => setDraft(null)}>Dismiss draft</button>
      </div>}
    </div>}
  </section>;
}
