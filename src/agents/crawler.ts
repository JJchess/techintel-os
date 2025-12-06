import Parser from 'rss-parser';
import { tavily } from '@tavily/core';
import { RawData } from './types';

type FeedSource = {
  name: string;
  url: string;
};

const FEEDS: FeedSource[] = [
  // Big Tech
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { name: 'OpenAI', url: 'https://openai.com/news/rss.xml' }, 
  { name: 'Google Blog', url: 'https://blog.google/rss/' },
  { name: 'Microsoft AI', url: 'https://blogs.microsoft.com/ai/feed/' },
  
  // Research & Science
  { name: 'ArXiv AI', url: 'https://rss.arxiv.org/rss/cs.AI' },
  { name: 'ArXiv LG', url: 'https://rss.arxiv.org/rss/cs.LG' }, // Machine Learning
  { name: 'MIT Tech Review', url: 'https://www.technologyreview.com/feed/' },
  { name: 'Nature', url: 'https://www.nature.com/nature.rss' },
  { name: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/top_news.xml' }
];

export class CrawlerAgent {
  private parser: Parser;
  private tavilyClient: any; 

  constructor() {
    this.parser = new Parser({
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
      },
      timeout: 8000, // Reduced timeout to 8s
    });

    const apiKey = process.env.TAVILY_API_KEY;
    if (apiKey) {
        this.tavilyClient = tavily({ apiKey });
    }
  }

  async fetchAll(): Promise<RawData[]> {
    console.log("CrawlerAgent: Starting fetch...");
    
    // 1. Parallel RSS Fetch
    const rssPromises = FEEDS.map(async (feed) => {
      try {
        console.log(`Fetching RSS: ${feed.name}...`);
        await new Promise(r => setTimeout(r, Math.random() * 1000)); // Random delay
        const parsed = await this.parser.parseURL(feed.url);
        
        // For ArXiv, summaries are often long, we might want to truncate or just take first few lines
        return parsed.items.slice(0, 4).map(item => ({
          title: item.title || 'Untitled',
          source: feed.name,
          summary: this.cleanSummary(item.contentSnippet || item.content || ''),
          url: item.link || '',
          timestamp: item.isoDate || item.pubDate || new Date().toISOString()
        }));
      } catch (error) {
        // Suppress intense error logs
        return [];
      }
    });

    // 2. Tavily Search (Trending Tech News)
    const searchPromise = this.searchWeb();

    const [rssResults, searchResults] = await Promise.all([
        Promise.all(rssPromises),
        searchPromise
    ]);

    const flatResults = [...rssResults.flat(), ...searchResults];
    
    console.log(`Total items fetched: ${flatResults.length}`);

    return flatResults.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  private cleanSummary(text: string): string {
    return text.replace(/<[^>]*>?/gm, '').substring(0, 200) + '...';
  }

  private async searchWeb(): Promise<RawData[]> {
    if (!this.tavilyClient) return [];

    try {
        console.log("Fetching Web: Tavily Search...");
        const response = await this.tavilyClient.search("latest breakthrough technology news research paper ai nature science", {
            search_depth: "basic",
            include_answer: false,
            max_results: 5,
            topic: "news",
            days: 2 
        });

        return response.results.map((item: any) => ({
            title: item.title,
            source: "Web Search", 
            summary: item.content,
            url: item.url,
            timestamp: item.published_date || new Date().toISOString()
        }));

    } catch (error) {
        return [];
    }
  }
}
