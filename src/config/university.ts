export interface InstitutionalDefaults {
  universityName: string;
  shortMark: string;
  tagline: string;
  supportEmail: string;
  registrarEmail: string;
  primaryColor: string;
  defaultCurrency: string;
  defaultLanguage: string;
  accreditationNotice: string;
}

export const UNIVERSITY_DEFAULTS: InstitutionalDefaults = {
  universityName: 'Aurelia Global University',
  shortMark: 'AGU',
  tagline: 'Open, Rigorous Higher Education for a Connected World',
  supportEmail: 'support@aurelia.edu.example',
  registrarEmail: 'registrar@aurelia.edu.example',
  primaryColor: '#1D4ED8',
  defaultCurrency: 'USD',
  defaultLanguage: 'en',
  accreditationNotice:
    'Demonstration Institutional Instance: Policy documents, tuition settings, and formal accreditation disclosures must be reviewed and customized by institutional counsel before live public launch.',
};

export const PUBLIC_NAV_LINKS = [
  { label: 'Explore Courses', to: '/courses' },
  { label: 'Learning Paths', to: '/paths' },
  { label: 'Faculty', to: '/instructors' },
  { label: 'Verify Credential', to: '/verify' },
  { label: 'About', to: '/about' },
] as const;

export const SUPPORTED_UI_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
] as const;

export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP'] as const;
