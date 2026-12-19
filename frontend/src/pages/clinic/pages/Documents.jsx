import React, { useState, useEffect } from 'react';
import api from '../../../api';
import { Card } from '../../../components/ui/Card';
import { PatientSelector } from '../../../components/ui/PatientSelector';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Plus, HelpCircle, FileText, UploadCloud } from 'lucide-react';
import { showToast } from '../../../utils/toast';

const Documents = () => {
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('X-Ray');
  const [submitting, setSubmitting] = useState(false);

  const [file, setFile] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [listError, setListError] = useState(false);
  const patientId = selectedPatient?._id;

  useEffect(() => {
    if (!patientId) return;
    const controller = new AbortController();
    api.get(`/attachments/${patientId}`, { signal: controller.signal })
      .then(({ data }) => setAttachments(current => [...data, ...current.filter(row => !data.some(existing => existing._id === row._id))]))
      .catch(() => { if (!controller.signal.aborted) setListError(true); });
    return () => controller.abort();
  }, [patientId]);

  const download = async (doc) => {
    try {
      const res = await api.get(`/attachments/${patientId}/${doc._id}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      showToast.error('Could not download the attachment.');
    }
  };
  const documents = [...(selectedPatient?.documents || []), ...attachments];

  const handlePatientChange = (patient) => {
    if (submitting || patient?._id === patientId) return;
    setAttachments([]);
    setFile(null);
    setListError(false);
    setSelectedPatient(patient);
    setDocName('');
    setDocType('X-Ray');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!docName.trim() || !selectedPatient) return;

    try {
      setSubmitting(true);
      if (!file || !file.size || file.size > 5 * 1024 * 1024) {
        showToast.error('Select a nonempty file up to 5 MB.');
        return;
      }
      const { data } = await api.post(`/attachments/${patientId}`, file, {
        params: { name: docName.trim(), type: docType, filename: file.name },
        headers: { 'Content-Type': 'application/octet-stream' }
      });
      setAttachments(rows => [...rows, data]);
      setFile(null);
      form.reset();
      setDocName('');
      setDocType('X-Ray');
      showToast.success('Document logged successfully.');
    } catch (err) {
      console.error('Failed to log document:', err);
      showToast.error('Failed to log document.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Document Upload</h1>
        <p className="text-slate-500 text-sm mt-1">Clinic Portal / Upload and manage clinical documents, prescriptions and reports.</p>
      </div>

      {/* Patient Selection Header */}
      <Card className="p-4 bg-slate-50/50">
        <PatientSelector
            endpoint="/attachments/patients"
          value={selectedPatient?._id || ''}
          onChange={handlePatientChange}
        />
      </Card>

      {!selectedPatient ? (
        <Card className="p-12 text-center text-slate-400">
          <HelpCircle size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-base font-semibold text-slate-600">No Patient Selected</p>
          <p className="text-xs text-slate-400 mt-1">Please select an active patient from the dropdown above to manage medical files.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* New Document Mock Upload Form */}
          <Card className="p-6 h-fit lg:col-span-1">
            <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <UploadCloud size={16} className="text-blue-500" />
              Upload Medical File
            </h3>
            <form key={patientId} onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500 uppercase">File / Document Name *</label>
                <Input
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="e.g. Upper Left X-Ray Scan"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500 uppercase">Document Category *</label>
                <Select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  options={[
                    { value: 'X-Ray', label: 'X-Ray / Scan' },
                    { value: 'Prescription', label: 'Prescription File' },
                    { value: 'Lab Report', label: 'Lab Report' },
                    { value: 'Consent Form', label: 'Consent Form' },
                    { value: 'Other', label: 'Other Clinical Note' },
                  ]}
                  required
                />
              </div>
              <div className="border border-dashed border-slate-200 rounded-xl p-4 bg-slate-50/50 flex flex-col items-center justify-center text-center text-xs text-slate-500">
                <UploadCloud size={28} className="text-slate-400 mb-1.5" />
                <span className="font-semibold text-slate-600">Select file to attach</span>
                <input type="file" required aria-label="Select file to attach" onChange={e => setFile(e.target.files[0])} />
                <span className="text-[10px] text-slate-400 mt-0.5">Maximum size: 5MB</span>
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                <Plus size={16} className="mr-1.5" />
                {submitting ? 'Uploading...' : 'Save File Record'}
              </Button>
            </form>
          </Card>

          {/* Documents List */}
          <Card className="p-6 lg:col-span-2 overflow-hidden">
            <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <FileText size={16} className="text-blue-500" />
              Uploaded Files History
            </h3>
            {listError && <p role="alert">Could not load saved attachments.</p>}
            {documents.length === 0 ? (
              <div className="p-8 text-center text-slate-400 italic text-sm">
                No clinical documents uploaded for this patient.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-3 font-medium">Document / File Name</th>
                      <th className="px-4 py-3 font-medium">Category Type</th>
                      <th className="px-4 py-3 font-medium text-right">Upload Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...documents].reverse().map((doc, index) => (
                      <tr key={index} className="hover:bg-slate-50/30 transition-colors">
                        <td className="px-4 py-3 font-semibold text-slate-800 flex items-center gap-2">
                          <FileText size={14} className="text-slate-400 shrink-0" />
                          {doc.filename ? <button className="text-blue-600 underline" onClick={() => download(doc)}>{doc.name}</button> : `${doc.name} (record only)`}
                        </td>
                        <td className="px-4 py-3">
                          <span className="bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded text-xs font-semibold">
                            {doc.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-400 text-right text-xs font-medium">{formatDate(doc.uploadDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default Documents;
