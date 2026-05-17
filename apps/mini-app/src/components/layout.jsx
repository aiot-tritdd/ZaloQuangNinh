import { getSystemInfo } from "zmp-sdk";
import {
  AnimationRoutes,
  App,
  Route,
  SnackbarProvider,
  ZMPRouter,
} from "zmp-ui";

import ArtifactDetailPage from "../pages/artifact-detail";
import ArtifactListPage from "../pages/artifact-list";
import HomePage from "../pages/index";
import TourDetailPage from "../pages/tour-detail";

const Layout = () => {
  return (
    <App theme={getSystemInfo().zaloTheme}>
      <SnackbarProvider>
        <ZMPRouter>
          <AnimationRoutes>
            <Route path="/" element={<HomePage />} />
            <Route path="/artifact-list" element={<ArtifactListPage />} />
            <Route path="/artifact-detail" element={<ArtifactDetailPage />} />
            <Route path="/tour-detail" element={<TourDetailPage />} />
          </AnimationRoutes>
        </ZMPRouter>
      </SnackbarProvider>
    </App>
  );
};
export default Layout;
