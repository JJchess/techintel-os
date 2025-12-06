import OpenAI from 'openai';
import { ClassifiedData, Trend } from './types';

export class TrendEngine {
  private client: OpenAI;

  constructor() {
    const apiKey = process.env.TONGYI_API_KEY;
    if (!apiKey) {
      console.warn("TONGYI_API_KEY is missing. TrendEngine will use mock data.");
    }

    this.client = new OpenAI({
      apiKey: apiKey,
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    });
  }

  async analyze(data: ClassifiedData[]): Promise<Trend[]> {
    if (!process.env.TONGYI_API_KEY || data.length === 0) {
        return this.getMockTrends();
    }

    console.log(`TrendEngine: Analyzing ${data.length} items for trends...`);

    const itemsText = data.map((item, index) => 
      `- ${item.title} (Category: ${item.category}, Tags: ${item.tags.join(', ')})`
    ).join('\n');

    const prompt = `
    <system_role>
    You are a Tech Trend Hunter. Your goal is to identify emerging technology trends from a list of news items.
    </system_role>

    <instructions>
    1. Analyze the <news_items> to find clusters of related topics.
    2. Identify 3-5 specific technology concepts (e.g., "Realtime AI", "Embodied Agents").
    3. For each trend, perform a "Chain of Thought" analysis (internal):
       - Why is this a trend? (Evidence in news)
       - How new is it? (Novelty Score)
       - How fast is it growing? (Growth Score)
    4. Estimate scores (0-100) and time window.
    5. **CRITICAL: When calculating growthScore and noveltyScore, utilize the provided news context aggressively.**
    6. Return the result strictly as a JSON array.
    </instructions>

    <scoring_guide>
    - Novelty Score: 100 = Brand new breakthrough; 50 = Mainstream adoption; 0 = Legacy.
    - Growth Score: Based on frequency in news + current industry hype.
    </scoring_guide>

    <output_format>
    [
      {
        "name": "Concept Name",
        "description": "Short definition.",
        "growthScore": 85,
        "noveltyScore": 90,
        "timeWindow": "6-12 months"
      }
    ]
    </output_format>

    <news_items>
    ${itemsText}
    </news_items>
    `;

    try {
        const response = await this.client.chat.completions.create({
            model: "qwen-max",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" }
        });

        const content = response.choices[0].message.content;
        if (!content) throw new Error("Empty response from TrendEngine");

        let trends: any[] = [];
        try {
            const parsed = JSON.parse(content);
            trends = Array.isArray(parsed) ? parsed : (parsed.trends || parsed.items || []);
        } catch (e) {
            console.error("Failed to parse TrendEngine JSON:", content);
            return this.getMockTrends();
        }

        // Validate and format trends
        return trends.slice(0, 5).map(t => ({
            name: t.name || "Unknown Trend",
            description: t.description || "",
            growthScore: t.growthScore || 50,
            noveltyScore: t.noveltyScore || 50, // Now using LLM value
            giantSignal: 0,
            practicality: 0,
            totalScore: Math.round(((t.growthScore || 50) + (t.noveltyScore || 50)) / 2), // Simple weighted average
            timeWindow: t.timeWindow || "Unknown",
            relatedConcepts: []
        }));

    } catch (error) {
        console.error("TrendEngine failed:", error);
        return this.getMockTrends();
    }
  }

  private getMockTrends(): Trend[] {
    return [
      {
        name: "Realtime AI (Mock)",
        description: "AI systems capable of sub-100ms response times for voice and video.",
        growthScore: 95,
        noveltyScore: 80,
        giantSignal: 90,
        practicality: 85,
        totalScore: 88,
        timeWindow: "3-6 months",
        relatedConcepts: ["Voice Mode", "Low Latency"]
      },
      {
        name: "Agentic Workflow (Mock)",
        description: "Systems where AI agents autonomously plan and execute multi-step tasks.",
        growthScore: 88,
        noveltyScore: 75,
        giantSignal: 85,
        practicality: 90,
        totalScore: 85,
        timeWindow: "6-12 months",
        relatedConcepts: ["AutoGPT", "Multi-Agent"]
      }
    ];
  }
}
