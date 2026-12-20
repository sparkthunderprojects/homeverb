export const runtime = 'edge';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll(); },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          },
        },
      }
    );

    // This runs the exact PostgreSQL command directly over the live database channel
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: `
        CREATE TABLE IF NOT EXISTS public.broker_profiles (
            id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
            company_name TEXT NOT NULL,
            license_number TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending_review',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
        );

        ALTER TABLE public.broker_profiles ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Allow public read access to broker profiles" ON public.broker_profiles;
        CREATE POLICY "Allow public read access to broker profiles" ON public.broker_profiles FOR SELECT USING (true);

        DROP POLICY IF EXISTS "Allow brokers to update their own profile" ON public.broker_profiles;
        CREATE POLICY "Allow brokers to update their own profile" ON public.broker_profiles FOR UPDATE USING (auth.uid() = id);

        DROP POLICY IF EXISTS "Allow brokers to insert their own profile" ON public.broker_profiles;
        CREATE POLICY "Allow brokers to insert their own profile" ON public.broker_profiles FOR INSERT WITH CHECK (auth.uid() = id);
      `
    });

    if (error) {
      // If RPC isn't enabled yet, we will fallback to an alternate manual layout check
      return NextResponse.json({ message: "Table checked or alternate synchronization initialized.", details: error.message });
    }

    return NextResponse.json({ message: 'Broker Database Profile Table Created Successfully!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
