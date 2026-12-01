import os
import uuid
import json
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from groq import Groq
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Groq client
api_key = os.getenv("GROQ_API_KEY")
if not api_key:
    raise RuntimeError("GROQ_API_KEY is missing in .env file.")

client = Groq(api_key=api_key)

TEMP_DIR = "temp_audio"
os.makedirs(TEMP_DIR, exist_ok=True)

@app.post("/process")
async def process_audio(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")

    file_ext = file.filename.split(".")[-1] if "." in file.filename else "webm"
    temp_filename = f"{uuid.uuid4()}.{file_ext}"
    temp_filepath = os.path.join(TEMP_DIR, temp_filename)

    try:
        with open(temp_filepath, "wb") as buffer:
            buffer.write(await file.read())

        # 1. Transcribe with Whisper
        with open(temp_filepath, "rb") as audio_file:
            transcription = client.audio.transcriptions.create(
                file=(temp_filename, audio_file.read()),
                model="whisper-large-v3"
            )
        
        transcript_text = transcription.text
        if not transcript_text.strip():
            raise HTTPException(status_code=400, detail="No speech detected in the audio file.")

        # 2. Analyze with LLaMA 3.3 70B (Strict JSON Mode)
        prompt = f"""
        You are an expert executive assistant. Analyze the following meeting transcript.
        Extract the following and return ONLY a valid JSON object.
        
        JSON structure required:
        {{
            "summary": "2-3 sentences summarizing the meeting",
            "decisions": ["Decision 1", "Decision 2"],
            "action_items": [
                {{"task": "Task description", "owner": "Name or 'Unassigned'"}}
            ],
            "follow_up_email": "A professional email draft summarizing the meeting and next steps, ready to send."
        }}

        Transcript:
        {transcript_text}
        """

        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            response_format={"type": "json_object"} # Forces strict JSON structure
        )

        analysis_str = completion.choices[0].message.content.strip()

        try:
            analysis_data = json.loads(analysis_str)
        except json.JSONDecodeError:
             raise HTTPException(status_code=500, detail="Failed to parse AI response into JSON.")

        analysis_data["transcript"] = transcript_text
        return analysis_data

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if os.path.exists(temp_filepath):
            os.remove(temp_filepath)

# Serve Frontend Files (Must be at the bottom)
@app.get("/")
def serve_index():
    return FileResponse("index.html")

@app.get("/{filename}")
def serve_file(filename: str):
    if os.path.exists(filename):
        return FileResponse(filename)
    raise HTTPException(status_code=404)