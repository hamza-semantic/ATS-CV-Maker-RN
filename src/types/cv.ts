export type CvData = {
  basics: {
    name: string;
    title: string;
    email: string;
    phone: string;
    location: string;
  };
  summary: string;
  experience: {
    company: string;
    role: string;
    start: string;
    end: string;
    points: string[];
  }[];
  education: {
    school: string;
    degree: string;
    start: string;
    end: string;
  }[];
  skills: string[];
  projects: {
    name: string;
    points: string[];
  }[];
  certifications: string[];
  awards: string[];
  languages: string[];
};