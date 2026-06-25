# Eminence Strategy: Digital Reputation Intelligence

![Dashboard Preview](dashboard/assets/screenshot.png)

A full-stack, data-driven reputation intelligence dashboard built to analyze and visualize digital mentions of ICICI Prudential AMC. This project demonstrates an end-to-end pipeline covering data ingestion, Large Language Model (LLM) classification, and interactive data visualization.

## 🚀 Overview

The goal of this project is to analyze raw digital mentions (news articles, tweets, forums) and classify them into a predefined taxonomy of **Reputation Drivers** and **Sub-Parameters** while determining the overall **Sentiment**. The resulting data is then surfaced in a sleek, executive-level dashboard for easy exploration and insight discovery.

## 🛠️ Methodology & Tech Stack

### 1. Data Processing & Classification (Python)
- **Data Ingestion:** Raw mentions are ingested via pandas from an Excel dataset (`Dataset.xlsx`).
- **Hybrid Classification Engine:**
  - **LLM-Powered Analysis:** We utilized the **Mistral 7B (Mistral-Large-Latest)** model via the official Mistral API. The LLM was prompted using a structured JSON-mode output to classify each mention against a strict taxonomy.
  - **Rule-Based Fallback:** To ensure 100% data coverage and handle strict API rate limits (Free Tier 429 errors), a robust fallback regex/keyword matching system was implemented to classify records that the API could not process in time.
  - **ETL Pipeline:** The pipeline (`notebook.ipynb`) cleans the text, runs the classification engine with rate-limit handling (sleep buffers and exponential backoff), and exports the structured data to a clean JSON artifact (`processed_data.json`).

### 2. Dashboard & Visualization (HTML/CSS/JS)
- **Architecture:** A lightweight, dependency-free static dashboard (Vanilla HTML, CSS, JavaScript). No heavy backend frameworks were used to ensure maximum portability and speed.
- **Visuals & Theming:** Custom CSS featuring a premium "Dark & Eminence Red" glassmorphism aesthetic to align with corporate branding.
- **Data Visualization:** Built with **Chart.js** for responsive, interactive doughnut and horizontal bar charts.
- **Dynamic Features:**
  - **Content Explorer:** Real-time search and multi-level filtering (Driver -> Sub-Parameter -> Sentiment).
  - **Algorithmic Insights:** A JavaScript engine that dynamically reads the dataset to calculate top positive/negative drivers and aggregate discussion themes.

## 📂 Project Structure

```
.
├── dashboard/
│   ├── index.html          # Main dashboard UI
│   ├── css/style.css       # Premium custom styling
│   ├── js/app.js           # Dashboard logic, filtering, and Chart.js integration
│   └── assets/             # Brand logos and images
├── output/
│   └── processed_data.json # The final classified dataset powering the dashboard
├── notebook.ipynb          # Python ETL and LLM classification pipeline
├── Dataset.xlsx            # Original raw mentions and taxonomy definition
└── requirements.txt        # Python dependencies for the pipeline
```

## ⚙️ How to Run Locally

### 1. Run the Classification Pipeline
The data processing pipeline must be run first to ingest raw data, query the LLM, and output the structured JSON file that powers the dashboard.

*(Note: For the ICICI Prudential AMC case study evaluation, the pipeline has already been run and the pre-computed `output/processed_data.json` is included in this repository. You can skip directly to Step 2 if you just want to view the dashboard).*

If you wish to process a new dataset or re-run the classification:
1. Ensure you have Python installed.
2. Install dependencies: `pip install -r requirements.txt`
3. Add your Mistral API key to a `.env` file: `MISTRAL_API_KEY=your_key_here`
4. Execute all cells in `notebook.ipynb`. 
5. The pipeline will automatically generate a new `output/processed_data.json` file.

### 2. Run the Dashboard
Once the `processed_data.json` is generated (or using the pre-computed file), you can view the interactive dashboard.

Since the dashboard fetches the JSON data via AJAX/Fetch API, it must be served over a local web server (opening the HTML file directly in the browser will cause CORS errors).

Open a terminal in the root directory and run:
```bash
python -m http.server 8000
```
Then navigate to `http://localhost:8000/dashboard/` in your browser.

## ⚠️ Limitations & Assumptions
- **Context Length:** Some original articles may be truncated depending on the context window of the LLM.
- **API Constraints:** Due to Free Tier API rate limits (1 request per second), the classification pipeline incorporates deliberate sleep delays. Processing large datasets takes time.
- **Static Hosting:** The dashboard relies on a static JSON file exported by the pipeline, meaning real-time streaming data ingestion is not supported in this version.
