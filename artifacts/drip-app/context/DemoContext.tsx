import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

interface DemoContextType {
  isDemo: boolean;
  tapCount: number;
  handleLogoTap: () => void;
}

const DemoContext = createContext<DemoContextType>({
  isDemo: false,
  tapCount: 0,
  handleLogoTap: () => {},
});

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [isDemo, setIsDemo] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const lastTapRef = useRef(0);

  const handleLogoTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRef.current > 2000) {
      setTapCount(1);
    } else {
      setTapCount((prev) => {
        const next = prev + 1;
        if (next >= 5 && !isDemo) {
          setIsDemo(true);
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        }
        return next;
      });
    }
    lastTapRef.current = now;
  }, [isDemo]);

  return (
    <DemoContext.Provider value={{ isDemo, tapCount, handleLogoTap }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  return useContext(DemoContext);
}
