import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

const StudentPerformance = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [mockInterviewScore, setMockInterviewScore] = useState('');
  const [aptitudeScore, setAptitudeScore] = useState('');
  const [facultyFeedback, setFacultyFeedback] = useState('');
  const [recommendedByFaculty, setRecommendedByFaculty] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAssigned = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/faculty/assigned-students?limit=100');
      const list = data.data || [];
      setStudents(list);
      if (list.length > 0 && !selectedId) {
        selectStudent(list[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssigned();
  }, []);

  const selectStudent = (student) => {
    setSelectedId(student._id);
    setMockInterviewScore(student.mockInterviewScore ?? 0);
    setAptitudeScore('');
    setFacultyFeedback(student.facultyFeedback || '');
    setRecommendedByFaculty(Boolean(student.recommendedByFaculty));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    try {
      const payload = {
        mockInterviewScore: Number(mockInterviewScore),
        ...(aptitudeScore !== '' ? { aptitudeScore: Number(aptitudeScore) } : {}),
        facultyFeedback,
        recommendedByFaculty
      };
      await api.patch(`/faculty/students/${selectedId}/evaluation`, payload);
      showToast({
        type: 'success',
        title: 'Evaluation Recorded',
        message: 'Student mock/aptitude metrics and feedback updated in MongoDB.'
      });
      await loadAssigned();
    } catch (error) {
      showToast({ type: 'error', title: 'Update failed', message: error.response?.data?.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading assigned cohort..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Student Performance & Evaluations</h1>
        <p className="mt-1 text-sm text-slate-600">
          Record mock interview scores, aptitude scores, and structured feedback for assigned students.
        </p>
      </div>

      {students.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No students are currently assigned to you. Ask the Admin/TPO to assign a student cohort.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card-surface p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 px-2">
              Select Student ({students.length})
            </h2>
            <div className="max-h-96 overflow-y-auto space-y-1.5">
              {students.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => selectStudent(s)}
                  className={`w-full rounded-lg p-3 text-left transition ${
                    selectedId === s._id
                      ? 'bg-primary-light text-primary border border-blue-200'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <p className="text-sm font-semibold">{s.personalDetails?.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {s.academicDetails?.rollNumber} · Mock {s.mockInterviewScore ?? 0}/100 · Apt {s.aptitudeAverageScore ?? 0}%
                  </p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="card-surface p-6 space-y-4 lg:col-span-2">
            <h2 className="text-base font-bold text-secondary">Evaluation Form</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label">Mock Interview Score (0–100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={mockInterviewScore}
                  onChange={(e) => setMockInterviewScore(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="input-label">New Aptitude Test Score (0–100, optional)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Leave blank to keep existing average"
                  value={aptitudeScore}
                  onChange={(e) => setAptitudeScore(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="input-label">Mentoring Feedback</label>
              <textarea
                rows={4}
                value={facultyFeedback}
                onChange={(e) => setFacultyFeedback(e.target.value)}
                placeholder="Strengths, technical gaps, and interview readiness notes..."
                className="input-field"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium text-secondary">
              <input
                type="checkbox"
                checked={recommendedByFaculty}
                onChange={(e) => setRecommendedByFaculty(e.target.checked)}
              />
              Recommend this student for campus placement drives
            </label>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Evaluation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default StudentPerformance;

