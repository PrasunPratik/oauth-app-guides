export const RUBRIC = [
  { level: "easy", rule: "Self-serve, about an hour or less, and no review of any kind before real users can connect." },
  { level: "medium", rule: "Self-serve, but a review, verification or published-app step applies to some uses (days), or several separate consoles are involved." },
  { level: "hard", rule: "A mandatory review, security assessment, partner or paid-tier gate, with waits of weeks or none published." },
] as const;
export const RUBRIC_NOTE = "Rated on the most common production case (a public app on a normal account). Where a provider's pages state no tier or review time, the guide says so and the rating is marked Unverified.";
