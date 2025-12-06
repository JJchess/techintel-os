import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getServiceSupabase } from '@/lib/supabaseAdmin';
import { analyzeUserProfile } from '@/agents/profiler';
import OpenAI from 'openai';

// GET: Fetch current profile (preferences + persona)
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const supabase = getServiceSupabase();

    const { data: prefs } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('bio')
      .eq('clerk_id', userId)
      .single();

    // Derive engagement signals
    const { data: memories } = await supabase
      .from('memories')
      .select('category, created_at, title, content')
      .eq('user_id', userId);

    const { data: chats } = await supabase
      .from('chat_history')
      .select('created_at')
      .eq('user_id', userId);

    const memCount = memories?.length || 0;
    const chatCount = chats?.length || 0;

    // Compute sync_level if not set (Memory: 0.5, Chat: 0.2)
    const computedSync = Math.min(100, memCount * 0.5 + chatCount * 0.2);
    const sync_level = prefs?.sync_level !== undefined ? prefs.sync_level : computedSync;

    // Compute skills_map with exp/level, capped at 99 levels
    const existingSkills = prefs?.skills_map as Record<string, any> | undefined;
    let skills_map: Record<string, { level: number; exp: number }> = {};
    if (existingSkills && Object.keys(existingSkills).length > 0) {
      // Normalize existing skills to level/exp shape
      for (const [k, v] of Object.entries(existingSkills)) {
        if (typeof v === 'number') {
          skills_map[k] = { level: Math.min(99, v), exp: v };
        } else if (v && typeof v === 'object') {
          const lvl = Math.min(99, Number((v as any).level) || 0);
          const exp = Number((v as any).exp) || lvl;
          skills_map[k] = { level: lvl, exp };
        }
      }
    } else {
      // Build from memories
      const expMap: Record<string, number> = {};
      (memories || []).forEach((m) => {
        const key = (m as any).category || 'General';
        expMap[key] = (expMap[key] || 0) + 1; // each memory +1 exp
      });
      // Chats contribute to "General" exp
      expMap['General'] = (expMap['General'] || 0) + chatCount * 0.2;

      skills_map = Object.entries(expMap).reduce<Record<string, { level: number; exp: number }>>(
        (acc, [k, exp]) => {
          const level = Math.min(99, Math.floor(exp)); // linear mapping, capped at 99
          acc[k] = { level, exp };
          return acc;
        },
        {}
      );
    }

    // Build a richer timeline: recent memories + distilled chat insights
    // --- Build / cache timeline ---
    let timeline: { date: string; content: string }[] = [];

    // Check latest chat timestamp to decide cache reuse
    const { data: latestChat } = await supabase
      .from('chat_history')
      .select('created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const shouldReuseCache =
      prefs?.timeline &&
      prefs.timeline_updated_at &&
      latestChat?.created_at &&
      new Date(latestChat.created_at) <= new Date(prefs.timeline_updated_at);

    if (shouldReuseCache) {
      timeline = (prefs.timeline as any[]) || [];
    } else {
      // Recent memories
      const recentMems = (memories || []).slice(-4).reverse();
      recentMems.forEach((m) => {
        const snippet = (m as any).title || (m as any).content?.slice(0, 80) || 'Memory saved';
        timeline.push({
          date: (m as any).created_at,
          content: `Memory: ${snippet}`,
        });
      });

      // Recent assistant insights
      const { data: chatsDetail } = await supabase
        .from('chat_history')
        .select('content, created_at, role')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(8);

      const assistantMsgs = (chatsDetail || []).filter((c) => c.role === 'assistant').slice(0, 5);
      if (assistantMsgs.length > 0) {
        const summary = await summarizeInsights(assistantMsgs.map((c) => c.content || '').join('\n\n'));
        timeline.push({
          date: assistantMsgs[0].created_at,
          content: `Insights: ${summary}`,
        });
      }

      // Sort timeline by date descending
      timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Persist cache
      await supabase
        .from('user_preferences')
        .update({ timeline, timeline_updated_at: new Date() })
        .eq('user_id', userId);
    }

    return NextResponse.json({
      profile: {
        topics: prefs?.topics ?? [],
        style: prefs?.style ?? 'concise',
        depth_level: prefs?.depth_level ?? 50,
        proactivity_level: prefs?.proactivity_level ?? 50,
        active_mode: prefs?.active_mode ?? 'analyst',
        sync_level,
        skills_map,
        bio: profile?.bio ?? '',
        timeline,
      },
    });
  } catch (error) {
    console.error('Profile GET Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// Summarize the assistant messages into 3 concise learnings
async function summarizeInsights(text: string): Promise<string> {
  try {
    const apiKey = process.env.TONGYI_API_KEY;
    if (!apiKey) return text.slice(0, 160);
    const client = new OpenAI({
      apiKey,
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    });
    const resp = await client.chat.completions.create({
      model: 'qwen-max',
      messages: [
        {
          role: 'system',
          content:
            'You are a concise learning summarizer. Extract 2-3 key learnings the user would have gained from the assistant replies. Return plain text, short bullet-like sentences separated by "; "',
        },
        { role: 'user', content: text },
      ],
    });
    const content = resp.choices[0].message.content;
    if (!content) return text.slice(0, 160);
    return content.replace(/\n+/g, ' ').trim();
  } catch (e) {
    console.error('summarizeInsights failed:', e);
    return text.slice(0, 160);
  }
}

// PUT: Update preferences (sliders / mode / topics / style)
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const {
      topics,
      style,
      depth_level,
      proactivity_level,
      active_mode,
      sync_level,
      skills_map,
      bio,
    } = body;

    const supabase = getServiceSupabase();

    // upsert user_profile bio
    if (bio !== undefined) {
      await supabase.from('user_profiles').upsert(
        { clerk_id: userId, id: userId, bio },
        { onConflict: 'clerk_id' }
      );
    }

    const { data, error } = await supabase
      .from('user_preferences')
      .upsert(
        {
          user_id: userId,
          topics: topics ?? undefined,
          style: style ?? undefined,
          depth_level,
          proactivity_level,
          active_mode,
          sync_level,
          skills_map,
          updated_at: new Date(),
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (error) {
      console.error('Profile PUT Error:', error);
      return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
    }

    return NextResponse.json({ profile: data });
  } catch (error) {
    console.error('Profile PUT Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST: Trigger analysis and store results
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Run analysis
    const result = await analyzeUserProfile(userId);

    if (!result) {
        return NextResponse.json({ message: 'Not enough data to analyze yet.' });
    }

    const supabase = getServiceSupabase();

    // Persist analysis into preferences
    await supabase.from('user_preferences').upsert(
      {
        user_id: userId,
        topics: result.topics ?? [],
        style: result.style ?? 'concise',
        updated_at: new Date(),
      },
      { onConflict: 'user_id' }
    );

    return NextResponse.json({ profile: result });
  } catch (error) {
    console.error('Profile POST Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

