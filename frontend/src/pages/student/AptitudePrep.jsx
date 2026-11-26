import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Gauge, BookOpen, CheckCircle2, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

const PREP_RESOURCES = [
  {
    title: 'Quantitative & Probability Drills',
    topic: 'Time & Work, Ratios, Permutations, Data Interpretation'
  },
  {
    title: 'DSA & Algorithmic Patterns',
    topic: 'Arrays, Sliding Window, Trees/Graphs (BFS/DFS), Dynamic Programming'
  },
  {
    title: 'Core CS & System Design Basics',
    topic: 'DBMS Indexing, ACID, REST APIs, OS Scheduling, HTTP & Security'
  }
];

const AptitudePrep = () => {
  const { showToast } = useToast();

  const [readiness, setReadiness] = useState(null);
  const [modules, setModules] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTest, setActiveTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsRes, catalogRes, historyRes] = await Promise.all([
        api.get('/analytics/student'),
        api.get('/assessments'),
        api.get('/assessments/my')
      ]);
      setReadiness(analyticsRes.data.data?.readiness || null);
      setModules(catalogRes.data.data || []);
      setHistory(historyRes.data.data || []);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const startTest = (mod) => {
    setActiveTest(mod);
    setAnswers({});
    setLastResult(null);
  };

  const handleSubmitTest = async (e) => {
    e.preventDefault();
    if (!activeTest) return;

    setSubmitting(true);
    try {
      const payload = {
        category: activeTest.category,
        answers: activeTest.questions.map((q) => ({
          questionId: q.id,
          selectedOption: answers[q.id] ?? -1
        }))
      };
      const { data } = await api.post('/assessments/attempt', payload);
      setLastResult(data.data.assessment);
      setActiveTest(null);
      showToast({
        type: 'success',
        title: `Scored ${data.data.assessment.percentage}%`,
        message: 'Assessment saved to MongoDB and readiness score updated.'
      });
      loadData();
    } catch (error) {
      showToast({ type: 'error', title: 'Submission failed', message: error.response?.data?.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading assessments & placement readiness..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Aptitude Practice & Placement Readiness</h1>
        <p className="mt-1 text-sm text-slate-600">
          Take timed MCQ assessments and track your weighted institutional readiness score.
        </p>
      </div>

      {readiness && (
        <div className="card-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary-light p-3 text-primary">
                <Gauge className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-secondary">
                  Placement Readiness Score: {readiness.totalScore}/100
                </h2>
                <p className="text-xs font-semibold text-primary">{readiness.band}</p>
              </div>
            </div>
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600 max-w-md">
              {readiness.disclaimer}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            <div className="rounded-lg border border-slate-200 p-3 text-center">
              <p className="text-[11px] text-slate-500 uppercase">Academics (30)</p>
              <p className="mt-1 text-lg font-bold text-secondary">{readiness.breakdown?.academics ?? 0}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 text-center">
              <p className="text-[11px] text-slate-500 uppercase">Profile (20)</p>
              <p className="mt-1 text-lg font-bold text-secondary">{readiness.breakdown?.profile ?? 0}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 text-center">
              <p className="text-[11px] text-slate-500 uppercase">Aptitude (25)</p>
              <p className="mt-1 text-lg font-bold text-secondary">{readiness.breakdown?.aptitude ?? 0}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 text-center">
              <p className="text-[11px] text-slate-500 uppercase">Mock Int. (15)</p>
              <p className="mt-1 text-lg font-bold text-secondary">{readiness.breakdown?.mockInterview ?? 0}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 text-center">
              <p className="text-[11px] text-slate-500 uppercase">Skills (10)</p>
              <p className="mt-1 text-lg font-bold text-secondary">{readiness.breakdown?.skills ?? 0}</p>
            </div>
          </div>

          {readiness.recommendations?.length > 0 && (
            <div className="rounded-lg bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1">
              <p className="font-bold text-secondary">Recommended Next Steps:</p>
              {readiness.recommendations.map((rec, idx) => (
                <p key={idx}>• {rec}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {lastResult && (
        <div className="card-surface border-emerald-200 bg-emerald-50/40 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-secondary">
              Latest Result: {lastResult.title} — {lastResult.score}/{lastResult.maxScore} ({lastResult.percentage}%)
            </h3>
            <span className="text-xs font-semibold text-success">Saved to MongoDB</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(lastResult.responses || []).map((r, i) => (
              <span
                key={r.questionId}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  r.isCorrect ? 'bg-emerald-100 text-success' : 'bg-red-100 text-danger'
                }`}
              >
                {r.isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                Q{i + 1}
              </span>
            ))}
          </div>
        </div>
      )}

      {activeTest ? (
        <form onSubmit={handleSubmitTest} className="card-surface p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-secondary">{activeTest.title}</h2>
              <p className="text-xs text-slate-500">{activeTest.description}</p>
            </div>
            <button type="button" onClick={() => setActiveTest(null)} className="btn-secondary text-xs">
              Cancel Test
            </button>
          </div>

          {activeTest.questions.map((q, qIdx) => (
            <div key={q.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
              <p className="text-sm font-semibold text-secondary">
                {qIdx + 1}. {q.prompt}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => (
                  <label
                    key={optIdx}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                      answers[q.id] === optIdx
                        ? 'border-primary bg-primary-light font-semibold text-primary'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === optIdx}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Grading...' : 'Submit Assessment'}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {modules.map((mod) => (
            <div key={mod.category} className="card-surface p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase">
                  <ClipboardCheck className="h-4 w-4" /> {mod.category}
                </div>
                <h3 className="mt-2 text-base font-bold text-secondary">{mod.title}</h3>
                <p className="mt-1 text-xs text-slate-600">{mod.description}</p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">{mod.questionCount} MCQs</span>
                <button type="button" onClick={() => startTest(mod)} className="btn-primary px-3.5 py-1.5 text-xs">
                  Start Test
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-secondary">Aptitude Preparation Focus</h2>
          </div>
          {PREP_RESOURCES.map((res, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
              <p className="font-bold text-secondary">{res.title}</p>
              <p className="mt-0.5 text-slate-600">{res.topic}</p>
            </div>
          ))}
        </div>

        <div className="card-surface p-5 space-y-3">
          <h2 className="text-base font-bold text-secondary">Attempt & Evaluation History</h2>
          {history.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No assessments or mock interviews recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {history.map((item) => (
                <div key={item._id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs">
                  <div>
                    <p className="font-bold text-secondary">{item.title}</p>
                    <p className="text-slate-500">
                      {item.category.replace('_', ' ')} · {formatDate(item.completedAt)}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 font-bold text-primary">
                    {item.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AptitudePrep;

