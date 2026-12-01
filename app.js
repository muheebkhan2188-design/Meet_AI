const { useState, useEffect, useRef } = React;

function App() {
    const [activeTab, setActiveTab] = useState('record');
    
    // Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [audioFile, setAudioFile] = useState(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const timerIntervalRef = useRef(null);

    // Processing State
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);
    const [results, setResults] = useState(null);
    
    // Drag & Drop
    const [isDragOver, setIsDragOver] = useState(false);

    useEffect(() => {
        if (window.lucide) window.lucide.createIcons();
    });

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
        const secs = (seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.start();
            setIsRecording(true);
            setError(null);
            setAudioFile(null);
            setResults(null);

            timerIntervalRef.current = setInterval(() => {
                setRecordingTime((prev) => prev + 1);
            }, 1000);

        } catch (err) {
            setError("Microphone access denied. Please allow permissions.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
            clearInterval(timerIntervalRef.current);
            setIsRecording(false);
            setRecordingTime(0);

            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const file = new File([audioBlob], "recording.webm", { type: "audio/webm" });
                setAudioFile(file);
                processAudio(file);
            };
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setAudioFile(e.target.files[0]);
            setResults(null);
            setError(null);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setAudioFile(e.dataTransfer.files[0]);
            setResults(null);
            setError(null);
        }
    };

    const processAudio = async (fileToProcess) => {
        const file = fileToProcess || audioFile;
        if (!file) return;

        setIsProcessing(true);
        setError(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await fetch("/process", { // Changed to relative path
                method: "POST",
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Failed to process audio");
            }

            setResults(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleAnalyzeClick = () => {
        processAudio(audioFile);
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        alert("Copied to clipboard!");
    };

    const renderCard = (title, icon, content, copyText) => (
        <div className="card">
            <div className="card-header">
                <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                    <i data-lucide={icon} style={{width: 18, height: 18, color: "var(--accent-blue)"}}></i>
                    <h3>{title}</h3>
                </div>
                <button className="btn-icon" onClick={() => copyToClipboard(copyText)} title="Copy">
                    <i data-lucide="copy"></i>
                </button>
            </div>
            {content}
        </div>
    );

    return (
        <div className="app-container">
            <aside className="sidebar">
                <div className="logo">
                    <i data-lucide="audio-lines" className="logo-icon"></i>
                    MeetAI
                </div>

                <div className="tabs">
                    <button 
                        className={`tab-btn ${activeTab === 'record' ? 'active' : ''}`}
                        onClick={() => {setActiveTab('record'); setError(null);}}
                    >
                        Record
                    </button>
                    <button 
                        className={`tab-btn ${activeTab === 'upload' ? 'active' : ''}`}
                        onClick={() => {setActiveTab('upload'); setError(null);}}
                    >
                        Upload
                    </button>
                </div>

                <div className="controls-area">
                    {activeTab === 'record' && (
                        <div className="record-box">
                            <div style={{color: "var(--text-secondary)", marginBottom: 16}}>
                                {isRecording ? "Listening..." : "Ready to record"}
                            </div>
                            
                            {isRecording ? (
                                <>
                                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12}}>
                                        <div className="pulse"></div>
                                        <div className="timer">{formatTime(recordingTime)}</div>
                                    </div>
                                    <button className="btn btn-danger" onClick={stopRecording}>
                                        <i data-lucide="square"></i> Stop & Analyze
                                    </button>
                                </>
                            ) : (
                                <button className="btn btn-primary" onClick={startRecording} disabled={isProcessing}>
                                    <i data-lucide="mic"></i> Start Recording
                                </button>
                            )}
                        </div>
                    )}

                    {activeTab === 'upload' && (
                        <div 
                            className={`upload-box ${isDragOver ? 'drag-over' : ''}`}
                            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                            onDragLeave={() => setIsDragOver(false)}
                            onDrop={handleDrop}
                        >
                            <i data-lucide="upload-cloud" style={{width: 48, height: 48, color: "var(--text-secondary)", marginBottom: 16}}></i>
                            <p style={{fontSize: 14, color: "var(--text-secondary)", marginBottom: 16}}>
                                {audioFile ? audioFile.name : "Drag & drop audio file here or click to browse"}
                            </p>
                            <label className="btn btn-primary" style={{display: 'inline-flex', width: 'auto'}}>
                                Browse Files
                                <input type="file" accept="audio/*" onChange={handleFileChange} />
                            </label>
                        </div>
                    )}

                    {activeTab === 'upload' && audioFile && !isProcessing && !results && (
                         <button className="btn btn-primary" onClick={handleAnalyzeClick} style={{marginTop: 16}}>
                             <i data-lucide="sparkles"></i> Analyze File
                         </button>
                    )}
                </div>
            </aside>

            <main className="main-content">
                {isProcessing && (
                    <div className="loading-state">
                        <div className="spinner"></div>
                        <h2>Processing Meeting...</h2>
                        <p>Transcribing and analyzing with AI.</p>
                    </div>
                )}

                {error && !isProcessing && (
                    <div className="error-state">
                        <i data-lucide="alert-triangle"></i>
                        <h2>Error Occurred</h2>
                        <p>{error}</p>
                    </div>
                )}

                {!isProcessing && !error && !results && (
                    <div className="empty-state">
                        <i data-lucide="inbox"></i>
                        <h2>No Meeting Data</h2>
                        <p>Record a live meeting or upload an audio file to get started.</p>
                    </div>
                )}

                {results && !isProcessing && (
                    <div className="results-container">
                        {renderCard(
                            "Meeting Summary",
                            "align-left",
                            <div className="content-text">{results.summary || "No summary provided."}</div>,
                            results.summary || ""
                        )}

                        {renderCard(
                            "Decisions Made",
                            "check-circle",
                            <ol className="decisions-list">
                                {(results.decisions || []).map((dec, i) => <li key={i}>{dec}</li>)}
                            </ol>,
                            (results.decisions || []).join('\n')
                        )}

                        {renderCard(
                            "Action Items",
                            "list-todo",
                            <table>
                                <thead>
                                    <tr>
                                        <th>Task</th>
                                        <th>Owner</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(results.action_items || []).map((item, i) => (
                                        <tr key={i}>
                                            <td>{item.task || "Unknown"}</td>
                                            <td><span style={{background: 'var(--bg-color)', padding: '4px 8px', borderRadius: 4}}>{item.owner || "Unassigned"}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>,
                            (results.action_items || []).map(item => `- ${item.task || "Unknown"} (Owner: ${item.owner || "Unassigned"})`).join('\n')
                        )}

                        {renderCard(
                            "Follow-up Email Draft",
                            "mail",
                            <div className="content-text">{results.follow_up_email || "No email generated."}</div>,
                            results.follow_up_email || ""
                        )}

                        {renderCard(
                            "Full Transcript",
                            "file-text",
                            <div className="transcript-box">{results.transcript || "No transcript available."}</div>,
                            results.transcript || ""
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);