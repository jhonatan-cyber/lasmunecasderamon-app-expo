import { useAuthStore } from "@/store/authStore";

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import type { Timer, TimerContextType } from '@/context/types';

import { ExpiredTimerModal } from '@/context/components/ExpiredTimerModal';
import { useActiveTimersFetcher } from '@/context/hooks/useActiveTimersFetcher';
import { useSSETimerHandler } from '@/context/hooks/useSSETimerHandler';
import { useTimerVoiceAnnouncer } from '@/context/hooks/useTimerVoiceAnnouncer';

const TimerContext = createContext<TimerContextType | undefined>(undefined);

interface TimerActionsContextType {
  refreshTimers: () => Promise<void>;
}

const TimerActionsContext = createContext<TimerActionsContextType | undefined>(undefined);

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [timers, setTimers] = useState<Timer[]>([]);
  const [serverOffset, setServerOffset] = useState(0);
  const serverOffsetRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [expiredTimer, setExpiredTimer] = useState<Timer | null>(null);
  const user = useAuthStore((state) => state.user);
  const timersRef = useRef<Timer[]>([]);

  const { fetchActiveTimers } = useActiveTimersFetcher({
    setTimers,
    setServerOffset,
    serverOffsetRef,
    setLoading,
    timersRef,
  });

const { syncTimersRef } = useSSETimerHandler({
    fetchActiveTimers,
    serverOffset,
    setTimers,
    setExpiredTimer,
  });

  useEffect(() => {
    timersRef.current = timers;
    syncTimersRef(timers);
  }, [syncTimersRef, timers]);

  const hasActiveTimers = timers.some(
    (timer) => timer.isActive && !timer.isPaused && timer.estado !== 3,
  );

useTimerVoiceAnnouncer({
    timersRef,
    serverOffset,
    user,
    setTimers,
    setExpiredTimer,
    hasActiveTimers,
  });

useEffect(() => {
    if (!user?.id) {

      const timeout = setTimeout(() => setLoading(false), 0);
      return () => clearTimeout(timeout);
    }
    const timeout = setTimeout(() => {
      void fetchActiveTimers();
    }, 0);

    return () => clearTimeout(timeout);
  }, [user?.id, fetchActiveTimers]);

  const handleDismissExpired = useCallback(() => {
    setExpiredTimer(null);
  }, []);

const dataValue = useMemo(
    () => ({ timers, serverOffset, loading }),
    [timers, serverOffset, loading],
  );
  const actionsValue = useMemo(
    () => ({ refreshTimers: fetchActiveTimers }),
    [fetchActiveTimers],
  );

  return (
    <TimerActionsContext.Provider value={actionsValue}>
      <TimerContext.Provider
        value={{
          ...dataValue,
          refreshTimers: actionsValue.refreshTimers,
        }}
      >
        {children}
        <ExpiredTimerModal timer={expiredTimer} onDismiss={handleDismissExpired} />
      </TimerContext.Provider>
    </TimerActionsContext.Provider>
  );
};

export type { Timer } from '@/context/types';

export const useTimer = () => {
  const context = useContext(TimerContext);
  if (context === undefined) {
    throw new Error("uso dentro de TimerProvider");
  }
  return context;
};

export const useTimerActions = () => {
  const context = useContext(TimerActionsContext);
  if (context === undefined) {
    throw new Error("uso dentro de TimerProvider");
  }
  return context;
};
