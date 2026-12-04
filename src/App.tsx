import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BladeProvider } from './context/BladeContext';
import { AppShell } from './components/layout/AppShell';
import { CommandCentrePage } from './pages/CommandCentrePage';
import { BladeExplorerPage } from './pages/BladeExplorerPage';
import { BladeAssessmentPage } from './pages/BladeAssessmentPage';
import { MaterialIntelligencePage } from './pages/MaterialIntelligencePage';
import { RecoveryIntelligencePage } from './pages/RecoveryIntelligencePage';
import { EconomicOptimisationPage } from './pages/EconomicOptimisationPage';
import { FinalReportPage } from './pages/FinalReportPage';

export function App() {
  return (
    <HashRouter>
      <BladeProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<CommandCentrePage />} />
            <Route path="/explorer" element={<BladeExplorerPage />} />
            <Route path="/assessment" element={<BladeAssessmentPage />} />
            <Route path="/materials" element={<MaterialIntelligencePage />} />
            <Route path="/recovery" element={<RecoveryIntelligencePage />} />
            <Route path="/economics" element={<EconomicOptimisationPage />} />
            <Route path="/report" element={<FinalReportPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BladeProvider>
    </HashRouter>
  );
}

export default App;
