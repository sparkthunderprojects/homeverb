-- Create broker profiles table
CREATE TABLE IF NOT EXISTS public.broker_profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    company_name TEXT NOT NULL,
    license_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_review',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable Row-Level Security
ALTER TABLE public.broker_profiles ENABLE ROW LEVEL SECURITY;

-- Create secure data policies
CREATE POLICY "Allow public read access to broker profiles" 
    ON public.broker_profiles FOR SELECT 
    USING (true);

CREATE POLICY "Allow brokers to update their own profile" 
    ON public.broker_profiles FOR UPDATE 
    USING (auth.uid() = id);

CREATE POLICY "Allow brokers to insert their own profile" 
    ON public.broker_profiles FOR INSERT 
    WITH CHECK (auth.uid() = id);
