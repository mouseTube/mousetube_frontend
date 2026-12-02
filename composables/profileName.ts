// The name of an animal profile is made from its fields and ends with the start of its fingerprint
// ("B6 · M · adult · Fmr1 KO #b9d4c2"), so that two profiles never look the same in the table where
// somebody picks one. Everywhere else the name stands next to the recording it describes: the
// suffix says nothing there, and is left out.
export const profileName = (name: string | null | undefined): string =>
  (name ?? '').replace(/\s#[0-9a-f]{6}$/i, '');
