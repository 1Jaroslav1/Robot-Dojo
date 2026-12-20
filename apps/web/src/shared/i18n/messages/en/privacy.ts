/** UI strings, namespace "privacy" (English is the source). */
const messages = {
  title: "Privacy",
  intro: "You can use the whole course without an account. Then your progress stays in your browser and is not sent to us.",
  dataHeading: "What an account stores",
  data: "Your email address, the sign-in data handled by Google Firebase (a password is stored only as a hash), and your progress: answers, test results and the code you wrote in tasks.",
  whyHeading: "Why",
  why: "Only to sign you in and to show your progress on your devices. No advertising and no analytics on account data.",
  whereHeading: "Where",
  where: "Google Firebase (Authentication and Cloud Firestore) processes this data for us. The browser also keeps a sign-in token and a copy of your progress.",
  deleteHeading: "Deleting your data",
  delete: "Open Account and choose “Delete account”. This removes the account and the saved progress. “Reset progress” on the progress page removes the progress but keeps the account.",
  contact: "Questions: {email}",
} as const;
export default messages;
