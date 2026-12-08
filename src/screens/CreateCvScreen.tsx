import {useEffect, useRef, useState} from 'react';
import type {ComponentRef, ReactNode} from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {KeyboardTypeOptions} from 'react-native';
import {ColorButton} from '../components/ColorButton';
import {
  draftHasText,
  draftToCv,
  emptyDraft,
  emptyEdu,
  emptyJob,
  emptyProject,
  validateStep,
} from '../utils/cvDraft';
import type {
  CvDraft,
  EduDraft,
  Errors,
  JobDraft,
  ProjectDraft,
} from '../utils/cvDraft';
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
const RED = '#f87171';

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

// Removes errors whose key starts with one of the prefixes
function withoutErrors(errors: Errors, prefixes: string[]): Errors {
  const next: Errors = {};
  for (const key of Object.keys(errors)) {
    if (!prefixes.some(p => key === p || key.startsWith(p + '.'))) {
      next[key] = errors[key];
    }
  }
  return next;
}

export default function CreateCvScreen({onDone, onCancel}: Props) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<CvDraft>(emptyDraft);
  const [errors, setErrors] = useState<Errors>({});
  // RN 0.88: ScrollView is a function component, so the ref type comes from it
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const isLast = step === STEPS.length - 1;
  const hasErrors = Object.keys(errors).length > 0;

  const clear = (...prefixes: string[]) =>
    setErrors(e => withoutErrors(e, prefixes));

  // ---------- Editing ----------

  const setBasic = (key: keyof CvDraft['basics'], value: string) => {
    setDraft(d => ({...d, basics: {...d.basics, [key]: value}}));
    clear(key);
  };

  const setText = (
    key: 'summary' | 'skills' | 'languages' | 'certifications' | 'awards',
    value: string,
  ) => {
    setDraft(d => ({...d, [key]: value}));
    clear(key);
  };

  const editJob = (i: number, patch: Partial<JobDraft>) => {
    setDraft(d => ({...d, experience: updateAt(d.experience, i, patch)}));
    clear(`job.${i}`);
  };

  const editEdu = (i: number, patch: Partial<EduDraft>) => {
    setDraft(d => ({...d, education: updateAt(d.education, i, patch)}));
    clear(`edu.${i}`, 'education');
  };

  const editProject = (i: number, patch: Partial<ProjectDraft>) => {
    setDraft(d => ({...d, projects: updateAt(d.projects, i, patch)}));
    clear(`project.${i}`);
  };

  // After a remove, item numbers change, so old errors of that list are cleared
  const removeJob = (i: number) => {
    setDraft(d => ({...d, experience: removeAt(d.experience, i)}));
    clear('job');
  };
  const removeEdu = (i: number) => {
    setDraft(d => ({...d, education: removeAt(d.education, i)}));
    clear('edu');
  };
  const removeProject = (i: number) => {
    setDraft(d => ({...d, projects: removeAt(d.projects, i)}));
    clear('project');
  };

  // ---------- Navigation ----------

  const goTo = (next: number) => {
    setErrors({});
    setStep(next);
    scrollRef.current?.scrollTo({y: 0, animated: false});
  };

  const goBack = () => {
    if (step > 0) {
      goTo(step - 1);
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
    const found = validateStep(step, draft);
    if (Object.keys(found).length) {
      setErrors(found);
      scrollRef.current?.scrollTo({y: 0, animated: true});
      return;
    }
    if (isLast) {
      onDone(draftToCv(draft));
      return;
    }
    goTo(step + 1);
  };

  // Android back button: go to the previous step instead of closing the app
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBackRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  // ---------- Steps ----------

  const personalStep = (
    <>
      <Field
        label="Full name *"
        value={draft.basics.name}
        onChangeText={v => setBasic('name', v)}
        placeholder="Enter your full name"
        autoCapitalize="words"
        maxLength={60}
        error={errors.name}
      />
      <Field
        label="Job title *"
        value={draft.basics.title}
        onChangeText={v => setBasic('title', v)}
        placeholder="e.g. Sales Manager"
        maxLength={60}
        error={errors.title}
      />
      <Field
        label="Email *"
        value={draft.basics.email}
        onChangeText={v => setBasic('email', v)}
        placeholder="e.g. yourname@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        maxLength={80}
        error={errors.email}
      />
      <Field
        label="Phone *"
        value={draft.basics.phone}
        onChangeText={v => setBasic('phone', v)}
        placeholder="e.g. +92 300 1234567"
        keyboardType="phone-pad"
        maxLength={20}
        error={errors.phone}
      />
      <Field
        label="Location"
        value={draft.basics.location}
        onChangeText={v => setBasic('location', v)}
        placeholder="e.g. City, Country"
        maxLength={60}
      />
      <Field
        label="Summary"
        value={draft.summary}
        onChangeText={v => setText('summary', v)}
        placeholder="Write 2-3 lines about your experience, skills and goals"
        multiline
        maxLength={600}
      />
    </>
  );

  const experienceStep = (
    <>
      <Text style={styles.hint}>
        No work experience yet? Leave it empty and press Next.
      </Text>
      {draft.experience.map((job, i) => (
        <Card key={i} title={`Job ${i + 1}`} onRemove={() => removeJob(i)}>
          <Field
            label="Job title *"
            value={job.role}
            onChangeText={v => editJob(i, {role: v})}
            placeholder="e.g. Customer Service Officer"
            maxLength={80}
            error={errors[`job.${i}.role`]}
          />
          <Field
            label="Company *"
            value={job.company}
            onChangeText={v => editJob(i, {company: v})}
            placeholder="e.g. ABC Company"
            maxLength={80}
            error={errors[`job.${i}.company`]}
          />
          <Row>
            <Field
              label="Start *"
              value={job.start}
              onChangeText={v => editJob(i, {start: v})}
              placeholder="e.g. Jan 2022"
              maxLength={20}
              half
              error={errors[`job.${i}.start`]}
            />
            <Field
              label={job.current ? 'End' : 'End *'}
              value={job.current ? 'Present' : job.end}
              onChangeText={v => editJob(i, {end: v})}
              placeholder="e.g. Dec 2024"
              maxLength={20}
              half
              editable={!job.current}
              error={errors[`job.${i}.end`]}
            />
          </Row>
          <Checkbox
            label="I currently work here"
            checked={job.current}
            onToggle={() => editJob(i, {current: !job.current})}
          />
          <Field
            label="What did you do? (one point per line)"
            value={job.points}
            onChangeText={v => editJob(i, {points: v})}
            placeholder={'e.g. Handled customer calls and emails\nTrained 3 new team members'}
            multiline
            maxLength={1500}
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
      {errors.education ? (
        <Text style={styles.errorText}>{errors.education}</Text>
      ) : null}
      {draft.education.map((ed, i) => (
        <Card
          key={i}
          title={`Education ${i + 1}`}
          onRemove={() => removeEdu(i)}>
          <Field
            label="Degree *"
            value={ed.degree}
            onChangeText={v => editEdu(i, {degree: v})}
            placeholder="e.g. Bachelor of Business Administration"
            maxLength={100}
            error={errors[`edu.${i}.degree`]}
          />
          <Field
            label="School / University *"
            value={ed.school}
            onChangeText={v => editEdu(i, {school: v})}
            placeholder="e.g. University or college name"
            maxLength={100}
            error={errors[`edu.${i}.school`]}
          />
          <Row>
            <Field
              label="Start"
              value={ed.start}
              onChangeText={v => editEdu(i, {start: v})}
              placeholder="e.g. 2018"
              maxLength={20}
              half
              error={errors[`edu.${i}.start`]}
            />
            <Field
              label="End *"
              value={ed.end}
              onChangeText={v => editEdu(i, {end: v})}
              placeholder="e.g. 2022"
              maxLength={20}
              half
              error={errors[`edu.${i}.end`]}
            />
          </Row>
        </Card>
      ))}
      <AddButton
        title="+ Add education"
        onPress={() => {
          setDraft(d => ({...d, education: [...d.education, emptyEdu()]}));
          clear('education');
        }}
      />
    </>
  );

  const projectsStep = (
    <>
      {draft.projects.length === 0 ? (
        <Text style={styles.hint}>
          Projects are optional. Add one, or press Next to skip.
        </Text>
      ) : null}
      {draft.projects.map((pr, i) => (
        <Card
          key={i}
          title={`Project ${i + 1}`}
          onRemove={() => removeProject(i)}>
          <Field
            label="Project name *"
            value={pr.name}
            onChangeText={v => editProject(i, {name: v})}
            placeholder="e.g. Online Store Website"
            maxLength={100}
            error={errors[`project.${i}.name`]}
          />
          <Field
            label="Details (one point per line)"
            value={pr.points}
            onChangeText={v => editProject(i, {points: v})}
            placeholder={'e.g. Built a website to sell products online\nWorked in a team of 4 people'}
            multiline
            maxLength={1500}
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
        label="Skills * (separate with commas)"
        value={draft.skills}
        onChangeText={v => setText('skills', v)}
        placeholder="e.g. Communication, MS Excel, Teamwork"
        multiline
        maxLength={600}
        error={errors.skills}
      />
      <Field
        label="Languages (separate with commas)"
        value={draft.languages}
        onChangeText={v => setText('languages', v)}
        placeholder="e.g. English, Urdu"
        maxLength={200}
      />
    </>
  );

  const certificationsStep = (
    <>
      <Text style={styles.hint}>Both are optional.</Text>
      <Field
        label="Certifications (one per line)"
        value={draft.certifications}
        onChangeText={v => setText('certifications', v)}
        placeholder="e.g. First Aid Certificate, Red Crescent, 2023"
        multiline
        maxLength={1000}
      />
      <Field
        label="Awards (one per line)"
        value={draft.awards}
        onChangeText={v => setText('awards', v)}
        placeholder="e.g. Employee of the Month, 2024"
        multiline
        maxLength={1000}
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

      {hasErrors ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            Please fix the fields marked in red.
          </Text>
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled">
        {steps[step]}
        <Text style={styles.required}>* required</Text>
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
  editable?: boolean;
  maxLength?: number;
  error?: string;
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
  editable = true,
  maxLength,
  error,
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
        editable={editable}
        maxLength={maxLength}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        accessibilityLabel={label}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline && styles.inputMulti,
          !editable && styles.inputOff,
          error ? styles.inputError : null,
        ]}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function Checkbox({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{checked}}
      onPress={onToggle}
      hitSlop={6}
      style={styles.checkRow}>
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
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
  banner: {
    backgroundColor: '#450a0a',
    borderColor: RED,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  bannerText: {
    color: '#fecaca',
    fontSize: 14,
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
  inputOff: {
    color: '#94a3b8',
  },
  inputError: {
    borderColor: RED,
  },
  errorText: {
    color: RED,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 6,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: -4,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#64748b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkBoxOn: {
    backgroundColor: BLUE,
    borderColor: BLUE,
  },
  checkMark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  checkLabel: {
    color: '#e2e8f0',
    fontSize: 15,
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
    color: RED,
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
  required: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 16,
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