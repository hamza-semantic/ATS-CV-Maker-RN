import {useState} from 'react';
import type {ReactNode} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {KeyboardTypeOptions} from 'react-native';
import {ColorButton} from '../components/ColorButton.tsx';
import {
  draftHasText,
  draftToCv,
  emptyDraft,
  emptyEdu,
  emptyJob,
  emptyProject,
} from '../utils/cvDraft.ts';
import type {CvDraft} from '../utils/cvDraft.ts';
import type {CvData} from '../types/cv';

const STEPS = [
  'Personal details',
  'Experience',
  'Education',
  'Projects',
  'Skills and languages',
  'Certifications and awards',
];

const BLUE = '#2563eb';

type Props = {
  onDone: (cv: CvData) => void;
  onCancel: () => void;
};

// Change one item in a list (a job, a degree, a project)
function updateAt<T>(list: T[], index: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? {...item, ...patch} : item));
}

const removeAt = <T,>(list: T[], index: number) =>
  list.filter((_, i) => i !== index);

export default function CreateCvScreen({onDone, onCancel}: Props) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<CvDraft>(emptyDraft);
  const isLast = step === STEPS.length - 1;

  const setBasic = (key: keyof CvDraft['basics'], value: string) =>
    setDraft(d => ({...d, basics: {...d.basics, [key]: value}}));

  const setText = (
    key: 'summary' | 'skills' | 'languages' | 'certifications' | 'awards',
    value: string,
  ) => setDraft(d => ({...d, [key]: value}));

  const goBack = () => {
    if (step > 0) {
      setStep(step - 1);
      return;
    }
    if (!draftHasText(draft)) {
      onCancel();
      return;
    }
    Alert.alert('Discard this CV?', 'What you typed will be lost.', [
      {text: 'Keep editing', style: 'cancel'},
      {text: 'Discard', style: 'destructive', onPress: onCancel},
    ]);
  };

  const goNext = () => {
    if (step === 0 && !draft.basics.name.trim()) {
      Alert.alert('Name is required', 'Please enter your full name.');
      return;
    }
    if (isLast) {
      onDone(draftToCv(draft));
      return;
    }
    setStep(step + 1);
  };

  // ---------- Steps ----------

  const personalStep = (
    <>
      <Field
        label="Full name *"
        value={draft.basics.name}
        onChangeText={v => setBasic('name', v)}
        placeholder="Hamza Nasir"
        autoCapitalize="words"
      />
      <Field
        label="Job title"
        value={draft.basics.title}
        onChangeText={v => setBasic('title', v)}
        placeholder="React Native Developer"
      />
      <Field
        label="Email"
        value={draft.basics.email}
        onChangeText={v => setBasic('email', v)}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Field
        label="Phone"
        value={draft.basics.phone}
        onChangeText={v => setBasic('phone', v)}
        placeholder="0300 1234567"
        keyboardType="phone-pad"
      />
      <Field
        label="Location"
        value={draft.basics.location}
        onChangeText={v => setBasic('location', v)}
        placeholder="Karachi, Pakistan"
      />
      <Field
        label="Summary"
        value={draft.summary}
        onChangeText={v => setText('summary', v)}
        placeholder="2-3 lines about you and your work"
        multiline
      />
    </>
  );

  const experienceStep = (
    <>
      {draft.experience.map((job, i) => (
        <Card
          key={i}
          title={`Job ${i + 1}`}
          onRemove={() =>
            setDraft(d => ({...d, experience: removeAt(d.experience, i)}))
          }>
          <Field
            label="Job title"
            value={job.role}
            onChangeText={v =>
              setDraft(d => ({
                ...d,
                experience: updateAt(d.experience, i, {role: v}),
              }))
            }
            placeholder="Frontend Developer"
          />
          <Field
            label="Company"
            value={job.company}
            onChangeText={v =>
              setDraft(d => ({
                ...d,
                experience: updateAt(d.experience, i, {company: v}),
              }))
            }
            placeholder="Semantic Solutions"
          />
          <Row>
            <Field
              label="Start"
              value={job.start}
              onChangeText={v =>
                setDraft(d => ({
                  ...d,
                  experience: updateAt(d.experience, i, {start: v}),
                }))
              }
              placeholder="Jan 2025"
              half
            />
            <Field
              label="End"
              value={job.end}
              onChangeText={v =>
                setDraft(d => ({
                  ...d,
                  experience: updateAt(d.experience, i, {end: v}),
                }))
              }
              placeholder="Present"
              half
            />
          </Row>
          <Field
            label="What did you do? (one point per line)"
            value={job.points}
            onChangeText={v =>
              setDraft(d => ({
                ...d,
                experience: updateAt(d.experience, i, {points: v}),
              }))
            }
            placeholder={'Built the dashboard screens\nConnected the app to REST APIs'}
            multiline
          />
        </Card>
      ))}
      <AddButton
        title="+ Add job"
        onPress={() =>
          setDraft(d => ({...d, experience: [...d.experience, emptyJob()]}))
        }
      />
    </>
  );

  const educationStep = (
    <>
      {draft.education.map((ed, i) => (
        <Card
          key={i}
          title={`Education ${i + 1}`}
          onRemove={() =>
            setDraft(d => ({...d, education: removeAt(d.education, i)}))
          }>
          <Field
            label="Degree"
            value={ed.degree}
            onChangeText={v =>
              setDraft(d => ({
                ...d,
                education: updateAt(d.education, i, {degree: v}),
              }))
            }
            placeholder="BS Computer Science"
          />
          <Field
            label="School / University"
            value={ed.school}
            onChangeText={v =>
              setDraft(d => ({
                ...d,
                education: updateAt(d.education, i, {school: v}),
              }))
            }
            placeholder="University of Karachi"
          />
          <Row>
            <Field
              label="Start"
              value={ed.start}
              onChangeText={v =>
                setDraft(d => ({
                  ...d,
                  education: updateAt(d.education, i, {start: v}),
                }))
              }
              placeholder="2021"
              half
            />
            <Field
              label="End"
              value={ed.end}
              onChangeText={v =>
                setDraft(d => ({
                  ...d,
                  education: updateAt(d.education, i, {end: v}),
                }))
              }
              placeholder="2025"
              half
            />
          </Row>
        </Card>
      ))}
      <AddButton
        title="+ Add education"
        onPress={() =>
          setDraft(d => ({...d, education: [...d.education, emptyEdu()]}))
        }
      />
    </>
  );

  const projectsStep = (
    <>
      {draft.projects.length === 0 ? (
        <Text style={styles.hint}>
          No projects yet. You can add one, or press Next to skip.
        </Text>
      ) : null}
      {draft.projects.map((pr, i) => (
        <Card
          key={i}
          title={`Project ${i + 1}`}
          onRemove={() =>
            setDraft(d => ({...d, projects: removeAt(d.projects, i)}))
          }>
          <Field
            label="Project name"
            value={pr.name}
            onChangeText={v =>
              setDraft(d => ({
                ...d,
                projects: updateAt(d.projects, i, {name: v}),
              }))
            }
            placeholder="CarWise - Car Services App"
          />
          <Field
            label="Details (one point per line)"
            value={pr.points}
            onChangeText={v =>
              setDraft(d => ({
                ...d,
                projects: updateAt(d.projects, i, {points: v}),
              }))
            }
            placeholder={'Built with React Native and TypeScript\nMade the complete dashboard'}
            multiline
          />
        </Card>
      ))}
      <AddButton
        title="+ Add project"
        onPress={() =>
          setDraft(d => ({...d, projects: [...d.projects, emptyProject()]}))
        }
      />
    </>
  );

  const skillsStep = (
    <>
      <Field
        label="Skills (separate with commas)"
        value={draft.skills}
        onChangeText={v => setText('skills', v)}
        placeholder="React Native, TypeScript, Git"
        multiline
      />
      <Field
        label="Languages (separate with commas)"
        value={draft.languages}
        onChangeText={v => setText('languages', v)}
        placeholder="English, Urdu"
      />
    </>
  );

  const certificationsStep = (
    <>
      <Field
        label="Certifications (one per line)"
        value={draft.certifications}
        onChangeText={v => setText('certifications', v)}
        placeholder="Google AI Essentials, Coursera, 2026"
        multiline
      />
      <Field
        label="Awards (one per line)"
        value={draft.awards}
        onChangeText={v => setText('awards', v)}
        placeholder="Best Final Year Project, 2025"
        multiline
      />
    </>
  );

  const steps = [
    personalStep,
    experienceStep,
    educationStep,
    projectsStep,
    skillsStep,
    certificationsStep,
  ];

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Create new CV</Text>
      <Text style={styles.stepText}>
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </Text>
      <View style={styles.progress}>
        <View
          style={[
            styles.progressFill,
            {width: `${((step + 1) / STEPS.length) * 100}%`},
          ]}
        />
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled">
        {steps[step]}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={goBack}
          style={({pressed}) => [styles.back, pressed && styles.backPressed]}>
          <Text style={styles.backText}>{step === 0 ? 'Cancel' : 'Back'}</Text>
        </Pressable>
        <ColorButton
          title={isLast ? 'Finish' : 'Next'}
          color={BLUE}
          onPress={goNext}
          style={styles.next}
        />
      </View>
    </View>
  );
}

// ---------- Small building blocks ----------

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  half?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  half = false,
  keyboardType,
  autoCapitalize,
}: FieldProps) {
  return (
    <View style={[styles.field, half && styles.half]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#64748b"
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[styles.input, multiline && styles.inputMulti]}
      />
    </View>
  );
}

function Row({children}: {children: ReactNode}) {
  return <View style={styles.row}>{children}</View>;
}

function Card({
  title,
  onRemove,
  children,
}: {
  title: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Pressable accessibilityRole="button" onPress={onRemove} hitSlop={8}>
          <Text style={styles.remove}>Remove</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

function AddButton({title, onPress}: {title: string; onPress: () => void}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({pressed}) => [styles.add, pressed && styles.addPressed]}>
      <Text style={styles.addText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 24,
    paddingTop: 64,
  },
  title: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '700',
  },
  stepText: {
    color: '#cbd5e1',
    fontSize: 15,
    marginTop: 6,
  },
  progress: {
    height: 6,
    backgroundColor: '#1e293b',
    borderRadius: 3,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    backgroundColor: BLUE,
  },
  body: {
    flex: 1,
    marginTop: 16,
  },
  bodyContent: {
    paddingBottom: 24,
  },
  field: {
    marginBottom: 14,
  },
  half: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  label: {
    color: '#cbd5e1',
    fontSize: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    color: '#f8fafc',
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputMulti: {
    minHeight: 100,
  },
  card: {
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
  },
  remove: {
    color: '#f87171',
    fontSize: 14,
    fontWeight: '600',
  },
  add: {
    borderWidth: 1,
    borderColor: BLUE,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  addPressed: {
    opacity: 0.7,
  },
  addText: {
    color: '#60a5fa',
    fontSize: 15,
    fontWeight: '600',
  },
  hint: {
    color: '#94a3b8',
    fontSize: 14,
    marginBottom: 14,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
  },
  back: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPressed: {
    opacity: 0.7,
  },
  backText: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '600',
  },
  next: {
    flex: 2,
  },
});