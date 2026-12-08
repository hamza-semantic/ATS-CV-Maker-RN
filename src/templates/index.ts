import type {CvData} from '../types/cv';
import {renderAtsTemplate} from './atsTemplate';

// All CV templates the user can choose from.
// Right now there is only one (ATS). A new template = one more item here.
export type CvTemplate = {
  id: string;
  name: string;
  description: string;
  render: (cv: CvData) => string;
};

export const templates: CvTemplate[] = [
  {
    id: 'ats',
    name: 'ATS Template',
    description:
      'One column, simple headings and real text. Easy for job portals (ATS) to read.',
    render: renderAtsTemplate,
  },
];