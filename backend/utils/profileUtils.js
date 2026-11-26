/**
 * Computes a deterministic 0-100% profile completion score from a Student document.
 */
const calculateStudentProfileCompletion = (student) => {
  if (!student) return 0;

  const p = student.personalDetails || {};
  const a = student.academicDetails || {};
  const prof = student.professionalDetails || {};
  const r = student.resume || {};

  const checks = [
    Boolean(p.fullName?.trim()),
    Boolean(p.phone?.trim()),
    Boolean(p.dob),
    Boolean(p.address?.trim()),
    Boolean(a.institutionName?.trim()),
    Boolean(a.enrollmentNumber?.trim()),
    Boolean(a.rollNumber?.trim()),
    Boolean(a.course?.trim()),
    Boolean(a.department?.trim()),
    Boolean(a.graduationYear),
    a.tenthPercentage > 0,
    a.twelvePercentage > 0 || (a.diplomaPercentage ?? 0) > 0,
    a.cgpa > 0,
    Array.isArray(prof.technicalSkills) && prof.technicalSkills.length > 0,
    Array.isArray(prof.programmingLanguages) && prof.programmingLanguages.length > 0,
    Array.isArray(prof.projects) && prof.projects.length > 0,
    Boolean(prof.linkedin?.trim() || prof.github?.trim() || prof.portfolio?.trim()),
    Boolean(r.fileUrl?.trim())
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

export { calculateStudentProfileCompletion };

