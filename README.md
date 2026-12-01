# 🎙️ MeetAI — Meeting Intelligence & Action Tracker

Turn a messy meeting recording into a clear summary, a list of decisions, action items with owners, and a ready-to-send follow-up email — in one click.

MeetAI is a full-stack web app. You record a meeting in your browser (or upload an audio file), the backend transcribes it with **Whisper large-v3**, and **Llama 3.3 70B** converts the transcript into structured, validated JSON that the React UI renders as clean, copyable cards.

<!-- Add a screenshot or GIF here once you have one:
![MeetAI demo](docs/demo.gif)
-->

---

## ✨ Features

- **Live recording** in the browser using the `MediaRecorder` API, with a running timer
- **Drag-and-drop or browse** to upload existing audio files
- **Speech-to-text** with Groq-hosted `whisper-large-v3`
- **Structured analysis** with `llama-3.3-70b-versatile` in JSON mode, returning:
  - 📝 Meeting summary
  - ✅ Decisions made
  - 📋 Action items with task and owner (falls back to "Unassigned")
  - ✉️ Professional follow-up email draft
  - 📄 Full transcript
- **One-click copy** on every result card
- **Clear loading and error states** (mic permission denied, no speech detected, API failures)
- **Stateless processing**: uploaded audio is saved to a temp file only for the request and deleted afterwards

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 (CDN + in-browser Babel), vanilla CSS, Lucide icons |
| Backend | Python, FastAPI, Uvicorn |
| AI | Groq API: Whisper large-v3 (transcription), Llama 3.3 70B (analysis) |
| Browser APIs | MediaRecorder, getUserMedia, Clipboard, Drag & Drop |

---

## 🏗️ How It Works

```
Browser (React)                      FastAPI backend                    Groq API
───────────────                      ───────────────                    ────────
Record / upload audio  ──POST /process──▶  save temp file
                                           │
                                           ├──────────────▶  Whisper large-v3  → transcript
                                           │
                                           ├──────────────▶  Llama 3.3 70B (JSON mode)
                                           │                 → summary, decisions,
                                           │                   action items, email
                                           ▼
Render result cards  ◀────── JSON ──────  merge transcript, delete temp file
```

1. The frontend sends the audio as `multipart/form-data` to `POST /process`.
2. The backend transcribes it with Whisper and rejects empty or silent audio.
3. The transcript goes to Llama 3.3 70B with `response_format={"type": "json_object"}` and a fixed schema, at a low temperature (0.2) for consistent output.
4. The response is parsed and checked as JSON, the transcript is attached, and the result is returned to the UI.

### API

**`POST /process`**: accepts an audio file (`file` form field).

```json
{
  "summary": "2-3 sentence overview of the meeting",
  "decisions": ["Decision 1", "Decision 2"],
  "action_items": [{ "task": "Prepare the Q3 report", "owner": "Priya" }],
  "follow_up_email": "Hi team, ...",
  "transcript": "Full transcribed text..."
}
```

---

## 🚀 Getting Started

### Prerequisites

- Python 3.9+
- A free [Groq API key](https://console.groq.com/keys)
- A modern browser (Chrome, Edge, Firefox) with microphone access for live recording

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/muheebkhan2188-design/<your-repo-name>.git
cd <your-repo-name>

# 2. (Optional) Create a virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Add your API key
echo "GROQ_API_KEY=your_key_here" > .env

# 5. Start the server
uvicorn main:app --reload
```

Open **http://localhost:8000** in your browser. FastAPI serves the frontend, so there is no separate frontend build step.

> Microphone access works on `localhost` and on HTTPS origins only.

---

## 📁 Project Structure

```
.
├── main.py            # FastAPI app: /process endpoint + static file serving
├── index.html         # App shell, loads React, Babel and Lucide from CDNs
├── app.js             # React UI: recording, upload, results cards
├── style.css          # Styling
├── requirements.txt   # Python dependencies
└── .env               # GROQ_API_KEY (not committed)
```

---

## ⚠️ Current Limitations

- Audio file size is limited by Groq's upload limits, so very long meetings may need to be split.
- Speaker labels (diarization) aren't supported, so action-item owners are inferred from names mentioned in the conversation.
- Results aren't saved. Refreshing the page clears them.
- No authentication, so it's intended for local or personal use.

## 🛣️ Roadmap

- [ ] Speaker diarization
- [ ] Meeting history with saved results
- [ ] Export to PDF, Markdown and calendar or task tools
- [ ] Chunked processing for long recordings
- [ ] Docker setup and one-click deploy

---

## 👤 Author

**Muheeb Khan**: BCA graduate, Bengaluru
[LinkedIn](https://linkedin.com/in/muheeb-khan-73b36a398) · [GitHub](https://github.com/muheebkhan2188-design) · muheebkhan2188@gmail.com

---

## 📄 License

Released under the [MIT License](LICENSE). Add a `LICENSE` file to the repo if you want this to apply.
