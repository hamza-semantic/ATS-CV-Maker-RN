import type {CvData} from '../types/cv';

// ---------------- Patterns ----------------

const MONTH =
  '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
// Only 19xx / 20xx count as years, so phone numbers are not read as dates
const YEAR = '(?:19|20)\\d{2}(?!\\d)';
// "Oct 2019", "October, 2019", "10/2019", "10.2019", "2019"
const DATE = `(?:\\b${MONTH}\\s*,?\\s*${YEAR}|\\b\\d{1,2}\\s*[/.]\\s*${YEAR}|\\b${YEAR})`;
const END = `(?:present|current|now|till date|to date|${DATE})`;
const RANGE = new RegExp(
  `(${DATE})\\s*(?:-|–|—|to|till|until)\\s*(${END})`,
  'i',
);
const SINGLE_YEAR = new RegExp(`\\b(${YEAR})`);

const EMAIL = /[\w.+-]+\s*@\s*[\w-]+(?:\.[\w-]+)+/;
const PHONE = /\+?\(?\d[\d\s().-]{7,}\d/;
const URL = /(https?:\/\/|www\.|linkedin\.com|github\.com)/i;
const LABEL =
  /^(e-?mail|phone|mobile|cell|tel|contact|address|location)\s*[:.-]\s*/i;
const BULLET = /^\s*(?:[•·▪●○◦■►▸➢✓*–—-]\s*|\.\s+)/;

const SCHOOL = /(university|college|institute|school|academy)/i;
// Degree words. "Bachelorof" (OCR joined words) and "BSIT", "BSCS", "MSCS" also count.
const DEGREE =
  /\b(bachelor|master|doctorate|diploma|intermediate|matric|associate degree)|\b(b\.?s|bsc|b\.sc|ba|bba|bcs|m\.?s|msc|m\.sc|mba|mcs|phd|ph\.d|fsc|f\.sc|ics|o[- ]levels?|a[- ]levels?|hssc|ssc|degree)([a-z]{2,3})?\b/i;
// Grade lines are not a degree
const GRADE = /\b(c?gpa|percentage|marks|grade|division)\b/i;
const ROLE_WORDS =
  /\b(developer|engineer|manager|designer|analyst|consultant|consulting|intern|officer|assistant|executive|lead|specialist|director|architect|administrator|accountant|teacher|lecturer|programmer|coordinator|supervisor|associate|trainee|head|founder|technician|representative|writer|editor|scientist|researcher|freelancer?)\b/i;
const COMPANY_WORDS =
  /\b(ltd|limited|inc|llc|corp|corporation|company|pvt|private|plc|agency|solutions|technologies|technology|tech|systems|software|labs?|studios?|group|bank|services|digital|media|international|enterprises|industries|partners|foundation|hospital)\b/i;

// Section headings. Matching is done on a cleaned, lower-case line.
const HEADINGS: Record<string, string[]> = {
  summary: [
    'summary',
    'professional summary',
    'profile',
    'professional profile',
    'objective',
    'career objective',
    'about me',
  ],
  experience: [
    'experience',
    'work experience',
    'professional experience',
    'relevant experience',
    'employment',
    'employment history',
    'work history',
    'career history',
  ],
  education: [
    'education',
    'academic background',
    'academic qualifications',
    'qualifications',
    'qualification',
    'education and training',
  ],
  skills: [
    'skills',
    'technical skills',
    'key skills',
    'core skills',
    'skills and tools',
    'tools and skills',
    'core competencies',
    'competencies',
  ],
  projects: ['projects', 'personal projects', 'academic projects', 'key projects'],
  certifications: [
    'certifications',
    'certification',
    'certificates',
    'licenses and certifications',
    'courses',
    'training',
  ],
  awards: [
    'awards',
    'achievements',
    'awards and achievements',
    'honors',
    'honors and awards',
  ],
  languages: ['languages', 'language'],
  // Known sections that are not in CvData. Their lines are ignored,
  // so they do not end up inside a job or the summary.
  other: [
    'interests',
    'hobbies',
    'references',
    'publications',
    'volunteer',
    'volunteering',
    'activities',
    'extracurricular activities',
  ],
};

// ---------------- Small helpers ----------------

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Removes separators like | • , - from the start and end
const trimSeparators = (s: string) =>
  s.replace(/^[\s|,·•:–—-]+|[\s|,·•:–—-]+$/g, '').trim();

function headingKind(line: string): string | null {
  const key = line
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[:.]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  for (const kind of Object.keys(HEADINGS)) {
    if (HEADINGS[kind].includes(key)) {
      return kind;
    }
  }
  return null;
}

// A line with a date range. `rest` is any other text on the same line.
function dateLine(line: string) {
  if (BULLET.test(line)) {
    return null;
  }
  const m = line.match(RANGE);
  if (!m) {
    return null;
  }
  const rest = trimSeparators(line.replace(m[0], ''));
  if (rest.length > 50) {
    return null; // a sentence that only mentions years
  }
  return {start: m[1].trim(), end: m[2].trim(), rest};
}

function findPhone(text: string) {
  if (dateLine(text)) {
    return '';
  }
  const m = text.match(PHONE);
  if (!m) {
    return '';
  }
  const digits = m[0].replace(/\D/g, '').length;
  return digits >= 9 ? m[0].trim() : '';
}

function isLocation(text: string) {
  if (text.endsWith('.') || /[@:]/.test(text) || text.length > 60) {
    return false;
  }
  if (!/^[\w\s.,'#/-]+$/.test(text)) {
    return false;
  }
  const parts = text
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);
  return parts.length >= 2 && parts.length <= 4 && parts.every(p => words(p) <= 4);
}

function isSkillsLine(line: string) {
  const parts = line.split(',').map(p => p.trim());
  if (parts.length < 4 || line.endsWith('.')) {
    return false;
  }
  return parts.every(p => words(p) <= 4);
}

function isNameLike(text: string) {
  return (
    /^[A-Za-z][A-Za-z .'-]{1,40}$/.test(text) &&
    words(text) <= 5 &&
    !text.endsWith('.') &&
    !ROLE_WORDS.test(text) &&
    !headingKind(text)
  );
}

function isTitleLike(text: string) {
  return (
    words(text) <= 6 &&
    !/\d/.test(text) &&
    !/[.,]$/.test(text) &&
    !text.includes(',')
  );
}

// A short line that can be a job title or company name
function isHeadLike(text: string) {
  return (
    text.length <= 70 &&
    words(text) <= 10 &&
    !text.endsWith('.') &&
    !/^[a-z]/.test(text)
  );
}

// "Cloud Code • Chicago, Illinois" -> {name: "Cloud Code", place: "Chicago, Illinois"}
function splitCompany(s: string) {
  const [name, ...rest] = s.split(/\s+[·•|.]\s+|\s+[–—-]\s+/);
  return {name: name.trim(), place: rest.join(' ').trim()};
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// If OCR missed the "•", the city stays in the company name:
// "Wiredwaves Chicago, Illinois". If the same city was found in another
// job of this CV, remove it from the end of the company name.
function removeKnownPlace(company: string, places: string[]) {
  for (const place of places) {
    const p = squash(place);
    if (!p || !squash(company).endsWith(p)) {
      continue;
    }
    // Cut words from the end until the removed part matches the place
    const parts = company.split(/\s+/);
    for (let n = 1; n < parts.length; n++) {
      const tail = parts.slice(parts.length - n).join(' ');
      if (squash(tail) === p) {
        return trimSeparators(parts.slice(0, parts.length - n).join(' '));
      }
    }
  }
  return company;
}

// Bullet points: a line with a bullet starts a new point. A line without a
// bullet continues the previous point if:
// - it starts with a small letter, or
// - the previous point ends with a comma, or
// - the CV ends its points with "." and the previous point has no "." yet.
// Anything else is a new point.
const endsSentence = (s: string) => /[.!?]$/.test(s);

function toPoints(lines: string[]) {
  const usesPeriods = lines.filter(endsSentence).length >= 2;
  const points: string[] = [];
  for (const line of lines) {
    const hasBullet = BULLET.test(line);
    const text = line.replace(BULLET, '').trim();
    // Skip OCR junk like "Cyo-" (one short word, not a wrapped word like "site")
    if (!text || (!text.includes(' ') && text.length < 5 && !/^[a-z]/.test(text))) {
      continue;
    }
    const prev = points[points.length - 1];
    const continues =
      prev !== undefined &&
      (/^[a-z]/.test(text) ||
        /,$/.test(prev) ||
        (usesPeriods && !endsSentence(prev)));
    if (!hasBullet && continues) {
      points[points.length - 1] += ' ' + text;
    } else {
      points.push(text);
    }
  }
  return points;
}

function uniq(list: string[]) {
  const seen = new Set<string>();
  return list.filter(item => {
    const key = item.toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

// ---------------- Jobs ----------------

type Job = CvData['experience'][number];
type Edu = CvData['education'][number];

// Finds jobs in a list of lines. Every job has a date-range line.
// Layouts handled:
//   A: Role / Company / Date
//   B: Company / Date / Role
//   C: "Role   Date" on one line, Company above or below
// If a "job" is really a school, it goes to education instead.
function parseJobs(seg: string[]) {
  const used = new Array(seg.length).fill(false);
  const anchors: number[] = [];
  seg.forEach((line, i) => {
    if (dateLine(line)) {
      anchors.push(i);
    }
  });

  const ok = (i: number) =>
    i >= 0 &&
    i < seg.length &&
    !used[i] &&
    !BULLET.test(seg[i]) &&
    !dateLine(seg[i]) &&
    isHeadLike(seg[i]);

  // Pass 1: title and company of every job
  const heads = anchors.map(d => {
    const info = dateLine(seg[d])!;
    used[d] = true;
    const b1 = ok(d - 1) ? d - 1 : -1;
    const b2 = b1 >= 0 && ok(d - 2) ? d - 2 : -1;
    const a1 = ok(d + 1) && words(seg[d + 1]) <= 6 ? d + 1 : -1;

    let role = '';
    let company = '';
    let picked: number[] = [];

    if (info.rest) {
      const other = a1 >= 0 ? a1 : b1;
      role = info.rest;
      company = other >= 0 ? seg[other] : '';
      picked = other >= 0 ? [other] : [];
    } else if (
      b2 >= 0 &&
      !(a1 >= 0 && ROLE_WORDS.test(seg[a1]) && !ROLE_WORDS.test(seg[b2]))
    ) {
      role = seg[b2];
      company = seg[b1];
      picked = [b2, b1];
    } else if (b1 >= 0 && a1 >= 0) {
      company = seg[b1];
      role = seg[a1];
      picked = [b1, a1];
    } else if (b1 >= 0 || a1 >= 0) {
      const only = b1 >= 0 ? b1 : a1;
      role = seg[only];
      picked = [only];
    }

    // Swap if the words say the guess was the wrong way round
    const swap = company
      ? (ROLE_WORDS.test(company) && !ROLE_WORDS.test(role)) ||
        (COMPANY_WORDS.test(role) && !COMPANY_WORDS.test(company))
      : COMPANY_WORDS.test(role) && !ROLE_WORDS.test(role);
    if (swap) {
      [role, company] = [company, role];
    }

    picked.forEach(i => (used[i] = true));
    return {
      date: d,
      start: Math.min(d, ...picked),
      info,
      role,
      company,
    };
  });

  // Pass 2: bullet points, until the next job starts
  const experience: Job[] = [];
  const education: Edu[] = [];
  const places: string[] = [];
  heads.forEach((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].start : seg.length;
    const body: string[] = [];
    for (let i = h.date + 1; i < end; i++) {
      if (!used[i]) {
        body.push(seg[i]);
        used[i] = true;
      }
    }

    if (SCHOOL.test(h.role) || SCHOOL.test(h.company)) {
      const schoolFirst = SCHOOL.test(h.role);
      education.push({
        school: schoolFirst ? h.role : h.company,
        degree: schoolFirst ? h.company : h.role,
        start: h.info.start,
        end: h.info.end,
      });
      return;
    }

    const {name, place} = splitCompany(h.company);
    if (place) {
      places.push(place);
    }
    experience.push({
      company: name,
      role: h.role,
      start: h.info.start,
      end: h.info.end,
      points: toPoints(body),
    });
  });

  experience.forEach(job => {
    job.company = removeKnownPlace(job.company, places);
  });

  const firstHead = heads.length ? heads[0].start : -1;
  return {experience, education, used, firstHead};
}

// ---------------- Education ----------------

function parseEducation(seg: string[]): Edu[] {
  const out: Edu[] = [];
  const used = new Array(seg.length).fill(false);

  const notBullet = (i: number) => !BULLET.test(seg[i]);
  let anchors = seg
    .map((l, i) => (SCHOOL.test(l) && notBullet(i) ? i : -1))
    .filter(i => i >= 0);
  const bySchool = anchors.length > 0;
  if (!bySchool) {
    anchors = seg
      .map((l, i) => (DEGREE.test(l) && notBullet(i) ? i : -1))
      .filter(i => i >= 0);
  }

  for (const a of anchors) {
    used[a] = true;
    let main = seg[a];
    let start = '';
    let end = '';
    const extra: string[] = [];

    // Date on the same line
    const own = dateLine(main);
    if (own) {
      start = own.start;
      end = own.end;
      main = own.rest;
    }

    const near = [a + 1, a - 1, a + 2, a - 2].filter(
      i => i >= 0 && i < seg.length && !used[i] && !anchors.includes(i),
    );

    // Date in a nearby line
    if (!end) {
      for (const i of near) {
        const r = dateLine(seg[i]);
        const y = seg[i].length <= 25 ? seg[i].match(SINGLE_YEAR) : null;
        if (r) {
          start = r.start;
          end = r.end;
          if (r.rest) {
            extra.push(r.rest);
          }
          used[i] = true;
          break;
        }
        if (y) {
          end = y[1];
          used[i] = true;
          break;
        }
      }
    }

    // The other half: degree (if we found a school) or school
    const candidates = [
      ...extra,
      ...near
        .filter(
          i =>
            !used[i] && notBullet(i) && isHeadLike(seg[i]) && !GRADE.test(seg[i]),
        )
        .map(i => seg[i]),
    ];
    const want = bySchool ? DEGREE : SCHOOL;
    const other = candidates.find(c => want.test(c)) ?? candidates[0] ?? '';
    near.forEach(i => {
      if (seg[i] === other) {
        used[i] = true;
      }
    });

    out.push({
      school: bySchool ? main : other,
      degree: bySchool ? other : main,
      start,
      end,
    });
  }
  return out;
}

// ---------------- Projects ----------------

// A project starts with a short title line without a bullet.
// The lines under it are its points.
function parseProjects(seg: string[]): CvData['projects'] {
  const projects: CvData['projects'] = [];
  let body: string[] = [];

  const finish = () => {
    if (projects.length) {
      projects[projects.length - 1].points = toPoints(body);
    }
    body = [];
  };

  seg.forEach((line, i) => {
    const prev = seg[i - 1];
    const next = seg[i + 1];
    const isTitle =
      !BULLET.test(line) &&
      isHeadLike(line) &&
      (i === 0 ||
        (next !== undefined && BULLET.test(next)) ||
        (prev !== undefined && endsSentence(prev)));

    if (isTitle) {
      finish();
      projects.push({name: line, points: []});
    } else if (projects.length) {
      body.push(line);
    } else {
      // Points before any title: a project without a name
      projects.push({name: '', points: []});
      body.push(line);
    }
  });
  finish();
  return projects.filter(p => p.name || p.points.length);
}

// ---------------- Simple lists ----------------

// Certifications, awards: one item per bullet / line
const parseList = (seg: string[]) => uniq(toPoints(seg));

// Languages: "English, Urdu" or one per line
const parseLanguages = (seg: string[]) =>
  uniq(
    seg
      .map(l => l.replace(BULLET, ''))
      .join(',')
      .split(/[,•·|;]/)
      .map(s => s.trim())
      .filter(Boolean),
  );

// ---------------- Skills ----------------

function parseSkills(seg: string[]) {
  return uniq(
    seg
      .map(l => l.replace(BULLET, ''))
      .join(',')
      .split(/[,•·|;]/)
      .map(s => s.replace(/^[^:]{1,30}:\s*/, '').trim()) // "Frontend: React" -> "React"
      .filter(s => s && s.length <= 40),
  );
}

// ---------------- Main ----------------

export function parseCvText(raw: string): CvData {
  const lines = raw
    .split(/\r?\n/)
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  // 1. Sections
  const kindOf: (string | null)[] = new Array(lines.length).fill(null);
  let current: string | null = null;
  let firstHeading = lines.length;
  lines.forEach((line, i) => {
    const kind = headingKind(line);
    if (kind) {
      current = kind;
      kindOf[i] = 'heading';
      firstHeading = Math.min(firstHeading, i);
    } else {
      kindOf[i] = current;
    }
  });
  const indicesOf = (kind: string | null) =>
    lines.map((_, i) => i).filter(i => kindOf[i] === kind);
  const textOf = (idx: number[]) => idx.map(i => lines[i]);

  const headerIdx = indicesOf(null); // lines before the first heading

  // 2. Jobs: in the Experience section, or in the top part if there is none
  const expIdx = indicesOf('experience');
  const jobIdx = expIdx.length ? expIdx : headerIdx;
  const jobs = parseJobs(textOf(jobIdx));
  const takenByJobs = new Set(
    jobIdx.filter((_, k) => jobs.used[k]),
  );
  const firstJobLine =
    jobs.firstHead >= 0 ? jobIdx[jobs.firstHead] : lines.length;

  // 3. Education
  const education = [
    ...parseEducation(textOf(indicesOf('education'))),
    ...jobs.education,
  ];

  // 4. Skills
  let skills = parseSkills(textOf(indicesOf('skills')));

  // 5. Header: name, title, email, phone, location, summary
  let name = '';
  let title = '';
  let email = '';
  let phone = '';
  let location = '';
  let nameIdx = -1;
  const summaryLines: string[] = [];

  for (const i of headerIdx) {
    if (takenByJobs.has(i) || i >= firstJobLine) {
      continue;
    }
    const line = lines[i];
    if (URL.test(line) && !EMAIL.test(line)) {
      continue; // LinkedIn / website
    }

    // One line can hold several things: "email | phone | city"
    const parts = line
      .split(/\s*\|\s*|\s+[•·]\s+/)
      .map(trimSeparators)
      .filter(Boolean);
    const left: string[] = [];
    for (const part0 of parts) {
      // One part can still hold two things: "Karachi, Pakistan 03001234567"
      let rest = part0.replace(LABEL, '').trim();
      const mail = rest.match(EMAIL);
      if (mail) {
        email = email || mail[0].replace(/\s+/g, '');
        rest = rest.replace(mail[0], ' ');
      }
      const tel = findPhone(rest);
      if (tel) {
        phone = phone || tel;
        rest = rest.replace(tel, ' ');
      }
      rest = trimSeparators(rest.replace(/\s+/g, ' '));

      if (!rest) {
        continue;
      }
      if (isLocation(rest)) {
        location = location || rest;
      } else if (!mail && !tel) {
        left.push(rest);
      }
    }
    // Other bits of a contact line (DoB, LinkedIn...) are skipped
    if (parts.length > 1 || !left.length) {
      continue;
    }

    const text = line; // keep the line as it is (commas, full stops)
    if (!name && isNameLike(text)) {
      name = text;
      nameIdx = i;
    } else if (
      name &&
      !title &&
      !summaryLines.length &&
      isTitleLike(text) &&
      (ROLE_WORDS.test(text) || i === nameIdx + 1)
    ) {
      title = text;
    } else if (!skills.length && isSkillsLine(text)) {
      skills = parseSkills([text]);
    } else {
      summaryLines.push(text);
    }
  }

  const summarySection = textOf(indicesOf('summary'));
  const summary = (summarySection.length ? summarySection : summaryLines).join(
    ' ',
  );

  return {
    basics: {name, title, email, phone, location},
    summary,
    experience: jobs.experience,
    education,
    skills,
    projects: parseProjects(textOf(indicesOf('projects'))),
    certifications: parseList(textOf(indicesOf('certifications'))),
    awards: parseList(textOf(indicesOf('awards'))),
    languages: parseLanguages(textOf(indicesOf('languages'))),
  };
}