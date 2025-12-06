import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getLatestBriefing } from "@/services/briefingService"; // Changed from cache.ts
import { auth } from '@clerk/nextjs/server';
import { getServiceSupabase } from '@/lib/supabaseAdmin';

// Initialize OpenAI client (using Tongyi/Qwen)
const client = new OpenAI({
  apiKey: process.env.TONGYI_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    const { messages, model, enable_search, enable_thinking, sessionId } = await req.json();
    
    // Determine actual model ID
    // Updated Safe-list based on latest Aliyun Bailian supported models
    const allowedModels = [
        'qwen-max', 'qwen-plus', 'qwen-turbo', 'qwen-long', 'qwq-plus',
        'deepseek-r1', 'deepseek-v3', 'deepseek-r1-distill-qwen-32b',
        'deepseek-v3.2' // Added v3.2
    ];
    
    let targetModel = "qwen-max"; // Default
    if (model && allowedModels.includes(model)) {
        targetModel = model;
    }

    // 0. Persist User Message (if sessionId provided and user is logged in)
    // We assume the last message in 'messages' is the new one from the user.
    const supabase = getServiceSupabase();
    if (userId && sessionId && messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        if (lastMessage.role === 'user') {
             await supabase.from('chat_history').insert({
                 session_id: sessionId,
                 user_id: userId,
                 role: 'user',
                 content: lastMessage.content
             });
             
             // Generate Title if this is the first message in the session
             // (Simple heuristic: if we have exactly 1 message, or check DB)
             // For robustness, we can check if it's the 1st message being saved.
             if (messages.length === 1) {
                 // Async fire-and-forget title generation to not block response
                 (async () => {
                     try {
                        const titleRes = await client.chat.completions.create({
                            model: 'qwen-turbo',
                            messages: [{ role: 'user', content: `Generate a concise 3-5 word title for this question: "${lastMessage.content}"` }]
                        });
                        const title = titleRes.choices[0].message.content?.replace(/["\n]/g, '').trim() || 'New Chat';
                        await supabase.from('chat_sessions').update({ title }).eq('id', sessionId);
                     } catch (e) {
                         console.error('Title generation failed', e);
                     }
                 })();
             }
        }
    }

    // 1. Get Context from DB Service (instead of file cache)
    const briefing = await getLatestBriefing();

    // 1.5 Fetch User Profile (Personality)
    let userProfilePrompt = "";
    if (userId) {
        const { data: profile } = await supabase
            .from('user_preferences')
            .select('topics, style')
            .eq('user_id', userId)
            .single();
        
        if (profile) {
            userProfilePrompt = `
            <user_persona>
                <interests>${Array.isArray(profile.topics) ? profile.topics.join(', ') : 'Tech'}</interests>
                <style>${profile.style}</style>
                <adaptation_guide>
                - If style is "technical": Use precise terminology, code snippets (if applicable), and deeper architectural explanations.
                - If style is "concise": Be direct, bullet-pointed, and avoid fluff.
                - If style is "detailed": Provide comprehensive context, background, and future implications.
                - If style is "casual": Use a friendly, conversational tone, analogies, and less jargon.
                </adaptation_guide>
            </user_persona>
            `;
        }
    }
    
    if (!briefing) {
        return NextResponse.json({ 
            role: 'assistant', 
            content: "I haven't analyzed today's news yet. Please visit the home page to generate the Daily Briefing first." 
        });
    }

    // 2. Construct Context String
    const context = `
    TODAY'S DATE: ${briefing.date}
    DAILY TOPIC: ${briefing.dailyTopic}

    BIG TECH MOVES:
    ${briefing.giants.map(g => `- ${g.title}: ${g.summary}`).join('\n')}

    RESEARCH FRONTIER:
    ${briefing.research.map(r => `- ${r.title}: ${r.summary}`).join('\n')}

    TRENDS:
    ${briefing.trends.map(t => `- ${t.name}: ${t.description}`).join('\n')}

    OPPORTUNITIES:
    ${briefing.opportunities.map(o => `- ${o.sector}: ${o.description}`).join('\n')}
    `;

    // 3. Call LLM
    // @ts-ignore: enable_search and enable_thinking are vendor-specific extensions
    const completion = await client.chat.completions.create({
      model: targetModel,
      // @ts-ignore
      enable_search: enable_search || false,
      // @ts-ignore: Only effective for specific models like deepseek-v3.2
      enable_thinking: enable_thinking || undefined, 
      messages: [
        { 
            role: "system", 
            content: `
            <system_role>
            You are an expert Tech Intelligence Analyst. Your goal is to provide insightful, accurate, and professional answers based on the provided context.
            </system_role>

            <instructions>
            1. Use the provided <context> to answer the user's question.
            2. If the answer is not in the context, state that you don't have that information based on today's briefing.
            3. Be concise but insightful. Focus on the "so what" (implications).
            4. Adapt your tone and style according to the <user_persona> if provided.
            </instructions>

            ${userProfilePrompt}
            
            <context>
            ${context}
            </context>
            `
        },
        ...messages
      ],
    });

    // Extract reasoning content if available (DeepSeek R1 feature)
    // Note: The OpenAI SDK types might not have 'reasoning_content' yet, so we cast to any or check strictly.
    // Aliyun/DeepSeek returns it in message.reasoning_content or choice.message.reasoning_content
    const message = completion.choices[0].message;
    const content = message.content;
    // @ts-ignore
    const reasoning_content = message.reasoning_content || null;

    // 4. Persist Assistant Message
    if (userId && sessionId && content) {
        await supabase.from('chat_history').insert({
            session_id: sessionId,
            user_id: userId,
            role: 'assistant',
            content: content
        });
        
        // Update session timestamp
        await supabase.from('chat_sessions').update({ updated_at: new Date() }).eq('id', sessionId);

        // Generate a meaningful title if missing or default
        const titleCandidate = (content || '').replace(/\s+/g, ' ').slice(0, 60) || 'New Chat';
        await supabase.from('chat_sessions')
          .update({ title: titleCandidate })
          .eq('id', sessionId)
          .or('title.is.null,title.eq.New Chat,title.eq.');
    }

    return NextResponse.json({ 
        role: 'assistant', 
        content: content,
        reasoning_content: reasoning_content 
    });

  } catch (error) {
    console.error('Chat API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
