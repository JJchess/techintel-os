import { getServiceSupabase } from '@/lib/supabaseAdmin';
import { CrawlerAgent } from "@/agents/crawler";
import { ClassifierAgent } from "@/agents/classifier";
import { TrendEngine } from "@/agents/trendEngine";
import { BriefingAgent } from "@/agents/briefingAgent";
import { Briefing } from "@/agents/types";

// Singleton agents
const crawler = new CrawlerAgent();
const classifier = new ClassifierAgent();
const trendEngine = new TrendEngine();
const briefingAgent = new BriefingAgent();

export async function getLatestBriefing(): Promise<Briefing | null> {
  const supabase = getServiceSupabase();
  
  console.log(`[BriefingService] Fetching most recent briefing...`);

  // Always get the most recent briefing, regardless of date.
  const { data, error } = await supabase
    .from('daily_briefings')
    .select('data')
    .order('date', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error(`[BriefingService] Error fetching briefing:`, error);
    return null;
  }

  if (data?.data) {
    console.log(`[BriefingService] Success. Found briefing.`);
    return data.data as Briefing;
  }

  console.log(`[BriefingService] No briefing found in DB.`);
  return null;
}

export async function generateAndSaveBriefing(force = false): Promise<Briefing> {
  const supabase = getServiceSupabase();
  const today = new Date().toISOString().split('T')[0];

  // 0. Check if today's briefing already exists (unless forced)
  if (!force) {
    console.log(`[BriefingService] Checking for existing briefing for ${today}...`);
    const { data: existing } = await supabase
        .from('daily_briefings')
        .select('data')
        .eq('date', today)
        .maybeSingle();
    
    if (existing?.data) {
        console.log(`[BriefingService] Briefing for ${today} already exists. Skipping generation.`);
        return existing.data as Briefing;
    }
  }

  console.log("Starting Briefing Generation Pipeline...");
  
  // 1. Crawl
  const rawData = await crawler.fetchAll();
  
  // 2. Classify & Insight
  const classifiedData = await classifier.classify(rawData);
  
  // 3. Trend Analysis
  const trends = await trendEngine.analyze(classifiedData);
  
  // 4. Generate Briefing
  const briefing = await briefingAgent.generateBriefing(classifiedData, trends);
  
  // 5. Save to DB
  console.log(`[BriefingService] Saving briefing to DB for date: ${today}`);

  const { error } = await supabase
    .from('daily_briefings')
    .upsert({ 
        date: today, 
        data: briefing as any, 
        updated_at: new Date() 
    }, { onConflict: 'date' });

  if (error) {
      console.error("Failed to save briefing to DB:", error);
  } else {
      console.log("Briefing saved to DB successfully for date:", today);
  }

  return briefing;
}
