import whisper
import sys
import os

def format_time(seconds):
    mins = int(seconds // 60)
    secs = int(seconds % 60)
    return f"[{mins:02d}:{secs:02d}]"

def main():
    audio_path = "audio.mp3"
    if not os.path.exists(audio_path):
        print(f"Error: {audio_path} not found.")
        sys.exit(1)
        
    print("Loading whisper model (base)...")
    # Using 'base' model for a good balance of speed and accuracy
    # We specify device="mps" to use Mac's GPU acceleration
    model = whisper.load_model("base", device="mps")
    
    print("Transcribing audio...")
    result = model.transcribe(audio_path, verbose=False)
    
    transcript_text_path = "transcript.txt"
    print(f"Writing raw transcript to {transcript_text_path}...")
    with open(transcript_text_path, "w", encoding="utf-8") as f:
        f.write(result["text"])
        
    transcript_ts_path = "transcript_timestamps.txt"
    print(f"Writing transcript with timestamps to {transcript_ts_path}...")
    with open(transcript_ts_path, "w", encoding="utf-8") as f:
        for segment in result.get("segments", []):
            start_t = format_time(segment["start"])
            end_t = format_time(segment["end"])
            text = segment["text"].strip()
            f.write(f"{start_t} -> {end_t}: {text}\n")
            
    print("Transcription complete!")

if __name__ == "__main__":
    main()
