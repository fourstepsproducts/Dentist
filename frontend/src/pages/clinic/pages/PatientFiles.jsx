import { useEffect, useState } from 'react';
import api from '../../../api';
import { Card } from '../../../components/ui/Card';
import { formatDate } from '../../../utils/date';

const previewTypes = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

export default function PatientFiles({ patient }) {
  const [files, setFiles] = useState(null);
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/attachments/${patient._id}`, { signal: controller.signal })
      .then(({ data }) => setFiles([...data, ...(patient.documents || [])]
        .sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate))))
      .catch(() => { if (!controller.signal.aborted) setError('Unable to load patient files.'); });
    return () => controller.abort();
  }, [patient]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    let url;
    api.get(`/attachments/${patient._id}/${selected._id}`, { responseType: 'blob', signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        const extension = selected.filename.split('.').pop().toLowerCase();
        const type = Object.hasOwn(previewTypes, extension) ? previewTypes[extension] : '';
        url = URL.createObjectURL(data.slice(0, data.size, type || 'application/octet-stream'));
        setPreview({ url, type });
      })
      .catch(() => { if (!controller.signal.aborted) setError('Unable to open this file.'); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [patient._id, selected]);

  function selectFile(file) {
    setPreview(null);
    setError('');
    setSelected(file);
  }

  return <Card className="p-5 space-y-3">
    <h3 className="text-base font-bold text-slate-900">Patient files</h3>
    {error && <p role="alert">{error}</p>}
    {!files && !error && <p role="status">Loading files…</p>}
    {files?.length === 0 && <p className="text-sm text-slate-500">No files uploaded.</p>}
    {files?.map(file => <div key={file._id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
      <div><strong>{file.name}</strong><p className="text-slate-500">{file.type} · {formatDate(file.uploadDate)}</p></div>
      {file.filename ? <button className="text-blue-700 hover:underline" onClick={() => selectFile(selected === file ? null : file)}>
        {selected === file ? 'Close file' : 'View file'}
      </button> : <span className="text-slate-500">Record only</span>}
    </div>)}
    {selected && !preview && !error && <p role="status">Opening file…</p>}
    {preview && <div className="space-y-2 border-t pt-3">
      {preview.type.startsWith('image/') && <img src={preview.url} alt={selected.name} className="max-h-[70vh] max-w-full object-contain" />}
      {preview.type === 'application/pdf' && <iframe src={preview.url} title={selected.name} className="h-[65vh] w-full" />}
      <a href={preview.url} download={selected.filename} className="text-sm text-blue-700 underline">Download {selected.filename}</a>
    </div>}
  </Card>;
}
