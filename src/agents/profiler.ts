import OpenAI from 'openai';
import { getServiceSupabase } from '@/lib/supabaseAdmin';

const client = new OpenAI({
  apiKey: process.env.TONGYI_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

export interface UserProfileAnalysis {
  topics: string[];
  style: 'concise' | 'detailed' | 'technical' | 'casual';
  bio: string; // A one-sentence summary of the user
}

export async function analyzeUserProfile(userId: string): Promise<UserProfileAnalysis | null> {
  const supabase = getServiceSupabase();

  try {
    // 1. Gather Context (Last 30 messages + Last 15 memories)
    const { data: chats } = await supabase
        .from('chat_history')
        .select('role, content')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30);

    const { data: memories } = await supabase
        .from('memories')
        .select('content, category')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(15);

    if ((!chats || chats.length === 0) && (!memories || memories.length === 0)) {
        return null; // Not enough data
    }

    // Prepare prompt data
    const chatText = chats?.reverse().map(c => `${c.role}: ${c.content}`).join('\n') || "";
    const memoryText = memories?.map(m => `[Saved ${m.category}]: ${m.content}`).join('\n') || "";

    // 2. Call LLM
    const response = await client.chat.completions.create({
        model: 'qwen-max',
        messages: [
            {
                role: 'system',
                content: `
                <system_role>
                You are an expert User Profiler. Your task is to analyze the User Interaction History to build a comprehensive User Persona.
                </system_role>

                <instructions>
                1. Analyze the <chat_history> and <saved_memories> to identify the user's core interests and communication style.
                2. Extract 3-5 specific technical or industry topics (e.g., "AI Agents", "React", "Quant Trading").
                3. Determine the preferred communication style (concise, detailed, technical, or casual).
                4. Synthesize a 1-sentence bio describing the user.
                5. Return the result strictly as a JSON object.
                </instructions>

                <output_format>
                {
                    "topics": ["Topic1", "Topic2", "Topic3"], 
                    "style": "technical", 
                    "bio": "Description..."
                }
                </output_format>
                `
            },
            {
                role: 'user',
                content: `
                <chat_history>
                ${chatText}
                </chat_history>

                <saved_memories>
                ${memoryText}
                </saved_memories>
                `
            }
        ],
        response_format: { type: 'json_object' }
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    // 3. Update Database
    // Ensure user_preferences row exists
    const { error: upsertError } = await supabase
        .from('user_preferences')
        .upsert({
            user_id: userId,
            topics: result.topics || [],
            style: result.style || 'concise',
            // We might want to store 'bio' in user_profiles or preferences. Let's put it in bio for now if we had it, 
            // but user_preferences schema we defined has 'topics', 'style'. 
            // Let's just update topics/style for now.
            updated_at: new Date()
        }, { onConflict: 'user_id' });

    if (upsertError) {
        console.error("Failed to update user_preferences", upsertError);
    }

    return result as UserProfileAnalysis;

  } catch (error) {
    console.error('Profiler Agent Error:', error);
    return null;
  }
}

