'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface LocationContextType {
  selectedState: string;
  setSelectedState: (state: string) => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [selectedState, setSelectedState] = useState<string>('Todos os Estados');

  return (
    <LocationContext.Provider value={{ selectedState, setSelectedState }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation deve ser usado dentro de um LocationProvider');
  }
  return context;
}