/**
 * Evaluates a Student's eligibility against a Job's criteria and Institution placement policy.
 * Returns { isEligible, reasons, skillMatchScore }.
 */
const normalizeSkill = (s) => String(s || '').trim().toLowerCase();

const computeSkillMatch = (student, job) => {
  const required = (job.requiredSkills || []).map(normalizeSkill).filter(Boolean);
  if (required.length === 0) return 100;

  const studentSkills = new Set(
    [
      ...(student.professionalDetails?.technicalSkills || []),
      ...(student.professionalDetails?.programmingLanguages || []),
      ...(student.resume?.extractedSkills || [])
    ]
      .map(normalizeSkill)
      .filter(Boolean)
  );

  let matched = 0;
  required.forEach((reqSkill) => {
    if (studentSkills.has(reqSkill)) {
      matched += 1;
    }
  });

  return Math.round((matched / required.length) * 100);
};

const evaluateStudentEligibility = (student, job, institutionSettings = null) => {
  const reasons = [];

  if (!student) {
    return { isEligible: false, reasons: ['Student profile not found.'], skillMatchScore: 0 };
  }
  if (!job) {
    return { isEligible: false, reasons: ['Job posting not found.'], skillMatchScore: 0 };
  }

  if (job.approvalStatus !== 'approved') {
    reasons.push('Job posting is not yet approved by the TPO.');
  }
  if (job.status !== 'active') {
    reasons.push('Job posting is currently closed.');
  }
  if (job.applicationDeadline && new Date(job.applicationDeadline) < new Date()) {
    reasons.push('Application deadline has passed.');
  }

  if (!student.isVerifiedByAdmin) {
    reasons.push('Your academic profile must be verified by the Admin/TPO before applying.');
  }
  if (student.placementStatus === 'opted_out') {
    reasons.push('Your placement status is set to Opted Out.');
  }

  // Institutional multiple-offer placement policy check
  const policy = institutionSettings?.placementPolicy;
  if (policy) {
    const offersCount = student.offersCount || 0;
    if (!policy.allowMultipleOffers && offersCount >= 1) {
      reasons.push('Institution policy allows only 1 placement offer per student.');
    } else if (policy.allowMultipleOffers && offersCount >= (policy.maxOffersPerStudent || 2)) {
      reasons.push(
        `You have reached the maximum allowed offers (${policy.maxOffersPerStudent || 2}).`
      );
    }
  }

  const acad = student.academicDetails || {};
  const elig = job.eligibility || {};

  if ((acad.cgpa ?? 0) < (elig.minCgpa ?? 0)) {
    reasons.push(`Minimum CGPA required is ${elig.minCgpa} (yours: ${acad.cgpa ?? 0}).`);
  }
  if ((acad.activeBacklogs ?? 0) > (elig.maxActiveBacklogs ?? 0)) {
    reasons.push(
      `Maximum active backlogs allowed is ${elig.maxActiveBacklogs} (yours: ${acad.activeBacklogs ?? 0}).`
    );
  }
  if (elig.allowHistoryBacklogs === false && (acad.historyOfBacklogs ?? 0) > 0) {
    reasons.push('Candidates with history of backlogs are not eligible for this role.');
  }
  if (
    Array.isArray(elig.eligibleDepartments) &&
    elig.eligibleDepartments.length > 0 &&
    !elig.eligibleDepartments.includes(acad.department)
  ) {
    reasons.push(`Eligible departments: ${elig.eligibleDepartments.join(', ')}.`);
  }
  if (
    Array.isArray(elig.eligibleCourses) &&
    elig.eligibleCourses.length > 0 &&
    !elig.eligibleCourses.includes(acad.course)
  ) {
    reasons.push(`Eligible courses: ${elig.eligibleCourses.join(', ')}.`);
  }
  if (
    Array.isArray(elig.graduationYears) &&
    elig.graduationYears.length > 0 &&
    !elig.graduationYears.includes(acad.graduationYear)
  ) {
    reasons.push(`Eligible graduation years: ${elig.graduationYears.join(', ')}.`);
  }
  if ((acad.tenthPercentage ?? 0) < (elig.minTenthPercentage ?? 0)) {
    reasons.push(`Minimum 10th percentage required is ${elig.minTenthPercentage}%.`);
  }
  const bestTwelfthOrDiploma = Math.max(acad.twelvePercentage ?? 0, acad.diplomaPercentage ?? 0);
  if (bestTwelfthOrDiploma < (elig.minTwelvePercentage ?? 0)) {
    reasons.push(`Minimum 12th/Diploma percentage required is ${elig.minTwelvePercentage}%.`);
  }

  const skillMatchScore = computeSkillMatch(student, job);

  return {
    isEligible: reasons.length === 0,
    reasons,
    skillMatchScore
  };
};

export { computeSkillMatch, evaluateStudentEligibility };

