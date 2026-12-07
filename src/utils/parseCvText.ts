import type {CvData} from '../types/cv';

const MONTH =
  '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const DATE = `(?:${MONTH}\\s+)?\\d{4}`;
const RANGE = new RegExp(
  `(${DATE})\\s*[-–—]\\s*(present|current|now|${DATE})`,
  'i',
);

const EMAIL = /[\w.+-]+\s*@\s*[\w-]+(?:\.[\w-]+)+/;
const PHONE = /\+?\(?\d[\d\s().-]{7,}\d/;
const LOCATION = /^[A-Za-z .'-]+,\s*[A-Z]{2}$/;
const BULLET = /^\s*(?:[•·▪●○*–—-]\s*|\.\s+)/;

const HEADING =
  /^(summary|profile|objective|about me|experience|work experience|employment|education|academic background|qualifications?|skills|technical skills|projects|certifications?|languages|interests|references)$/i;
const EDU_HEADING = /^(education|academic background|qualifications?)$/i;
const SKILL_HEADING = /^(skills|technical skills)$/i;
const SCHOOL = /(university|college|institute|school|academy)/i;

function dateLine(line: string) {
  if (line.length > 45) {
    return null;
  }
  const m = line.match(RANGE);
  return m ? {start: m[1].trim(), end: m[2].trim()} : null;
}

function isSkillsLine(line: string) {
  const parts = line.split(',').map(p => p.trim());
  if (parts.length < 4 || line.endsWith('.')) {
    return false;
  }
  return parts.every(p => p.split(/\s+/).length <= 4);
}

// Bullet points: a line with a bullet starts a new point; a line that starts
// with a small letter continues the previous point; anything else is new.
function toPoints(lines: string[]) {
  const points: string[] = [];
  for (const line of lines) {
    const hasBullet = BULLET.test(line);
    const text = line.replace(BULLET, '').trim();
    if (!text) {
      continue;
    }
    if (!hasBullet && points.length && /^[a-z]/.test(text)) {
      points[points.length - 1] += ' ' + text;
    } else {
      points.push(text);
    }
  }
  return points;
}

export function parseCvText(raw: string): CvData {
  const lines = raw
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  const used = new Array(lines.length).fill(false);

  // 1. Section headings (only if the CV has them)
  const sections: {kind: string; from: number; to: number}[] = [];
  lines.forEach((line, i) => {
    if (HEADING.test(line)) {
      used[i] = true;
      sections.push({kind: line.toLowerCase(), from: i + 1, to: lines.length});
    }
  });
  sections.forEach((s, k) => {
    if (sections[k + 1]) {
      s.to = sections[k + 1].from - 1;
    }
  });

  // 2. Education (needs a heading)
  const education: CvData['education'] = [];
  const edu = sections.find(s => EDU_HEADING.test(s.kind));
  if (edu) {
    const block = lines.slice(edu.from, edu.to);
    for (let i = edu.from; i < edu.to; i++) {
      used[i] = true;
    }
    block.forEach((line, i) => {
      if (SCHOOL.test(line)) {
        const years = block.slice(Math.max(0, i - 2), i + 3).map(dateLine);
        const range = years.find(Boolean);
        const degree = [block[i - 1], block[i + 1]].find(
          l => l && !SCHOOL.test(l) && !dateLine(l),
        );
        education.push({
          school: line,
          degree: degree ?? '',
          start: range?.start ?? '',
          end: range?.end ?? '',
        });
      }
    });
  }

  // 3. Skills under a heading
  let skills: string[] = [];
  const skillSection = sections.find(s => SKILL_HEADING.test(s.kind));
  if (skillSection) {
    const block = lines.slice(skillSection.from, skillSection.to);
    for (let i = skillSection.from; i < skillSection.to; i++) {
      used[i] = true;
    }
    skills = block
      .join(',')
      .split(/[,•·|]/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  // 4. Jobs: a line with a date range, the company is the line above it
  //    and the job title is the line above the company.
  const anchors: number[] = [];
  lines.forEach((line, i) => {
    if (!used[i] && dateLine(line) && i >= 2) {
      anchors.push(i);
    }
  });

  const experience: CvData['experience'] = anchors.map((d, k) => {
    const range = dateLine(lines[d])!;
    const end = anchors[k + 1] ? anchors[k + 1] - 2 : lines.length;
    const body: string[] = [];
    for (let i = d + 1; i < end; i++) {
      if (!used[i]) {
        body.push(lines[i]);
        used[i] = true;
      }
    }
    used[d] = used[d - 1] = used[d - 2] = true;
    return {
      role: lines[d - 2],
      company: lines[d - 1].split(/\s[·•|]\s/)[0].trim(),
      start: range.start,
      end: range.end,
      points: toPoints(body),
    };
  });

  // 5. Header: name, email, phone, location, summary, skills
  const firstJob = anchors.length ? anchors[0] - 2 : lines.length;
  let email = '';
  let phone = '';
  let location = '';
  let name = '';
  const summaryLines: string[] = [];
  for (let i = 0; i < firstJob; i++) {
    if (used[i]) {
      continue;
    }
    const line = lines[i];
    const mail = line.match(EMAIL);
    if (mail && !email) {
      email = mail[0].replace(/\s+/g, '');
    } else if (PHONE.test(line) && !phone && !dateLine(line)) {
      phone = line.match(PHONE)![0].trim();
    } else if (LOCATION.test(line) && !location) {
      location = line;
    } else if (!name) {
      name = line;
    } else if (!skills.length && isSkillsLine(line)) {
      skills = line.split(',').map(s => s.trim());
    } else {
      summaryLines.push(line);
    }
  }

  return {
    basics: {name, title: '', email, phone, location},
    summary: summaryLines.join(' '),
    experience,
    education,
    skills,
  };
}