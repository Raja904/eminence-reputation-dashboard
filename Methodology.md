# Methodology Document: Digital Reputation Intelligence

**Project:** ICICI Prudential AMC Digital Mentions Analysis
**Prepared for:** Eminence Strategy – AI & Data Solutions Specialist Assignment

---

## 1. Approach to Data Cleaning and Classification

The primary objective was to process raw digital mentions (news articles, tweets, forums) and systematically classify them into a predefined taxonomy comprising Reputation Drivers, Sub-Parameters, and Sentiment. To achieve this, a hybrid data processing pipeline was developed.

### Data Ingestion & Cleaning
1. **Extraction:** Raw data was ingested from the provided `Dataset.xlsx` file using the Pandas library in Python.
2. **Sanitization:** Text data was cleaned by stripping trailing/leading whitespaces, handling missing values (NaNs), and normalizing text encodings to ensure compatibility with downstream machine learning models.
3. **Structuring:** The data was structured into a list of dictionary records to facilitate batch processing and API payload construction.

### Hybrid Classification Strategy
To ensure 100% data coverage while leveraging advanced AI capabilities, a two-tiered classification approach was implemented:

**Tier 1: LLM-Powered Analysis (Mistral 7B)**
- The core classification engine utilizes a Large Language Model (Mistral-Large-Latest via the official Mistral API).
- **Prompt Engineering:** A strict system prompt was engineered to force the LLM to return data in a structured `json_object` format. The prompt explicitly defined the taxonomy (e.g., mapping "User Experience" strictly to "Product & Service Quality" or "Customer Service") to prevent hallucination.
- **Sentiment Analysis:** The LLM was instructed to evaluate the contextual tone of the mention to assign a Sentiment (Positive, Neutral, Negative).

**Tier 2: Rule-Based Fallback Heuristics**
- Due to strict rate limits on the free-tier API (1 request per second resulting in `429 Too Many Requests` errors), an exponential backoff and sleep-delay mechanism was implemented.
- If the API timed out or failed to return a valid JSON structure, a regex-driven keyword fallback function was triggered. This function analyzed the text for specific keywords (e.g., "launch", "SIP", "return") to assign the most probable Reputation Driver and Sentiment, ensuring zero dropped records.

---

## 2. Tools, Models, and Frameworks Used

The solution was built focusing on modularity, speed, and zero reliance on heavy backend frameworks to ensure high portability.

### Data Engineering & AI
- **Python 3.x:** The core programming language for the ETL pipeline.
- **Pandas:** Used for robust data ingestion, manipulation, and cleaning of the original Excel dataset.
- **Mistral API (Mistral-Large-Latest):** Chosen for its excellent reasoning capabilities and native support for strict JSON-mode outputs, which is critical for programmatic data pipelines.
- **Jupyter Notebook (`notebook.ipynb`):** Utilized for iterative development, data exploration, and executing the classification pipeline.

### Front-End Dashboard Application
- **Vanilla HTML5, CSS3, JavaScript:** Used to build the dashboard. A dependency-free approach ensures the dashboard can run entirely in the browser without complex server setups.
- **Chart.js:** An open-source JavaScript charting library used to render the responsive, interactive Doughnut (Sentiment) and Horizontal Bar (Reputation Drivers) charts.
- **AJAX / Fetch API:** Used to dynamically ingest the pipeline's output (`processed_data.json`) into the DOM.

---

## 3. Key Assumptions

During the development of the classification pipeline and dashboard, the following assumptions were made:
1. **Taxonomy Rigidity:** It is assumed that the provided taxonomy (4 Reputation Drivers and their specific Sub-Parameters) is mutually exclusive and exhaustive for the scope of this assignment. Mentions that span multiple drivers were forced into the *primary* driver by the LLM.
2. **Context Window:** It is assumed that the provided snippets in the dataset contain sufficient context to determine sentiment accurately without needing the full source article.
3. **Target Audience:** The dashboard is designed assuming the end-user is a non-technical stakeholder (e.g., CEO, Consultant, or Brand Manager) who requires high-level algorithmic insights rather than raw data dumps.

---

## 4. Limitations of the Solution

While the solution is robust, there are recognized limitations based on the current architecture:

1. **API Rate Limiting Bottleneck:** The reliance on a free-tier LLM API introduces severe rate limitations (1 request per second). Processing large datasets (e.g., 10,000+ rows) requires significant time due to deliberate sleep buffers. Upgrading to a paid API tier would resolve this latency instantly.
2. **Static Data Ingestion:** Currently, the dashboard reads from a static JSON file exported by the Python script. It does not support real-time streaming of live Twitter or News API feeds. A backend server (e.g., FastAPI or Node.js) would be required to enable real-time dashboard updates.
3. **Context Truncation:** Very long articles may exceed the LLM's optimal context window, potentially causing the model to miss nuanced sentiment at the end of the text.
4. **Subjective Sentiment Bias:** Sentiment analysis inherently involves subjectivity. The LLM might classify a highly technical, neutral financial report as "Positive" if it contains words like "growth" or "launch," which may conflict with human interpretation. The rule-based fallback is also inherently rigid and lacks contextual understanding.
