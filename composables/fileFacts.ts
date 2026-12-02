// What a vocalization card says of a file, shared by the list and the page of one vocalization.

// Ontology terms attached to a file: the animals (sex, stage, treatment, diet) and the session
// (behaviors recorded), each linking to its definition.
export const fileTerms = (file: any) => {
  const terms: { kind: string; term: any }[] = [];
  const add = (kind: string, term: any) => {
    if (term?.curie && !terms.some((t) => t.term.curie === term.curie)) terms.push({ kind, term });
  };
  for (const subject of file.subjects || []) {
    const profile = subject.animal_profile;
    add('Species', profile?.strain?.species?.ontology_term);
    add('Strain', profile?.strain?.ontology_term);
    add('Sex', profile?.sex_term);
    add('Stage', profile?.age_term);
    add('Treatment', profile?.treatment_term);
    add('Diet', profile?.diet_term);
  }
  for (const profile of file.recording_session?.animal_profiles || []) {
    add('Species', profile.strain?.species?.ontology_term);
    add('Strain', profile.strain?.ontology_term);
    add('Sex', profile.sex_term);
    add('Stage', profile.age_term);
    add('Treatment', profile.treatment_term);
    add('Diet', profile.diet_term);
  }
  for (const term of file.recording_session?.behavior_terms || []) add('Behavior', term);
  return terms;
};

// Readable summary of a file: label above value, real units, a human date.
const formatDate = (value: string | null | undefined) => {
  const d = value ? new Date(value) : null;
  return d && !isNaN(d.getTime())
    ? d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'N/A';
};
const formatRate = (hz: number | null | undefined) =>
  hz ? (hz >= 1000 ? `${+(hz / 1000).toFixed(1)} kHz` : `${hz} Hz`) : 'N/A';

export const fileFacts = (file: any) => {
  const session = file.recording_session || {};
  const profiles = (file.subjects || [])
    .filter((s: any) => s.animal_profile)
    .map((s: any) => profileName(s.animal_profile.name));
  const animals = profiles.length
    ? profiles
    : (session.animal_profiles || []).map((p: any) => profileName(p.name));
  return [
    { label: 'Protocol', value: session.protocol?.name || 'N/A', chip: 'teal' },
    { label: 'Animal profile', value: animals.join(', ') || 'N/A', chip: 'red' },
    { label: 'Duration', value: file.duration ? `${file.duration} s` : 'N/A' },
    { label: 'Date', value: formatDate(session.date) },
    { label: 'Format', value: file.format || 'N/A' },
    { label: 'Sampling rate', value: formatRate(file.sampling_rate) },
    { label: 'Bit depth', value: file.bit_depth ? `${file.bit_depth} bits` : 'N/A' },
  ];
};
