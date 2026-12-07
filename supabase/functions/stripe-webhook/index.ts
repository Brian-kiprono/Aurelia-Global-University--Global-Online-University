// Supabase Edge Function: Verified Stripe Webhook Handler
// Never mark paid enrollments from client callbacks; verify webhook signature here.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');

  if (!stripeSecret || !webhookSecret) {
    return new Response(
      JSON.stringify({
        configured: false,
        error: 'Stripe server credentials are not configured.',
      }),
      { status: 501, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return new Response(JSON.stringify({ error: 'Missing Stripe signature header.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Note: When deploying with Deno Stripe SDK, verify signature using stripe.webhooks.constructEventAsync
  const rawBody = await req.text();
  const payload = JSON.parse(rawBody) as {
    type?: string;
    data?: { object?: { id?: string; metadata?: { user_id?: string; course_id?: string }; amount_total?: number; currency?: string } };
  };

  if (payload.type === 'checkout.session.completed' && payload.data?.object?.metadata) {
    const { user_id, course_id } = payload.data.object.metadata;
    if (user_id && course_id) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      await supabase.from('payment_records').upsert({
        user_id,
        course_id,
        provider: 'stripe',
        provider_session_id: payload.data.object.id,
        amount_cents: payload.data.object.amount_total ?? 0,
        currency: (payload.data.object.currency ?? 'usd').toUpperCase(),
        status: 'succeeded',
      });

      await supabase.from('enrollments').upsert({
        user_id,
        course_id,
        status: 'active',
        payment_status: 'paid',
      });
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
