// Supabase Edge Function: Public Certificate Verification
// Deploy with: supabase functions deploy verify-certificate

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code')?.trim();

    if (!code || code.length < 6) {
      return new Response(JSON.stringify({ error: 'A valid certificate code is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data, error } = await supabase.rpc('verify_certificate_by_code', {
      lookup_code: code,
    });

    if (error) {
      return new Response(JSON.stringify({ error: 'Verification lookup failed.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const record = Array.isArray(data) && data.length > 0 ? data[0] : null;

    return new Response(
      JSON.stringify({
        found: Boolean(record),
        certificate: record,
      }),
      {
        status: record ? 200 : 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Unexpected verification error.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
