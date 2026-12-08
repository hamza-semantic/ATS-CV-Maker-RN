import type {CvData} from '../types/cv';

// The "Create new CV" form keeps everything as plain text while the user
// types. When the user finishes, the text is turned into CvData.
//   - points, certifications, awards: one item per line
//   - skills, languages: separated by commas

export type JobDraft = {
  role: string;
  company: string;
  start: string;
  end: string;
  current: boolean; // "I currently work here" -> end = "Present"
  points: string;
};

export type EduDraft = {
  school: string;
  degree: string;
  start: string;
  end: string;
};

export type ProjectDraft = {
  name: string;
  points: string;
};

export type CvDraft = {
  basics: CvData['basics'];
  summary: string;
  experience: JobDraft[];
  education: EduDraft[];
  projects: ProjectDraft[];
  skills: string;
  languages: string;
  certifications: string;
  awards: string;
};

// Error messages, by field key. Example keys:
//   "name", "email", "job.0.role", "edu.1.end", "skills"
export type Errors = Record<string, string>;

export const emptyJob = (): JobDraft => ({
  role: '',
  company: '',
  start: '',
  end: '',
  current: false,
  points: '',
});

export const emptyEdu = (): EduDraft => ({
  school: '',
  degree: '',
  start: '',
  end: '',
});

export const emptyProject = (): ProjectDraft => ({name: '', points: ''});

export function emptyDraft(): CvDraft {
  return {
    basics: {name: '', title: '', email: '', phone: '', location: ''},
    summary: '',
    experience: [emptyJob()],
    education: [emptyEdu()],
    projects: [],
    skills: '',
    languages: '',
    certifications: '',
    awards: '',
  };
}

// ---------------- Helpers ----------------

// One item per line. A "•" or "-" typed by the user at the start is removed.
const byLine = (text: string) =>
  text
    .split('\n')
    .map(line => line.replace(/^\s*[•*-]\s*/, '').trim())
    .filter(Boolean);

const byComma = (text: string) =>
  text
    .split(/[,\n]/)
    .map(item => item.trim())
    .filter(Boolean);

// true if the user typed anything in this item (true/false fields are ignored)
export const hasText = (item: object) =>
  Object.values(item).some(
    value => typeof value === 'string' && value.trim() !== '',
  );

// ---------------- Dates ----------------

const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];
const PRESENT = /^(present|current|now)$/i;
const THIS_YEAR = new Date().getFullYear();

// "2025", "03/2025", "Mar 2025", "March 2025" -> {year, month}
// month is 0 when only the year is given
export function parseDate(text: string): {year: number; month: number} | null {
  const t = text.trim().toLowerCase();
  let m = t.match(/^(\d{4})$/);
  let year = 0;
  let month = 0;
  if (m) {
    year = Number(m[1]);
  } else if ((m = t.match(/^(\d{1,2})\s*[/.-]\s*(\d{4})$/))) {
    month = Number(m[1]);
    year = Number(m[2]);
    if (month < 1 || month > 12) {
      return null;
    }
  } else if ((m = t.match(/^([a-z]{3,9})\.?,?\s*(\d{4})$/))) {
    const word = m[1];
    month = MONTHS.findIndex(name => word.startsWith(name)) + 1;
    year = Number(m[2]);
    if (month === 0) {
      return null;
    }
  } else {
    return null;
  }
  if (year < 1950 || year > THIS_YEAR + 10) {
    return null;
  }
  return {year, month};
}

const DATE_HELP = 'Use a date like "Jan 2025", "01/2025" or "2025"';

// Checks start/end of one job or degree and adds errors
function checkDates(
  errors: Errors,
  key: string,
  start: string,
  end: string,
  options: {
    startRequired: boolean;
    endMessage: string; // shown when the end date is empty
    current?: boolean;
  },
) {
  const s = start.trim();
  const e = end.trim();

  if (!s && options.startRequired) {
    errors[`${key}.start`] = 'Start date is required';
  } else if (s && !parseDate(s)) {
    errors[`${key}.start`] = DATE_HELP;
  }

  if (options.current) {
    return; // end = Present
  }
  if (!e) {
    errors[`${key}.end`] = options.endMessage;
  } else if (e && !PRESENT.test(e) && !parseDate(e)) {
    errors[`${key}.end`] = DATE_HELP;
  }

  // End must not be before start
  const a = parseDate(s);
  const b = parseDate(e);
  if (a && b && !errors[`${key}.end`]) {
    const sameYearNoMonth = a.year === b.year && (!a.month || !b.month);
    if (!sameYearNoMonth && b.year * 12 + b.month < a.year * 12 + a.month) {
      errors[`${key}.end`] = 'End date cannot be before the start date';
    }
  }
}

// ---------------- Validation, one step at a time ----------------

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateStep(step: number, d: CvDraft): Errors {
  const errors: Errors = {};

  if (step === 0) {
    const {name, title, email, phone} = d.basics;
    if (name.trim().length < 2) {
      errors.name = 'Please enter your full name';
    } else if (!/^[A-Za-z\u00C0-\u024F .'-]+$/.test(name.trim())) {
      errors.name = 'Name can only have letters, spaces, . \' and -';
    }
    if (!title.trim()) {
      errors.title = 'Please enter your job title';
    }
    if (!email.trim()) {
      errors.email = 'Email is required';
    } else if (!EMAIL.test(email.trim())) {
      errors.email = 'Please enter a valid email, like name@example.com';
    }
    const digits = phone.replace(/\D/g, '');
    if (!phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!/^[+\d\s()-]+$/.test(phone) || digits.length < 10 || digits.length > 15) {
      errors.phone = 'Please enter a valid phone number (10 to 15 digits)';
    }
  }

  if (step === 1) {
    // No job at all is fine (fresh graduates). A started job must be complete.
    d.experience.forEach((job, i) => {
      if (!hasText(job)) {
        return;
      }
      const key = `job.${i}`;
      if (!job.role.trim()) {
        errors[`${key}.role`] = 'Job title is required';
      }
      if (!job.company.trim()) {
        errors[`${key}.company`] = 'Company is required';
      }
      checkDates(errors, key, job.start, job.end, {
        startRequired: true,
        endMessage: 'End date is required (or tick "I currently work here")',
        current: job.current,
      });
    });
  }

  if (step === 2) {
    const filled = d.education.filter(hasText);
    if (!filled.length) {
      errors.education = 'Please add at least one education';
    }
    d.education.forEach((ed, i) => {
      if (!hasText(ed)) {
        return;
      }
      const key = `edu.${i}`;
      if (!ed.degree.trim()) {
        errors[`${key}.degree`] = 'Degree is required';
      }
      if (!ed.school.trim()) {
        errors[`${key}.school`] = 'School / university is required';
      }
      checkDates(errors, key, ed.start, ed.end, {
        startRequired: false,
        endMessage: 'End year is required (expected year is fine)',
      });
    });
  }

  if (step === 3) {
    d.projects.forEach((pr, i) => {
      if (hasText(pr) && !pr.name.trim()) {
        errors[`project.${i}.name`] = 'Project name is required';
      }
    });
  }

  if (step === 4) {
    if (!byComma(d.skills).length) {
      errors.skills = 'Please add at least one skill';
    }
  }

  return errors;
}

// ---------------- Draft -> CvData ----------------

export function draftToCv(d: CvDraft): CvData {
  return {
    basics: {
      name: d.basics.name.trim(),
      title: d.basics.title.trim(),
      email: d.basics.email.trim(),
      phone: d.basics.phone.trim(),
      location: d.basics.location.trim(),
    },
    summary: d.summary.trim(),
    experience: d.experience.filter(hasText).map(job => ({
      role: job.role.trim(),
      company: job.company.trim(),
      start: job.start.trim(),
      end: job.current ? 'Present' : job.end.trim(),
      points: byLine(job.points),
    })),
    education: d.education.filter(hasText).map(ed => ({
      school: ed.school.trim(),
      degree: ed.degree.trim(),
      start: ed.start.trim(),
      end: ed.end.trim(),
    })),
    projects: d.projects.filter(hasText).map(pr => ({
      name: pr.name.trim(),
      points: byLine(pr.points),
    })),
    skills: byComma(d.skills),
    languages: byComma(d.languages),
    certifications: byLine(d.certifications),
    awards: byLine(d.awards),
  };
}

// true if the user has typed anything at all (used before discarding)
export function draftHasText(d: CvDraft) {
  return (
    hasText(d.basics) ||
    [d.summary, d.skills, d.languages, d.certifications, d.awards].some(
      s => s.trim() !== '',
    ) ||
    d.experience.some(hasText) ||
    d.education.some(hasText) ||
    d.projects.some(hasText)
  );
}