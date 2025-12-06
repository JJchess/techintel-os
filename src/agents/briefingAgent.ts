import OpenAI from 'openai';
import { ClassifiedData, Trend, Opportunity, Briefing } from './types';

export class BriefingAgent {
  private client: OpenAI;

  constructor() {
    const apiKey = process.env.TONGYI_API_KEY;
    if (!apiKey) {
      console.warn("TONGYI_API_KEY is missing. BriefingAgent will use mock data.");
    }

    this.client = new OpenAI({
      apiKey: apiKey,
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    });
  }

  async generateBriefing(
    classifiedData: ClassifiedData[], 
    trends: Trend[]
  ): Promise<Briefing> {
    const giants = classifiedData.filter(d => d.category === 'Giant');
    const research = classifiedData.filter(d => d.category === 'Research');

    // Use LLM to generate Daily Topic and Opportunities
    let dailyTopic = "Tech Intelligence Overview";
    let opportunities: Opportunity[] = this.getMockOpportunities();

    if (process.env.TONGYI_API_KEY && classifiedData.length > 0) {
        try {
            console.log("BriefingAgent: Generating insights (SYNTHESIS MODE)...");
            const summary = await this.generateInsights(classifiedData, trends);
            dailyTopic = summary.dailyTopic;
            if (summary.opportunities.length > 0) {
                opportunities = summary.opportunities;
            }
        } catch (error) {
            console.error("BriefingAgent failed:", error);
        }
    }

    return {
      date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      giants,
      research,
      trends,
      opportunities,
      dailyTopic
    };
  }

  private async generateInsights(data: ClassifiedData[], trends: Trend[]): Promise<{ dailyTopic: string, opportunities: Opportunity[] }> {
      const trendsText = trends.map(t => t.name).join(', ');
      const titlesText = data.slice(0, 20).map(d => d.title).join('\n'); // Increased context window

      const prompt = `
      <system_role>
      You are a Strategic Tech Intelligence Director. Your goal is to synthesize fragmented news into a COHERENT NARRATIVE and actionable BUSINESS INTELLIGENCE.
      </system_role>

      <instructions>
      1. **Contextual Synthesis (Daily Topic)**:
         - Identify the single most critical shift today.
         - CONNECT THE DOTS: Don't just look at one news item. Look for a pattern across items.
         - Format: "The Shift: [Core Event] -> [Deep Strategic Implication]"
      
      2. **Micro-Idea Generation (Opportunities)**:
         - DO NOT generate vague "AI x Sector" ideas.
         - Generate **Specific, Tangible Product Concepts**.
         - Define: "What is it?" (Product Form) and "Who is it for?" (Target).
         - Explanation must explain the "Why Now" (Technical Enabler).
      
      3. Return the result strictly as a JSON object.
      </instructions>

      <examples>
      Headline: "Meta releases Llama 3 -> Open Source finally matches GPT-4, destroying the moat of mid-tier API wrappers."
      
      Opportunity 1:
      Sector: "Local-First Legal AI"
      Description: "Product: A desktop app for lawyers that runs Llama-3 locally to analyze confidential contracts without data leaving the device. Enabler: New 8B model quantization."
      
      Opportunity 2:
      Sector: "Real-time Voice Commerce"
      Description: "Product: A Shopify plugin for voice-based shopping agents with <500ms latency. Enabler: Groq hardware + Vercel AI SDK."
      </examples>

      <output_format>
      {
        "dailyTopic": "The Shift: ... -> ...",
        "opportunities": [
            {
                "sector": "Specific Product Concept Name",
                "description": "Product: [What] for [Who]. Enabler: [Why Now].",
                "score": 85,
                "timeWindow": "Now"
            }
        ]
      }
      </output_format>

      <input_data>
        <news>
        ${titlesText}
        </news>

        <trends>
        ${trendsText}
        </trends>
      </input_data>
      `;

      const response = await this.client.chat.completions.create({
        model: "qwen-max", 
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const content = response.choices[0].message.content;
      if (!content) throw new Error("Empty response");
      
      const result = JSON.parse(content);
      
      let opportunities = [];
      if (Array.isArray(result.opportunities)) {
          opportunities = result.opportunities;
      } else if (result.opportunity) {
          opportunities = [result.opportunity];
      } else {
          opportunities = this.getMockOpportunities();
      }
      
      return {
          dailyTopic: result.dailyTopic || "Global Tech Update",
          opportunities: opportunities
      };
  }

  private getMockOpportunities(): Opportunity[] {
      return [
        {
            sector: "Local-First Legal AI (Mock)",
            description: "Product: Desktop app for contract analysis. Enabler: Llama-3 8B local inference.",
            score: 85,
            timeWindow: "Now"
        },
        {
            sector: "Real-time Voice Commerce (Mock)",
            description: "Product: Shopify voice plugin. Enabler: Groq latency < 500ms.",
            score: 90,
            timeWindow: "1-2 years"
        },
        {
            sector: "Generative UI Builder (Mock)",
            description: "Product: Text-to-Component IDE. Enabler: Vercel v0 capabilities.",
            score: 80,
            timeWindow: "6 months"
        }
      ];
  }
}
