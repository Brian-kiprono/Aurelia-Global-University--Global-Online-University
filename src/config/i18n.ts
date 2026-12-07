export type UiLocale = 'en' | 'es' | 'fr';

const TRANSLATIONS: Record<UiLocale, Record<string, string>> = {
  en: {
    exploreCourses: 'Explore Courses',
    learningPaths: 'Learning Paths',
    faculty: 'Faculty',
    verifyCredential: 'Verify Credential',
    about: 'About',
    signIn: 'Sign In',
    joinUniversity: 'Join University',
    myWorkspace: 'Workspace',
    heroTitle: 'Structured higher education built for learners everywhere.',
    heroSubtitle:
      'Enroll in faculty-led courses across computer science, artificial intelligence, cybersecurity, and global leadership. Complete graded coursework and earn verifiable academic credentials.',
    searchPlaceholder: 'Search courses, topics, or faculty...',
    browseCatalog: 'Browse Full Catalog',
  },
  es: {
    exploreCourses: 'Explorar Cursos',
    learningPaths: 'Rutas de Estudio',
    faculty: 'Profesorado',
    verifyCredential: 'Verificar Título',
    about: 'Acerca de',
    signIn: 'Iniciar Sesión',
    joinUniversity: 'Inscribirse',
    myWorkspace: 'Mi Espacio',
    heroTitle: 'Educación superior estructurada para estudiantes en todo el mundo.',
    heroSubtitle:
      'Inscríbete en cursos dirigidos por docentes en informática, inteligencia artificial, ciberseguridad y liderazgo global con certificados verificables.',
    searchPlaceholder: 'Buscar cursos, temas o docentes...',
    browseCatalog: 'Ver Catálogo Completo',
  },
  fr: {
    exploreCourses: 'Explorer les Cours',
    learningPaths: 'Parcours',
    faculty: 'Corps Professoral',
    verifyCredential: 'Vérifier un Certificat',
    about: 'À Propos',
    signIn: 'Connexion',
    joinUniversity: 'Rejoindre',
    myWorkspace: 'Espace',
    heroTitle: 'Un enseignement supérieur structuré conçu pour les apprenants du monde entier.',
    heroSubtitle:
      'Suivez des cours dirigés par des professeurs en informatique, intelligence artificielle, cybersécurité et gestion internationale avec certificats vérifiables.',
    searchPlaceholder: 'Rechercher un cours, sujet ou professeur...',
    browseCatalog: 'Parcourir le Catalogue',
  },
};

export function t(locale: UiLocale, key: string): string {
  return TRANSLATIONS[locale]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}
