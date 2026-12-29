1. Which tool and which model did you use? Add the Hugging Face link of the model.
- OpenCode and DeepSeek V4.1 Flash 1214 Free
- Hugging Face Link for the Model (https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214)

2. Which prompt helped you the most, and why? Paste the prompt. 

I optimized my prompt a lot before giving it to the model because I wanted to get the accurate output while not losing tokens unnecessarily. And the prompt below to cover all the final checks for the smooth functioning of the tool was very important for the project to have the best output.

The Prompt:
"Step 3 (AI bonus tour) is tested and committed. Now let's do one final code audit and polish pass across the project (app.py, templates/index.html, static/style.css, static/app.js, static/fileDictionary.js, and .env.example).

Check for:
1. Unhandled edge cases: empty repos, repos with no README.md, trailing GitHub URL paths (like /tree/main or .git), and large root directories.
2. README preview polish: strip raw HTML tags (like <div align="center"> or <img ...>) from the README excerpt on the backend so beginners see clean plain text instead of raw HTML markup, while still rendering strictly via textContent on the frontend.
3. Security and hygiene: verify zero raw innerHTML usage, no leaked keys or secrets, safe http/https-only external links, and clean behavior when AI_API_KEY is unset.

First list the exact issues you find, then fix only real issues with minimal, easy-to-explain edits.

Strict rules:
- Do NOT read, print, or modify .env, README.md, or AI-LOG.md. "

3. When was the AI wrong? How did you find out, and what did you do?
DeepSeek initially suggested an outdated OpenRouter model ID, and I noticed it during the planning phase initially, so the solution was to just integrate the OpenRouter API key and it actively routes itself to active free models if the model previously exists was not available


4. Which important decision did you make yourself, and why?
I didn't want to complicate it for myself, as I consider myself not skill enough to do better projects yet. Whatever I've done or executed, is just based on, Research and understanding things on-spot, either using AI or some random video I watched sometime back, so the important decision was to keep the project very simple.