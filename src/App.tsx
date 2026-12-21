import { HashRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/context/ThemeContext";
import { StackProvider } from "@/context/StackContext";
import { ProgressProvider } from "@/context/ProgressContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppShell } from "@/components/layout/AppShell";
import { HomePage } from "@/pages/HomePage";
import { CurriculumPage } from "@/pages/CurriculumPage";
import { LessonPage } from "@/pages/LessonPage";
import { LabsPage } from "@/pages/LabsPage";
import { RelaySandboxPage } from "@/pages/RelaySandboxPage";
import { DeployGuidePage } from "@/pages/DeployGuidePage";

export function App() {
  return (
    <ThemeProvider>
      <StackProvider>
        <ProgressProvider>
          <TooltipProvider>
            <HashRouter>
              <AppShell>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/curriculum" element={<CurriculumPage />} />
                  <Route path="/lesson/:slug" element={<LessonPage />} />
                  <Route path="/labs" element={<LabsPage />} />
                  <Route path="/labs/:labId" element={<LabsPage />} />
                  <Route path="/sandbox" element={<RelaySandboxPage />} />
                  <Route path="/deploy" element={<DeployGuidePage />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </AppShell>
            </HashRouter>
          </TooltipProvider>
        </ProgressProvider>
      </StackProvider>
    </ThemeProvider>
  );
}

export default App;
