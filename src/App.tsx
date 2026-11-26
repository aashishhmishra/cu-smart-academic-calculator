import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { CalculatorProvider } from '@/context/CalculatorContext';

export const App: React.FC = () => {
  return (
    <CalculatorProvider>
      <AppShell />
    </CalculatorProvider>
  );
};

export default App;
