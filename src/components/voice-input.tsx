"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceInputProps {
  onResult: (text: string) => void;
  className?: string;
}

export function VoiceInput({ onResult, className }: VoiceInputProps) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const recognitionRef = useRef<unknown>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    setSupported(!!SR);
    if (SR) {
      const recognition = new (SR as new () => Record<string, unknown>)();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event: unknown) => {
        const e = event as { results: { 0: { 0: { transcript: string } } } };
        onResult(e.results[0][0].transcript);
        setListening(false);
      };
      recognition.onerror = () => setListening(false);
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
    }
  }, [onResult]);

  const toggle = useCallback(() => {
    const rec = recognitionRef.current as Record<string, () => void> | null;
    if (!rec) return;
    if (listening) {
      rec.stop();
      setListening(false);
    } else {
      rec.start();
      setListening(true);
    }
  }, [listening]);

  if (!supported) return null;

  return (
    <button onClick={toggle} type="button"
      className={cn(
        "flex items-center justify-center rounded-xl transition-all",
        listening ? "bg-red text-white animate-pulse" : "bg-surface2 text-text3 hover:text-accent hover:bg-accent-bg",
        className
      )}>
      {listening ? <div className="flex items-center gap-1"><MicOff size={16} /><span className="text-[10px] font-bold">Stop</span></div> : <Mic size={16} />}
    </button>
  );
}
