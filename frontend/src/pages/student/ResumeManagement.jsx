import { useCallback, useEffect, useState } from 'react';
import { Upload, Download, FileText, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

const ResumeManagement = () => {
  const { refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState('');

  const loadResume = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/students/me');
      setStudent(data.data);

      if (data.data?.resume?.fileUrl) {
        const pdfRes = await api.get('/students/me/resume/download?inline=true', {
          responseType: 'blob'
        });
        const nextUrl = URL.createObjectURL(new Blob([pdfRes.data], { type: 'application/pdf' }));
        setPreviewBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResume();
  }, [loadResume]);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      showToast({ type: 'error', title: 'Invalid file', message: 'Only PDF files are permitted.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast({ type: 'error', title: 'File too large', message: 'Maximum resume size is 5 MB.' });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const { data } = await api.post('/students/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setStudent(data.data);
      await loadResume();
      await refreshProfile();
      showToast({
        type: 'success',
        title: 'Resume Uploaded',
        message: 'Your PDF resume has been saved to your profile.'
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Upload failed',
        message: error.response?.data?.message || 'Unable to upload resume.'
      });
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleDownload = async () => {
    try {
      const response = await api.get('/students/me/resume/download', { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = student?.resume?.fileName || 'resume.pdf';
      link.click();
      URL.revokeObjectURL(blobUrl);
    } catch {
      showToast({ type: 'error', title: 'Download failed' });
    }
  };

  const handleAnalyzeResume = async () => {
    setAnalyzing(true);
    try {
      const { data } = await api.post('/students/me/analyze-resume');
      setAnalysisResult(data.data);
      await loadResume();
      showToast({
        type: 'success',
        title: 'Resume Analyzed',
        message: `Detected ${data.data.extractedSkills?.length || 0} skill(s) from your PDF.`
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Analysis failed',
        message: error.response?.data?.message || 'Unable to parse PDF resume.'
      });
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading resume management..." />;
  }

  const resume = student?.resume;
  const hasResume = Boolean(resume?.fileUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Resume Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload, preview, download, or replace your PDF resume (max 5 MB).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasResume && (
            <button type="button" onClick={handleDownload} className="btn-secondary">
              <Download className="h-4 w-4" /> Download PDF
            </button>
          )}
          <label className="btn-primary cursor-pointer">
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : hasResume ? 'Replace Resume' : 'Upload PDF Resume'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="card-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary-light p-2.5 text-primary">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-secondary">
                {hasResume ? resume.fileName : 'No resume uploaded yet'}
              </p>
              <p className="text-xs text-slate-500">
                {hasResume
                  ? `Uploaded ${formatDate(resume.uploadedAt)} · ${(resume.fileSize / 1024).toFixed(1)} KB`
                  : 'Upload a clean PDF resume to unlock job applications'}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-primary">
            Profile Completion: {student?.profileCompletion ?? 0}%
          </span>
        </div>
      </div>

      {hasResume && (
        <div className="card-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-secondary">PDF Resume Skill Analyzer</h2>
              <p className="text-xs text-slate-500">
                Extracts technical skills directly from your uploaded PDF and compares them against
                active campus job requirements.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAnalyzeResume}
              disabled={analyzing}
              className="btn-primary text-xs"
            >
              <Sparkles className="h-4 w-4" />
              {analyzing ? 'Analyzing PDF...' : 'Analyze Resume'}
            </button>
          </div>

          {(analysisResult?.extractedSkills || resume?.extractedSkills)?.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Detected Skills in PDF
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(analysisResult?.extractedSkills || resume.extractedSkills).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-blue-200 bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {analysisResult?.jobComparisons?.length > 0 && (
            <div className="space-y-2 border-t border-slate-200 pt-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Active Job Skill Comparison
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                {analysisResult.jobComparisons.slice(0, 6).map((comp) => (
                  <div key={comp.jobId} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-secondary">
                      <span>{comp.title} ({comp.companyName})</span>
                      <span className="text-primary">{comp.matchPercentage}% match</span>
                    </div>
                    {comp.missingSkills.length > 0 ? (
                      <p className="mt-1 text-slate-600">
                        Missing: <span className="text-danger font-medium">{comp.missingSkills.join(', ')}</span>
                      </p>
                    ) : (
                      <p className="mt-1 text-success font-medium">All required skills matched</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {hasResume && previewBlobUrl && (
        <div className="card-surface overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            Authenticated Live PDF Preview
          </div>
          <iframe
            title="Student Resume Preview"
            src={previewBlobUrl}
            className="h-[680px] w-full bg-slate-100"
          />
        </div>
      )}
    </div>
  );
};

export default ResumeManagement;

