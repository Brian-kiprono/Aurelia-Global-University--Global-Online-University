export type BackendConnectionMode = 'connected' | 'local-dev';

export interface IntegrationStatus {
  id: string;
  name: string;
  configured: boolean;
  requiredEnvVars: string[];
  purpose: string;
  freeTierAvailable: boolean;
  fallbackBehavior: string;
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
const stripePublishableKey = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ?? '').trim();
const enableGoogleAuth = (import.meta.env.VITE_ENABLE_GOOGLE_AUTH ?? 'false').toLowerCase() === 'true';
const videoProvider = (import.meta.env.VITE_VIDEO_PROVIDER ?? 'html5').trim();
const appUrl = (import.meta.env.VITE_APP_URL ?? (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000')).trim();

export const envConfig = {
  supabaseUrl,
  supabaseAnonKey,
  stripePublishableKey,
  enableGoogleAuth,
  videoProvider,
  appUrl,
  isProductionBuild: import.meta.env.PROD,
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  backendMode: (supabaseUrl && supabaseAnonKey ? 'connected' : 'local-dev') as BackendConnectionMode,
};

export function getIntegrationStatuses(): IntegrationStatus[] {
  return [
    {
      id: 'supabase',
      name: 'Supabase (PostgreSQL, Auth & Storage)',
      configured: envConfig.isSupabaseConfigured,
      requiredEnvVars: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
      purpose: 'Production authentication, relational PostgreSQL database with Row Level Security, and file storage buckets.',
      freeTierAvailable: true,
      fallbackBehavior: 'Runs in Local Development Mode using browser IndexedDB persistence and clearly marked sample university records.',
    },
    {
      id: 'google-oauth',
      name: 'Google OAuth Sign-In',
      configured: envConfig.isSupabaseConfigured && envConfig.enableGoogleAuth,
      requiredEnvVars: ['VITE_ENABLE_GOOGLE_AUTH'],
      purpose: 'One-click Google account authentication configured inside Supabase Auth Providers.',
      freeTierAvailable: true,
      fallbackBehavior: 'Standard email and password sign-in remains active; Google button stays hidden until enabled.',
    },
    {
      id: 'stripe',
      name: 'Stripe Course Payments',
      configured: Boolean(stripePublishableKey),
      requiredEnvVars: ['VITE_STRIPE_PUBLISHABLE_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'],
      purpose: 'Server-verified checkout sessions and webhook enrollment fulfillment for tuition-based courses.',
      freeTierAvailable: true,
      fallbackBehavior: 'Free courses enroll immediately; paid courses display the payment integration boundary without faking transactions.',
    },
    {
      id: 'video-streaming',
      name: 'Adaptive Video Delivery',
      configured: envConfig.videoProvider !== 'html5',
      requiredEnvVars: ['VITE_VIDEO_PROVIDER'],
      purpose: 'Dedicated HLS/adaptive video CDN (Mux or Cloudflare Stream) for high-concurrency global lecture streaming.',
      freeTierAvailable: false,
      fallbackBehavior: 'Uses lightweight native HTML5 video playback with resume timestamps, playback speed, captions, and keyboard controls.',
    },
  ];
}
