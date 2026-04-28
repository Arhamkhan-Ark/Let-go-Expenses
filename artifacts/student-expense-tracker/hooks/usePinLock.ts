import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";

const PIN_KEY = "@pinlock/pin";
const ATTEMPTS_KEY = "@pinlock/attempts";
const LOCK_UNTIL_KEY = "@pinlock/lockUntil";
const LOCK_LEVEL_KEY = "@pinlock/lockLevel";

export const MAX_ATTEMPTS = 5;
export const LOCK_DURATIONS_SECONDS = [60, 120, 300, 600, 1800, 3600];

export type PinStatus = "loading" | "setup" | "locked" | "unlocked" | "lockedOut";

export interface PinLockApi {
  status: PinStatus;
  attemptsLeft: number;
  lockUntil: number;
  lockLevel: number;
  hasPin: boolean;
  setPin: (newPin: string) => Promise<void>;
  tryUnlock: (input: string) => Promise<boolean>;
  resetPin: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function usePinLock(): PinLockApi {
  const [status, setStatus] = useState<PinStatus>("loading");
  const [pin, setPinState] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [lockLevel, setLockLevel] = useState(0);

  const hydrated = useRef(false);

  const hydrate = useCallback(async () => {
    try {
      const [[, p], [, a], [, lu], [, ll]] = await AsyncStorage.multiGet([
        PIN_KEY,
        ATTEMPTS_KEY,
        LOCK_UNTIL_KEY,
        LOCK_LEVEL_KEY,
      ]);
      const storedPin = p || null;
      const storedAttempts = a ? parseInt(a, 10) : 0;
      const storedLockUntil = lu ? parseInt(lu, 10) : 0;
      const storedLockLevel = ll ? parseInt(ll, 10) : 0;

      setPinState(storedPin);
      setAttempts(isNaN(storedAttempts) ? 0 : storedAttempts);
      setLockUntil(isNaN(storedLockUntil) ? 0 : storedLockUntil);
      setLockLevel(isNaN(storedLockLevel) ? 0 : storedLockLevel);

      if (!storedPin) {
        setStatus("setup");
      } else if (storedLockUntil && storedLockUntil > Date.now()) {
        setStatus("lockedOut");
      } else {
        setStatus("locked");
      }
    } catch {
      setStatus("setup");
    } finally {
      hydrated.current = true;
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Tick to clear lockout when expired
  useEffect(() => {
    if (status !== "lockedOut") return;
    const id = setInterval(() => {
      if (Date.now() >= lockUntil) {
        setStatus(pin ? "locked" : "setup");
      }
    }, 500);
    return () => clearInterval(id);
  }, [status, lockUntil, pin]);

  const setPin = useCallback(async (newPin: string) => {
    await AsyncStorage.multiSet([
      [PIN_KEY, newPin],
      [ATTEMPTS_KEY, "0"],
      [LOCK_UNTIL_KEY, "0"],
      [LOCK_LEVEL_KEY, "0"],
    ]);
    setPinState(newPin);
    setAttempts(0);
    setLockUntil(0);
    setLockLevel(0);
    setStatus("unlocked");
  }, []);

  const tryUnlock = useCallback(
    async (input: string): Promise<boolean> => {
      if (!pin) return false;
      if (input === pin) {
        await AsyncStorage.multiSet([
          [ATTEMPTS_KEY, "0"],
          [LOCK_UNTIL_KEY, "0"],
          [LOCK_LEVEL_KEY, "0"],
        ]);
        setAttempts(0);
        setLockUntil(0);
        setLockLevel(0);
        setStatus("unlocked");
        return true;
      }

      const newAttempts = attempts + 1;
      if (newAttempts >= MAX_ATTEMPTS) {
        const idx = Math.min(lockLevel, LOCK_DURATIONS_SECONDS.length - 1);
        const dur = LOCK_DURATIONS_SECONDS[idx];
        const until = Date.now() + dur * 1000;
        const newLevel = Math.min(lockLevel + 1, LOCK_DURATIONS_SECONDS.length);
        await AsyncStorage.multiSet([
          [ATTEMPTS_KEY, "0"],
          [LOCK_UNTIL_KEY, String(until)],
          [LOCK_LEVEL_KEY, String(newLevel)],
        ]);
        setAttempts(0);
        setLockUntil(until);
        setLockLevel(newLevel);
        setStatus("lockedOut");
      } else {
        await AsyncStorage.setItem(ATTEMPTS_KEY, String(newAttempts));
        setAttempts(newAttempts);
      }
      return false;
    },
    [pin, attempts, lockLevel]
  );

  const resetPin = useCallback(async () => {
    await AsyncStorage.multiRemove([PIN_KEY, ATTEMPTS_KEY, LOCK_UNTIL_KEY, LOCK_LEVEL_KEY]);
    setPinState(null);
    setAttempts(0);
    setLockUntil(0);
    setLockLevel(0);
    setStatus("setup");
  }, []);

  return {
    status,
    attemptsLeft: Math.max(0, MAX_ATTEMPTS - attempts),
    lockUntil,
    lockLevel,
    hasPin: !!pin,
    setPin,
    tryUnlock,
    resetPin,
    refresh: hydrate,
  };
}
