// supabase/functions/send-push-notification/index.ts
// Deploy with: supabase functions deploy send-push-notification

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: 'default' | null;
  badge?: number;
}

interface RequestBody {
  title: string;
  body: string;
  targetType: 'all' | 'participants' | 'event_registrants';
  targetEventId?: string | null;
}

Deno.serve(async (req: Request) => {
  // CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { title, body, targetType, targetEventId }: RequestBody = await req.json();

    // Build query to get push tokens
    let tokens: string[] = [];

    if (targetType === 'all') {
      const { data } = await supabaseClient
        .from('profiles')
        .select('push_token')
        .eq('notifications_enabled', true)
        .not('push_token', 'is', null);
      tokens = (data || []).map((u: any) => u.push_token).filter(Boolean);

    } else if (targetType === 'participants') {
      const { data } = await supabaseClient
        .from('profiles')
        .select('push_token')
        .eq('role', 'participant')
        .eq('notifications_enabled', true)
        .not('push_token', 'is', null);
      tokens = (data || []).map((u: any) => u.push_token).filter(Boolean);

    } else if (targetType === 'event_registrants' && targetEventId) {
      const { data } = await supabaseClient
        .from('registrations')
        .select('user:profiles(push_token, notifications_enabled)')
        .eq('event_id', targetEventId)
        .eq('registration_status', 'confirmed');

      tokens = (data || [])
        .map((r: any) => r.user)
        .filter((u: any) => u?.notifications_enabled && u?.push_token)
        .map((u: any) => u.push_token);
    }

    if (tokens.length === 0) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'No eligible push tokens found' }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Batch push messages (Expo allows up to 100 per request)
    const messages: PushMessage[] = tokens
      .filter(t => t.startsWith('ExponentPushToken'))
      .map(token => ({
        to: token,
        title,
        body,
        sound: 'default',
        data: { type: targetType, eventId: targetEventId },
      }));

    const batchSize = 100;
    let sent = 0;
    const errors: string[] = [];

    for (let i = 0; i < messages.length; i += batchSize) {
      const batch = messages.slice(i, i + batchSize);
      try {
        const response = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(batch),
        });

        const result = await response.json();

        if (result.errors) {
          errors.push(...result.errors.map((e: any) => e.message));
        } else {
          sent += batch.length;
        }
      } catch (batchError: any) {
        errors.push(`Batch ${i / batchSize + 1}: ${batchError.message}`);
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent, total: tokens.length, errors }),
      { headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
});
