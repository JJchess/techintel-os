import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getServiceSupabase } from '@/lib/supabaseAdmin';
import OpenAI from 'openai';

// Initialize OpenAI client for Embeddings
const client = new OpenAI({
  apiKey: process.env.TONGYI_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getServiceSupabase();

    const { data, error } = await supabase
      .from('memories')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase Fetch Error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });

  } catch (error) {
    console.error('Memory Fetch API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { content, category, source_url, title } = await req.json();

    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // 1. Ensure user profile exists in Supabase (idempotent-ish)
    // Check if profile exists first
    const { data: existingProfile } = await supabase
        .from('user_profiles')
        .select('clerk_id')
        .eq('clerk_id', userId)
        .single();
    
    if (!existingProfile) {
        // Create profile if missing.
        // Note: This requires the schema fix (drop constraint) to be applied.
        const { error: createError } = await supabase
            .from('user_profiles')
            .insert({
                clerk_id: userId,
                id: crypto.randomUUID(), 
                role: 'user'
            });

        if (createError) {
            console.error("Failed to create user profile:", createError);
            return NextResponse.json({ 
                error: 'Database Schema Error: Please run the SQL fix to remove auth.users dependency.', 
                needsSchemaFix: true 
            }, { status: 500 });
        }
    }

    // 2. Check if Memory already exists to avoid duplicates
    // We'll check by source_url for the same user
    if (source_url) {
        const { data: existingMemory } = await supabase
            .from('memories')
            .select('id')
            .eq('user_id', userId)
            .eq('source_url', source_url)
            .single();
            
        if (existingMemory) {
             // If it already exists, return success but don't insert again
             return NextResponse.json({ success: true, data: existingMemory, message: 'Already saved' });
        }
    }

    // 3. Generate Embedding
    let embedding = null;
    try {
        const embeddingResponse = await client.embeddings.create({
            model: "text-embedding-v2",
            input: content,
            dimensions: 1536,
        });
        embedding = embeddingResponse.data[0].embedding;
    } catch (embedError) {
        console.error('Embedding generation failed:', embedError);
        // We continue without embedding, or you could fail hard
    }

    // 4. Insert Memory
    const { data, error } = await supabase
      .from('memories')
      .insert({
        user_id: userId,
        content,
        category: category || 'general',
        source_url: source_url || '',
        title: title || '', 
        embedding: embedding 
      })
      .select();

    if (error) {
      console.error('Supabase Error:', error);
      
      if (error.code === '23503') { // foreign_key_violation
         return NextResponse.json({ 
             error: 'User profile sync failed. Please run the schema fix in Supabase.', 
             needsSchemaFix: true 
         }, { status: 500 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });

  } catch (error) {
    console.error('Memory API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Memory ID is required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    // Delete the memory, ensuring it belongs to the user
    const { error } = await supabase
      .from('memories')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Supabase Delete Error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Memory Delete API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
