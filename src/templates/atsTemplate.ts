import type {CvData} from '../types/cv';

// CV ka text user ka hota hai, isliye HTML ke special characters escape karte hain
const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// "2019 - 2021", or only the date that exists, or nothing
const dates = (start: string, end: string) =>
  esc([start, end].filter(Boolean).join(' - '));

export function renderAtsTemplate(cv: CvData): string {
  const {basics} = cv;

  const title = basics.title
    ? `<div class="title">${esc(basics.title)}</div>`
    : '';

  const contact = [basics.email, basics.phone, basics.location]
    .filter(Boolean)
    .map(esc)
    .join(' | ');

  const summary = cv.summary
    ? `<h2>Summary</h2><p>${esc(cv.summary)}</p>`
    : '';

  const experience = cv.experience.length
    ? `<h2>Experience</h2>` +
      cv.experience
        .map(
          job => `
        <div class="item">
          <div class="row"><b>${esc(job.role)}</b><span>${dates(job.start, job.end)}</span></div>
          ${job.company ? `<div>${esc(job.company)}</div>` : ''}
          ${job.points.length ? `<ul>${job.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        </div>`,
        )
        .join('')
    : '';

  const education = cv.education.length
    ? `<h2>Education</h2>` +
      cv.education
        .map(
          ed => `
        <div class="item">
          <div class="row"><b>${esc(ed.degree)}</b><span>${dates(ed.start, ed.end)}</span></div>
          ${ed.school ? `<div>${esc(ed.school)}</div>` : ''}
        </div>`,
        )
        .join('')
    : '';

  const skills = cv.skills.length
    ? `<h2>Skills</h2><p>${cv.skills.map(esc).join(', ')}</p>`
    : '';

  const projects = cv.projects.length
    ? `<h2>Projects</h2>` +
      cv.projects
        .map(
          pr => `
        <div class="item">
          ${pr.name ? `<b>${esc(pr.name)}</b>` : ''}
          ${pr.points.length ? `<ul>${pr.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        </div>`,
        )
        .join('')
    : '';

  // A simple bullet list section (certifications, awards)
  const list = (heading: string, items: string[]) =>
    items.length
      ? `<h2>${heading}</h2><ul class="list">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`
      : '';

  const certifications = list('Certifications', cv.certifications);
  const awards = list('Awards', cv.awards);

  const languages = cv.languages.length
    ? `<h2>Languages</h2><p>${cv.languages.map(esc).join(', ')}</p>`
    : '';

  return `
    <html>
      <head>
        <style>
          body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt;
                 color: #000; line-height: 1.4; margin: 0; }
          @page { margin: 32px; }
          h1 { font-size: 20pt; margin: 0; }
          .title { font-size: 12pt; margin: 2px 0; }
          .contact { font-size: 10pt; margin-bottom: 4px; }
          h2 { font-size: 12pt; text-transform: uppercase;
               border-bottom: 1px solid #000; padding-bottom: 2px;
               margin: 18px 0 8px; }
          .item { margin-bottom: 10px; break-inside: avoid; }
          .row { display: flex; justify-content: space-between; }
          ul { margin: 4px 0 0 18px; padding: 0; }
          ul.list { margin-top: 0; }
          ul.list li { break-inside: avoid; }
          p { margin: 0; }
        </style>
      </head>
      <body>
        <h1>${esc(basics.name)}</h1>
        ${title}
        <div class="contact">${contact}</div>
        ${summary}
        ${experience}
        ${projects}
        ${education}
        ${skills}
        ${certifications}
        ${awards}
        ${languages}
      </body>
    </html>`;
}