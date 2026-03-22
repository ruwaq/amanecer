import { useCallback, useEffect, useRef, useState } from "react";
import { Audio } from "expo-av";
import { File, Paths } from "expo-file-system";

const MAX_DURATION_SECONDS = 300; // 5 minutes

type RecordingState = "idle" | "recording" | "paused" | "recorded";

interface UseVoiceRecordingResult {
  state: RecordingState;
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  uri: string | null;
  isPlaying: boolean;
  permissionDenied: boolean;
  error: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  pauseRecording: () => Promise<void>;
  resumeRecording: () => Promise<void>;
  playRecording: () => Promise<void>;
  stopPlayback: () => Promise<void>;
  deleteRecording: () => void;
}

export function useVoiceRecording(): UseVoiceRecordingResult {
  const [state, setState] = useState<RecordingState>("idle");
  const [duration, setDuration] = useState(0);
  const [uri, setUri] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef(0);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      void cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cleanup = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (recordingRef.current) {
      try {
        const status = await recordingRef.current.getStatusAsync();
        if (status.isRecording || status.canRecord) {
          await recordingRef.current.stopAndUnloadAsync();
        }
      } catch {
        // Ignore cleanup errors
      }
      recordingRef.current = null;
    }

    if (soundRef.current) {
      try {
        await soundRef.current.unloadAsync();
      } catch {
        // Ignore cleanup errors
      }
      soundRef.current = null;
    }
  };

  const startTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    timerRef.current = setInterval(() => {
      durationRef.current += 1;
      setDuration(durationRef.current);

      // Auto-stop at max duration
      if (durationRef.current >= MAX_DURATION_SECONDS) {
        void stopRecording();
      }
    }, 1000);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      setError(null);

      // Request permissions
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        setPermissionDenied(true);
        setError("Se necesita permiso del micrófono para grabar");
        return;
      }

      // Configure audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Unload any previous sound
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      // Create and start recording with AAC format
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      await recording.startAsync();

      recordingRef.current = recording;
      durationRef.current = 0;
      setDuration(0);
      setUri(null);
      setState("recording");
      startTimer();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al iniciar grabación";
      setError(message);
    }
  }, [startTimer]);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    try {
      stopTimer();

      if (!recordingRef.current) {
        setState("idle");
        return null;
      }

      const status = await recordingRef.current.getStatusAsync();
      if (!status.isRecording && !status.canRecord) {
        setState("idle");
        return null;
      }

      await recordingRef.current.stopAndUnloadAsync();

      // Restore audio mode for playback
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const recordingUri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (recordingUri) {
        // Move to a more persistent cache location
        const filename = `gratitude_voice_${Date.now()}.m4a`;
        const destFile = new File(Paths.cache, filename);
        const srcFile = new File(recordingUri);
        srcFile.move(destFile);

        const destUri = destFile.uri;
        setUri(destUri);
        setState("recorded");
        return destUri;
      }

      setState("idle");
      return null;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al detener grabación";
      setError(message);
      setState("idle");
      return null;
    }
  }, [stopTimer]);

  const pauseRecording = useCallback(async () => {
    try {
      if (!recordingRef.current) return;
      await recordingRef.current.pauseAsync();
      stopTimer();
      setState("paused");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al pausar grabación";
      setError(message);
    }
  }, [stopTimer]);

  const resumeRecording = useCallback(async () => {
    try {
      if (!recordingRef.current) return;
      await recordingRef.current.startAsync();
      startTimer();
      setState("recording");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al reanudar grabación";
      setError(message);
    }
  }, [startTimer]);

  const playRecording = useCallback(async () => {
    try {
      if (!uri) return;
      setError(null);

      // Unload previous sound if any
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) {
            setIsPlaying(false);
          }
        },
      );

      soundRef.current = sound;
      setIsPlaying(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al reproducir";
      setError(message);
      setIsPlaying(false);
    }
  }, [uri]);

  const stopPlayback = useCallback(async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        setIsPlaying(false);
      }
    } catch {
      setIsPlaying(false);
    }
  }, []);

  const deleteRecording = useCallback(() => {
    if (uri) {
      try {
        const file = new File(uri);
        file.delete();
      } catch {
        // Ignore delete errors
      }
    }
    if (soundRef.current) {
      void soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    setUri(null);
    setDuration(0);
    setIsPlaying(false);
    setError(null);
    setState("idle");
  }, [uri]);

  return {
    state,
    isRecording: state === "recording",
    isPaused: state === "paused",
    duration,
    uri,
    isPlaying,
    permissionDenied,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    playRecording,
    stopPlayback,
    deleteRecording,
  };
}
