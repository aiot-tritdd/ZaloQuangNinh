import { getSystemInfo } from "zmp-sdk";
import {
  AnimationRoutes,
  App,
  Route,
  SnackbarProvider,
  ZMPRouter,
} from "zmp-ui";

import { I18nProvider } from "../i18n";
import ArTourPage from "../pages/ar-tour";
import ArtifactDetailPage from "../pages/artifact-detail";
import ArtifactListPage from "../pages/artifact-list";
import ChatbotPage from "../pages/chatbot";
import IndoorMapPage from "../pages/indoor-map";
import HomePage from "../pages/index";
import ItineraryPage from "../pages/itinerary";
import PrivacySettingsPage from "../pages/privacy-settings";
import QrScannerPage from "../pages/qr-scanner";
import TicketsPage from "../pages/tickets";
import TourDetailPage from "../pages/tour-detail";

const Layout = () => {
  return (
    <I18nProvider>
      <App theme={getSystemInfo().zaloTheme}>
        <SnackbarProvider>
          <ZMPRouter>
            <AnimationRoutes>
              <Route path="/" element={<HomePage />} />
              <Route path="/artifact-list" element={<ArtifactListPage />} />
              <Route path="/artifact-detail" element={<ArtifactDetailPage />} />
              <Route path="/tour-detail" element={<TourDetailPage />} />
              <Route path="/qr-scanner" element={<QrScannerPage />} />
              <Route path="/indoor-map" element={<IndoorMapPage />} />
              <Route path="/ar-tour" element={<ArTourPage />} />
              <Route path="/itinerary" element={<ItineraryPage />} />
              <Route path="/tickets" element={<TicketsPage />} />
              <Route path="/chatbot" element={<ChatbotPage />} />
              <Route path="/settings/privacy" element={<PrivacySettingsPage />} />
            </AnimationRoutes>
          </ZMPRouter>
        </SnackbarProvider>
      </App>
    </I18nProvider>
  );
};

export default Layout;
