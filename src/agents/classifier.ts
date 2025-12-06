import OpenAI from 'openai';
import { RawData, ClassifiedData, Category } from './types';

export class ClassifierAgent {
  private client: OpenAI;

  constructor() {
    // Using Tongyi via OpenAI compatible endpoint if available, 
    // or Standard OpenAI SDK initialized with Tongyi Key and Base URL
    const apiKey = process.env.TONGYI_API_KEY;
    
    if (!apiKey) {
      console.warn("TONGYI_API_KEY is missing. Classifier will fail.");
    }

    this.client = new OpenAI({
      apiKey: apiKey,
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1", // Tongyi OpenAI-compatible endpoint
    });
  }

  async classify(data: RawData[]): Promise<ClassifiedData[]> {
    if (data.length === 0) return [];

    console.log(`ClassifierAgent: Analyzing ${data.length} items in chunks (CRITIC MODE)...`);
    
    // Process in chunks of 5 to avoid token limits and timeouts
    const CHUNK_SIZE = 5;
    const chunks = [];
    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        chunks.push(data.slice(i, i + CHUNK_SIZE));
    }

    const results: ClassifiedData[] = [];

    // Process sequentially (or with limited concurrency) to respect rate limits
    for (const chunk of chunks) {
        const chunkResult = await this.processChunk(chunk, results.length); // pass global offset index
        results.push(...chunkResult);
    }

    return results;
  }

  private async processChunk(chunk: RawData[], globalIndexOffset: number): Promise<ClassifiedData[]> {
    // Prepare batch prompt for this chunk
    const itemsText = chunk.map((item, index) => 
      `${globalIndexOffset + index}. Title: ${item.title}\nSource: ${item.source}\nSummary: ${item.summary}\n`
    ).join('\n');

    const prompt = `
    <system_role>
    You are a Senior Tech VC & Skeptic Analyst. Your job is NOT to summarize news, but to be CRITICAL and find the "Real Value" or "Real Hype".
    </system_role>

    <categories>
    1. Giant: News about Big Tech (Google, Microsoft, OpenAI, Apple, Meta, NVIDIA).
    2. Research: Academic papers, Arxiv, DeepMind research, new algorithms.
    3. Industry: General tech market news, regulations, analysis.
    4. Startup: New companies, funding rounds, product launches from smaller players.
    5. Breakthrough: Major scientific discoveries, hard tech breakthroughs (Nuclear Fusion, Quantum).
    </categories>

    <instructions>
    1. For each item in <news_items>, assign exactly ONE category.
    2. Extract 2-3 concise, relevant tags (e.g., "LLM", "Robotics", "Semiconductors").
    3. **Generate a "Skeptical Insight" (one sentence, aggressive & sharp):**
       - DO NOT repeat the news.
       - Ask: "Why is this actually important?" or "Why is this just PR bullshit?"
       - Focus on: Commercial Viability, Hidden Costs, Strategic Blocks, or True Innovation.
       - Format: "Verdict: [Sharp Conclusion] -> [Why it matters/fails]"
    4. Return the result strictly as a JSON array.
    </instructions>

    <examples>
    Item: "Google announces Gemini 1.5 Pro with 1M context"
    Insight: "Verdict: Catch-up Move -> High context is great, but inference cost will kill consumer adoption unless pricing drops 90%."

    Item: "Rabbit R1 launches new AI device"
    Insight: "Verdict: Likely Vaporware -> App-less interaction is the future, but bespoke hardware is a dead end vs. iOS integration."

    Item: "Nvidia releases Blackwell GPU"
    Insight: "Verdict: Moat Widening -> While AMD catches up on raw FLOPs, Nvidia's CUDA ecosystem lock-in just got 2 years deeper."
    </examples>

    <output_format>
    [
      { "index": 0, "category": "Giant", "tags": ["AI", "Cloud"], "insight": "..." }
    ]
    </output_format>

    <news_items>
    ${itemsText}
    </news_items>
    `;

    try {
      const response = await this.client.chat.completions.create({
        model: "qwen-max", // Upgraded to qwen-max
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const content = response.choices[0].message.content;
      if (!content) throw new Error("Empty response from LLM");

      // Parse JSON response
      let result: any;
      try {
          result = JSON.parse(content);
          // Handle case where model wraps array in a key like "items" or returns raw array
          if (result.items) result = result.items; 
          if (!Array.isArray(result) && result.classifications) result = result.classifications;
      } catch (e) {
          console.error("Failed to parse LLM JSON:", content);
          return this.fallbackClassify(chunk);
      }

      // Merge classification with original data
      return chunk.map((item, index) => {
        const originalIndex = globalIndexOffset + index;
        const classification = result.find((r: any) => r.index === originalIndex);
        return {
          ...item,
          category: classification ? classification.category : this.simpleRuleClassify(item),
          tags: classification ? classification.tags : [],
          insight: classification ? classification.insight : "No insight generated.",
          confidence: 0.9
        };
      });

    } catch (error) {
      console.error("Classification failed for chunk:", error);
      return this.fallbackClassify(chunk);
    }
  }

  private fallbackClassify(data: RawData[]): ClassifiedData[] {
    return data.map(item => ({
      ...item,
      category: this.simpleRuleClassify(item),
      tags: ['Tech'],
      confidence: 0.5
    }));
  }

  private simpleRuleClassify(item: RawData): Category {
    const title = item.title;
    if (title.includes('Google') || title.includes('OpenAI') || title.includes('Microsoft') || title.includes('Apple')) return 'Giant';
    if (title.includes('Research') || title.includes('Paper') || title.includes('DeepMind')) return 'Research';
    return 'Industry';
  }
}
