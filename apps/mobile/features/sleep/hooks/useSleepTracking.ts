import { useCallback, useEffect, useRef, useState } from "react";
import { Accelerometer } from "expo-sensors";

import type { SleepPhaseType } from "@amanecer/shared-types";

import * as sleepTrackingService from "../services/sleepTrackingService";
import type { MovementSample } from "../services/sleepTrackingService";

const SAMPLE_INTERVAL_MS = 1000; // 1Hz sampling
const PROCESS_INTERVAL_MS = 5 * 60 * 1000; // Process every 5 minutes

type UseSleepTrackingReturn = {
  isTracking: boolean;
  elapsedTime: number; // minutes
  currentPhase: SleepPhaseType | null;
  startTracking: () => Promise<string>;
  stopTracking: () => Promise<string | null>;
};

export function useSleepTracking(): UseSleepTrackingReturn {
  const [isTracking, setIsTracking] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentPhase, setCurrentPhase] = useState<SleepPhaseType | null>(
    null,
  );

  const sessionIdRef = useRef<string | null>(null);
  const subscriptionRef = useRef<ReturnType<
    typeof Accelerometer.addListener
  > | null>(null);
  const samplesRef = useRef<MovementSample[]>([]);
  const processIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const elapsedIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const startTimeRef = useRef<number>(0);

  // Process buffered samples: classify phases and save to DB
  const processBuffer = useCallback(async () => {
    const sessionId = sessionIdRef.current;
    const samples = samplesRef.current;

    if (!sessionId || samples.length === 0) return;

    try {
      // Copy and clear buffer
      const toProcess = [...samples];
      samplesRef.current = [];

      await sleepTrackingService.calculatePhases(sessionId, toProcess);
    } catch {
      // On error, keep the samples for next processing cycle
      // Silently handle — don't crash the tracking session
    }
  }, []);

  const startTracking = useCallback(async (): Promise<string> => {
    try {
      // Create session in DB
      const sessionId = await sleepTrackingService.startSession();
      sessionIdRef.current = sessionId;
      samplesRef.current = [];
      startTimeRef.current = Date.now();

      // Set accelerometer update interval to 1Hz
      Accelerometer.setUpdateInterval(SAMPLE_INTERVAL_MS);

      // Start accelerometer listener
      subscriptionRef.current = Accelerometer.addListener(
        ({ x, y, z }) => {
          const magnitude = Math.sqrt(x * x + y * y + z * z);
          const sample: MovementSample = {
            timestamp: Date.now(),
            x,
            y,
            z,
            magnitude,
          };
          samplesRef.current.push(sample);

          // Update current phase from latest sample
          const phase = sleepTrackingService.classifyMovement(x, y, z);
          setCurrentPhase(phase);
        },
      );

      // Process buffer every 5 minutes
      processIntervalRef.current = setInterval(
        () => void processBuffer(),
        PROCESS_INTERVAL_MS,
      );

      // Update elapsed time every minute
      elapsedIntervalRef.current = setInterval(() => {
        const elapsed = Math.floor(
          (Date.now() - startTimeRef.current) / 60_000,
        );
        setElapsedTime(elapsed);
      }, 60_000);

      setIsTracking(true);
      setElapsedTime(0);

      return sessionId;
    } catch (error) {
      // Clean up on failure
      sessionIdRef.current = null;
      throw error;
    }
  }, [processBuffer]);

  const stopTracking = useCallback(async (): Promise<string | null> => {
    const sessionId = sessionIdRef.current;
    if (!sessionId) return null;

    // Stop accelerometer
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }

    // Clear intervals
    if (processIntervalRef.current) {
      clearInterval(processIntervalRef.current);
      processIntervalRef.current = null;
    }
    if (elapsedIntervalRef.current) {
      clearInterval(elapsedIntervalRef.current);
      elapsedIntervalRef.current = null;
    }

    // Process remaining samples
    await processBuffer();

    // Finalize session
    try {
      await sleepTrackingService.stopSession(sessionId);
    } catch {
      // Still return sessionId so user can view partial data
    }

    sessionIdRef.current = null;
    setIsTracking(false);
    setCurrentPhase(null);
    setElapsedTime(0);

    return sessionId;
  }, [processBuffer]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
      }
      if (processIntervalRef.current) {
        clearInterval(processIntervalRef.current);
      }
      if (elapsedIntervalRef.current) {
        clearInterval(elapsedIntervalRef.current);
      }
    };
  }, []);

  return {
    isTracking,
    elapsedTime,
    currentPhase,
    startTracking,
    stopTracking,
  };
}
