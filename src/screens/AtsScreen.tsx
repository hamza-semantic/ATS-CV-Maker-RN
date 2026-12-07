import React, {useState} from 'react';
import {Button, SafeAreaView, Text} from 'react-native';
import {generatePDF} from 'react-native-html-to-pdf';
import {renderAtsTemplate} from '../templates/atsTemplate';
import type {CvData} from '../types/cv';

const sampleCv: CvData = {
  basics: {
    name: 'Hamza Nasir',
    title: 'React Native Developer',
    email: 'hamza@example.com',
    phone: '+92 300 0000000',
    location: 'Karachi, Pakistan',
  },
  summary:
    'Junior React Native developer who builds mobile apps with TypeScript. Experienced in reusable components, API integration, authentication flows and on-device text recognition. Comfortable working with a team, reading existing code and shipping features step by step.',
  experience: [
    {
      company: 'Semantic Solutions',
      role: 'React Native Developer',
      start: '2026',
      end: 'Present',
      points: [
        'Built reusable components and API structure',
        'Added text recognition with ML Kit',
        'Set up axios client with interceptors and token handling',
        'Created an OCR screen with image picker and copy button',
        'Worked with the team lead on weekly reviews and task updates',
      ],
    },
    {
      company: 'Alpha Tech',
      role: 'Mobile App Intern',
      start: '2025',
      end: '2026',
      points: [
        'Developed screens for a food ordering app',
        'Connected the app to REST APIs and handled loading and error states',
        'Fixed UI bugs on different Android screen sizes',
        'Wrote simple documentation for the project setup',
        'Helped test release builds on real devices',
      ],
    },
    {
      company: 'Beta Soft',
      role: 'Junior Frontend Developer',
      start: '2024',
      end: '2025',
      points: [
        'Built responsive web pages with React and CSS',
        'Created reusable form components with validation',
        'Improved page load time by optimizing images',
        'Worked with Git and pull requests every day',
        'Fixed bugs reported by the QA team',
      ],
    },
    {
      company: 'Gamma Studio',
      role: 'Freelance Developer',
      start: '2023',
      end: '2024',
      points: [
        'Built small business websites for local clients',
        'Created a car servicing app prototype in React Native',
        'Added a bottom tab bar and theme support',
        'Prepared release builds and fixed build errors',
        'Communicated with clients to understand and change requirements',
      ],
    },
    {
      company: 'Delta Labs',
      role: 'Trainee Developer',
      start: '2022',
      end: '2023',
      points: [
        'Learned JavaScript, TypeScript and React Native basics',
        'Built a to-do app and a weather app',
        'Practiced object oriented programming in small projects',
        'Presented project demos to the training group',
      ],
    },
  ],
  education: [
    {
      school: 'Sample University',
      degree: 'BS Computer Science',
      start: '2022',
      end: '2026',
    },
    {
      school: 'Sample College',
      degree: 'Intermediate in Computer Science',
      start: '2020',
      end: '2022',
    },
  ],
  skills: [
    'React Native',
    'TypeScript',
    'JavaScript',
    'React',
    'REST APIs',
    'Axios',
    'Git',
    'GitHub',
    'ML Kit',
    'AsyncStorage',
    'HTML',
    'CSS',
  ],
};

export default function AtsScreen() {
  const [path, setPath] = useState('');

  const makePdf = async () => {
    try {
      const result = await generatePDF({
        html: renderAtsTemplate(sampleCv),
        fileName: 'ats_cv_long',
        directory: 'Documents',
      });
      setPath(result.filePath ?? 'no path');
    } catch (e: any) {
      setPath('Error: ' + (e?.message ?? String(e)));
    }
  };

  return (
    <SafeAreaView style={{flex: 1, padding: 20}}>
      <Button title="Make ATS PDF" onPress={makePdf} />
      <Text selectable style={{marginTop: 20}}>
        {path}
      </Text>
    </SafeAreaView>
  );
}