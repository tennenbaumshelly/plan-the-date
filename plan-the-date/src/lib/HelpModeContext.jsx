import { createContext, useContext, useState } from 'react';

const HelpModeContext = createContext({ isHelpMode: false, setHelpMode: () => {} });

export function HelpModeProvider({ children }) {
  const [isHelpMode, setHelpMode] = useState(false);
  return (
    <HelpModeContext.Provider value={{ isHelpMode, setHelpMode }}>
      {children}
    </HelpModeContext.Provider>
  );
}

export function useHelpMode() {
  return useContext(HelpModeContext);
}