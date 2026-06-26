# Data Collection & Scalability Approach

**Project:** Digital Reputation Intelligence System
**Prepared for:** Eminence Strategy – AI & Data Solutions Specialist Assignment

---

## 1. Data Collection Approach
To build a reliable daily pipeline, I would move away from manual exports and rely heavily on scheduled API integrations and focused web scraping, orchestrated by a workflow manager like Apache Airflow or AWS EventBridge.

*   **X (Twitter):** Scraping Twitter has become notoriously unstable. For an enterprise solution, we must use the **official X API (v2)**. We would set up a daily job to pull tweets matching specific queries (e.g., "ICICI Prudential", "ICICI AMC") focusing on high-engagement accounts to manage API costs.
*   **Reddit:** We can use **PRAW (Python Reddit API Wrapper)** to hit the Reddit API. The focus would be on scraping specific financial subreddits (e.g., `r/IndiaInvestments`, `r/IndianStockMarket`) and running global keyword searches across the platform for brand mentions.
*   **News Websites:** News doesn't require expensive APIs. We would first target the **RSS feeds** of major financial publishers (Moneycontrol, Economic Times, Mint). For sites without RSS, we would use a Python scraper (BeautifulSoup + Scrapy) targeting specific CSS selectors. We can also integrate a service like NewsAPI as a safety net to catch syndicated PR mentions.

## 2. Storage Approach
A robust pipeline requires separating raw data from the processed dashboard data so we can always replay our models if logic changes.

*   **Raw Data Layer (Data Lake):** All incoming daily data (raw JSON from Twitter/Reddit, raw HTML text from News) is dumped directly into an object store like **Amazon S3**. This acts as our immutable source of truth.
*   **Processed Data Layer (Database):** Once the data runs through the cleaning and LLM classification pipeline, the structured output (Driver, Sub-parameter, Sentiment) is written to a relational database like **PostgreSQL** or a data warehouse like **Google BigQuery**. This is what the dashboard will actually query.

## 3. Handling Duplicates and Data Quality
Garbage in, garbage out. The ingest layer must aggressively filter noise before we spend money running it through an LLM.

*   **Deduplication:** 
    *   *Exact matches:* We will maintain a unique constraint in our database based on the source ID (e.g., Tweet ID or Reddit Post ID). 
    *   *Fuzzy matches (Syndicated News):* News agencies often publish the exact same article across 5 different websites. We can generate a text hash (like MinHash or Simhash) for the article body. If two articles are 95% similar, we group them as one mention but record both URLs.
*   **Data Quality Checks:**
    *   Drop posts under 5 words (usually spam or lack context).
    *   Use a lightweight language detection library (`langdetect`) to drop non-English/non-target languages.
    *   Maintain a blocklist of known bot accounts or promotional spam handles on Twitter.

## 4. Scalability Considerations
As the brand grows, or during a PR crisis, the volume of mentions could spike from 500 a day to 50,000 a day. The system must scale horizontally.

*   **Decoupled Architecture:** The scraper, the LLM classifier, and the database writer should not be one giant script. I would use a message queue (like **RabbitMQ** or **AWS SQS**). Scrapers push raw text to the queue; classification workers pull from the queue.
*   **Horizontal Scaling:** By containerizing the Python classification script with Docker, we can use Kubernetes or AWS ECS to automatically spin up 10 extra classification workers if the queue gets too long during a news spike.

## 5. Key Limitations and Trade-offs
*   **API Costs vs. Reliability on X (Twitter):** The biggest trade-off right now is Twitter data. The Enterprise API is extremely expensive, but free/scraper alternatives break constantly due to platform updates. We have to explicitly budget for API access or accept that Twitter data might have blind spots.
*   **LLM Latency & Cost at Scale:** Calling a heavy model like Mistral 7B or GPT-4 for 10,000 daily mentions will get expensive and slow. *Trade-off:* We may need to train a smaller, much faster local model (like a fine-tuned BERT or RoBERTa) to handle the bulk of the sentiment and driver classification, only routing the highly ambiguous or complex mentions to the expensive LLM.
*   **Historical Limits:** Most standard APIs only let you pull data from the last 7 to 30 days. Setting this pipeline up means we capture data moving forward, but pulling a 5-year historical backtest would require purchasing expensive enterprise data archives.
