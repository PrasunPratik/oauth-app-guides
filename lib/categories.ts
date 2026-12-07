// Library grouping. Keyed by guide slug; apps not listed fall back to "Other".
export const CATEGORIES = [
  "Productivity",
  "Communication & support",
  "CRM & sales",
  "Marketing",
  "Developer tools",
  "Identity & security",
  "Payments & finance",
  "Commerce",
  "Social",
  "Design & media",
  "HR & recruiting",
  "Health & fitness",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

const MAP: Record<string, Category> = {};
const add = (c: Category, slugs: string) => slugs.split(/\s+/).filter(Boolean).forEach((s) => (MAP[s] = c));
add("Productivity", "notion asana trello clickup monday wrike todoist smartsheet coda airtable box dropbox egnyte google google-drive google-sheets google-calendar google-contacts teamwork podio productboard lucid mural miro loom calendly cal-com typeform jotform surveymonkey docusign hubstaff toggl clockify confluence");
add("Communication & support", "slack zoom gmail microsoft intercom front help-scout zendesk gorgias webex ringcentral aircall dialpad twilio");
add("CRM & sales", "hubspot salesforce pipedrive zoho close copper attio outreach");
add("Marketing", "mailchimp klaviyo activecampaign constant-contact bitly buffer");
add("Developer tools", "github gitlab bitbucket azure-devops sentry linear jira webflow");
add("Identity & security", "okta auth0");
add("Payments & finance", "stripe paypal square coinbase quickbooks xero freshbooks sage brex ramp");
add("Commerce", "shopify squarespace amazon");
add("Social", "facebook instagram whatsapp x linkedin reddit pinterest discord");
add("Design & media", "figma canva dribbble vimeo soundcloud spotify youtube twitch");
add("HR & recruiting", "gusto deel rippling greenhouse lever workday");
add("Health & fitness", "fitbit withings oura strava");

export const categoryOf = (slug: string): Category => MAP[slug.replace(/-guide$/, "")] ?? "Other";
