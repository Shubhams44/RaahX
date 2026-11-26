/**
 * Computes a weighted 0-100 Placement Readiness Score from real student metrics.
 * Explicitly framed as a preparation indicator, not a placement guarantee.
 */
const calculateReadinessScore = (student) => {
  if (!student) {
    return {
      totalScore: 0,
      band: 'Needs Foundation',
      disclaimer: 'Readiness score reflects current academic, profile, and assessment metrics — not a placement guarantee.',
      breakdown: { academics: 0, profile: 0, aptitude: 0, mockInterview: 0, skills: 0 },
      recommendations: []
    };
  }

  const cgpa = student.academicDetails?.cgpa ?? 0;
  const backlogs = student.academicDetails?.activeBacklogs ?? 0;
  const profileCompletion = student.profileCompletion ?? 0;
  const aptitudeAvg = student.aptitudeAverageScore ?? 0;
  const mockScore = student.mockInterviewScore ?? 0;
  const skillsCount = new Set([
    ...(student.professionalDetails?.technicalSkills || []),
    ...(student.professionalDetails?.programmingLanguages || []),
    ...(student.resume?.extractedSkills || [])
  ]).size;
  const projectsCount = student.professionalDetails?.projects?.length || 0;

  const academics = Math.max(0, Math.min(30, Number(((cgpa / 10) * 30 - backlogs * 4).toFixed(1))));
  const profile = Number(((profileCompletion / 100) * 20).toFixed(1));
  const aptitude = Number(((aptitudeAvg / 100) * 25).toFixed(1));
  const mockInterview = Number(((mockScore / 100) * 15).toFixed(1));
  const skills = Math.min(10, Math.round(Math.min(skillsCount, 6) + Math.min(projectsCount * 2, 4)));

  const totalScore = Math.min(100, Math.round(academics + profile + aptitude + mockInterview + skills));

  const band =
    totalScore >= 80
      ? 'Strong Readiness'
      : totalScore >= 60
      ? 'Moderate Readiness'
      : 'Developing Readiness';

  const recommendations = [];
  if (profileCompletion < 85) recommendations.push('Complete remaining profile sections and upload an updated PDF resume.');
  if (aptitudeAvg < 70) recommendations.push('Practice timed Quantitative and Logical MCQ assessments to lift aptitude score.');
  if (mockScore < 70) recommendations.push('Schedule a mock interview review with your assigned faculty mentor.');
  if (skillsCount < 5 || projectsCount < 2) recommendations.push('Add verified technical skills and at least 2 detailed projects.');
  if (backlogs > 0) recommendations.push('Prioritize clearing active backlogs to unlock full drive eligibility.');

  return {
    totalScore,
    band,
    disclaimer:
      'Readiness score reflects current academic, profile, aptitude, and mock interview metrics — not a placement guarantee.',
    breakdown: {
      academics,
      profile,
      aptitude,
      mockInterview,
      skills
    },
    recommendations
  };
};

export { calculateReadinessScore };

