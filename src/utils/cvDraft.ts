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

export const emptyJob = (): JobDraft => ({
  role: '',
  company: '',
  start: '',
  end: '',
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

// true if the user typed anything in this item
const hasText = (item: object) =>
  Object.values(item).some(value => String(value).trim() !== '');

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
      end: job.end.trim(),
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