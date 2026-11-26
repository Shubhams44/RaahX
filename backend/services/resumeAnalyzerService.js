import fs from 'node:fs/promises';
import { extractText, getDocumentProxy } from 'unpdf';

const BASE_SKILL_CATALOG = [
  'JavaScript',
  'TypeScript',
  'React',
  'Next.js',
  'Angular',
  'Vue',
  'Node.js',
  'Express',
  'Python',
  'Django',
  'Flask',
  'FastAPI',
  'Java',
  'Spring Boot',
  'C++',
  'C#',
  '.NET',
  'Go',
  'Rust',
  'SQL',
  'MySQL',
  'PostgreSQL',
  'MongoDB',
  'Redis',
  'GraphQL',
  'REST API',
  'Docker',
  'Kubernetes',
  'AWS',
  'Azure',
  'GCP',
  'Git',
  'Linux',
  'Tailwind CSS',
  'HTML',
  'CSS',
  'Data Structures',
  'Algorithms',
  'Machine Learning',
  'Deep Learning',
  'Pandas',
  'NumPy',
  'TensorFlow',
  'PyTorch',
  'Power BI',
  'Tableau',
  'Excel'
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Extracts raw text from a PDF buffer and detects skills against the catalog + active job skills.
 */
const extractSkillsFromPdfBuffer = async (buffer, extraSkills = []) => {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { totalPages, text: rawText } = await extractText(pdf, { mergePages: true });
  const text = Array.isArray(rawText) ? rawText.join('\n') : String(rawText || '');

  const candidateMap = new Map();
  [...BASE_SKILL_CATALOG, ...extraSkills].forEach((skill) => {
    const clean = String(skill || '').trim();
    if (clean && !candidateMap.has(clean.toLowerCase())) {
      candidateMap.set(clean.toLowerCase(), clean);
    }
  });

  const extracted = [];
  for (const [, displayName] of candidateMap) {
    const pattern = new RegExp(`(^|[^a-zA-Z0-9])${escapeRegex(displayName)}([^a-zA-Z0-9]|$)`, 'i');
    if (pattern.test(text)) {
      extracted.push(displayName);
    }
  }

  return {
    pageCount: totalPages || 1,
    characterCount: text.length,
    extractedSkills: extracted
  };
};

const extractSkillsFromPdfFile = async (filePath, extraSkills = []) => {
  const buffer = await fs.readFile(filePath);
  return extractSkillsFromPdfBuffer(buffer, extraSkills);
};

/**
 * Compares student's combined skills against a list of active jobs.
 */
const compareStudentSkillsWithJobs = (student, jobs = []) => {
  const studentSkillSet = new Set(
    [
      ...(student.professionalDetails?.technicalSkills || []),
      ...(student.professionalDetails?.programmingLanguages || []),
      ...(student.resume?.extractedSkills || [])
    ]
      .map((s) => String(s || '').trim().toLowerCase())
      .filter(Boolean)
  );

  return jobs.map((job) => {
    const reqSkills = (job.requiredSkills || []).map((s) => String(s || '').trim()).filter(Boolean);
    const matchedSkills = reqSkills.filter((s) => studentSkillSet.has(s.toLowerCase()));
    const missingSkills = reqSkills.filter((s) => !studentSkillSet.has(s.toLowerCase()));
    const matchPercentage =
      reqSkills.length > 0 ? Math.round((matchedSkills.length / reqSkills.length) * 100) : 100;

    return {
      jobId: job._id,
      title: job.title,
      companyName: job.companyId?.companyName || 'Company',
      matchedSkills,
      missingSkills,
      matchPercentage
    };
  });
};

export { extractSkillsFromPdfBuffer, extractSkillsFromPdfFile, compareStudentSkillsWithJobs };

