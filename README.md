Title : Repo File-Tree Tour Guide — a lightweight web app that turns any public GitHub repository's top-level files and folders into a plain-English beginner tour.

What It Does & How It Helps:
- Fetches top-level files/folders, repo metadata, and a cleaned README preview from the public GitHub API.
- Explains common files and folders in plain English using a built-in dictionary and highlights "Start here" entries first.
- Includes clickable sample repos and clear error messages for invalid URLs, missing/empty repos, or GitHub rate limits.
- (Optional AI Bonus) Uses an OpenRouter-backed endpoint (POST /api/tour) to generate a 1–2 sentence overview, top 3 files to read first, and one safe first action.

-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## Screenshots

### 1. Home Page & Repository Lookup
![Home page and repository lookup](Screenshots/1.png)

### 2. Repository Overview & README Preview
![Repository overview and README preview](Screenshots/2.png)

### 3. AI Beginner Tour
![AI Beginner Tour card](Screenshots/3.png)

### 4. AI Tour Results & Top-Level File Tree
![AI tour results and top-level files and folders](Screenshots/4.png)

-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## Run Locally

### Prerequisites
- Python 3.10 or newer
- Git
- An internet connection (to query the public GitHub API)

### Setup & Launch
1. **Clone the repository and enter the folder:**
   ```bash
   git clone [https://github.com/rashadibrahimk/sosc-challenge-2.git](https://github.com/rashadibrahimk/sosc-challenge-2.git)
   cd sosc-challenge-2
   ```

2. **Create and activate a virtual environment:**
   ```bash
   python -m venv venv
   ```
   Activate it based on your terminal:
   - **Windows (Git Bash):**
     ```bash
     source venv/Scripts/activate
     ```
   - **Windows (PowerShell):**
     ```powershell
     venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux:**
     ```bash
     source venv/bin/activate
     ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the app:**
   ```bash
   python app.py
   ```

5. Open `http://127.0.0.1:5000` in your browser and paste any public GitHub repository URL (or click one of the sample repository buttons).

-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## Optional AI Beginner Tour Setup

The core Repo File-Tree Tour Guide works **without any API key**. If `AI_API_KEY` is not configured, the **Generate Beginner Tour (AI)** button stays disabled and the rest of the app runs normally.

To enable the optional AI tour:

1. **Create a free API key** at [OpenRouter](https://openrouter.ai).
2. **Copy `.env.example` to `.env`** in the project root:
   - **Git Bash / macOS / Linux:**
     ```bash
     cp .env.example .env
     ```
   - **PowerShell:**
     ```powershell
     Copy-Item .env.example .env
     ```
3. **Open `.env` and add your key** (no quotes or spaces around `=`):
   ```env
   AI_API_KEY=your_openrouter_api_key_here
   AI_MODEL=openrouter/free
   AI_API_BASE_URL=[https://openrouter.ai/api/v1](https://openrouter.ai/api/v1)
   # Optional: raises GitHub API rate limits
   # GITHUB_TOKEN=your_github_token_here
   ```
4. **Restart the Flask server** (`Ctrl + C`, then `python app.py`) so it reloads `.env`.
5. **Verify configuration:** Visit `http://127.0.0.1:5000/api/config` — it should return `{"ai_enabled": true}` without exposing your key.

> **Security note:** Never commit `.env` or paste your API key into code. `.env` is already listed in `.gitignore`.

-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

