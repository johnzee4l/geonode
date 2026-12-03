import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AppProviders } from './providers';
import { PublicLayout, MapLayout, DenrLayout, AdminLayout } from '@/components/layout/Layouts';
import { RequireRole } from './guards';

import Dashboard from '@/pages/public/Dashboard';
import PublicMap from '@/pages/public/PublicMap';
import Municipality from '@/pages/public/Municipality';
import Weather from '@/pages/public/Weather';
import { Advisories as PublicAdvisories, AdvisoryDetail } from '@/pages/public/Advisories';
import { Reports as PublicReports, ReportReader } from '@/pages/public/Reports';
import About from '@/pages/public/About';
import { Login } from '@/pages/public/Auth';
import { NotFound } from '@/pages/public/StatusPages';

import Overview from '@/pages/denr/Overview';
import MapWorkspace from '@/pages/denr/MapWorkspace';
import Watersheds from '@/pages/denr/Watersheds';
import WatershedDetail from '@/pages/denr/WatershedDetail';
import AnalyticsAnomalies from '@/pages/denr/AnalyticsAnomalies';
import AnalyticsOutlook from '@/pages/denr/AnalyticsOutlook';
import LandCover from '@/pages/denr/LandCover';
import Priority from '@/pages/denr/Priority';
import Recommendations from '@/pages/denr/Recommendations';
import RecommendationDetail from '@/pages/denr/RecommendationDetail';
import Validations from '@/pages/denr/Validations';
import ValidationNew from '@/pages/denr/ValidationNew';
import ValidationDetail from '@/pages/denr/ValidationDetail';
import ReportManagement from '@/pages/denr/ReportManagement';
import ReportGenerator from '@/pages/denr/ReportGenerator';
import ReportDetail from '@/pages/denr/ReportDetail';
import Plans from '@/pages/denr/Plans';
import PlanDetail from '@/pages/denr/PlanDetail';
import Projects from '@/pages/denr/Projects';
import ProjectDetail from '@/pages/denr/ProjectDetail';
import AdvisoryManagement from '@/pages/denr/Advisories';
import Sensors from '@/pages/denr/Sensors';
import Settings from '@/pages/denr/Settings';

import AdminUsers from '@/pages/admin/Users';
import DataSources from '@/pages/admin/DataSources';
import Audit from '@/pages/admin/Audit';

function Root() {
  return (
    <AppProviders>
      <Outlet />
    </AppProviders>
  );
}

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
  {
    element: <MapLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'map', element: <PublicMap /> },
    ],
  },
  {
    element: <PublicLayout />,
    children: [
      { path: 'municipalities/:id', element: <Municipality /> },
      { path: 'weather', element: <Weather /> },
      { path: 'advisories', element: <PublicAdvisories /> },
      { path: 'advisories/:id', element: <AdvisoryDetail /> },
      { path: 'reports', element: <PublicReports /> },
      { path: 'reports/:id', element: <ReportReader /> },
      { path: 'about', element: <About /> },
      { path: 'login', element: <Login /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: 'app/map',
    element: (
      <RequireRole roles={['denr', 'admin']}>
        <MapLayout />
      </RequireRole>
    ),
    children: [{ index: true, element: <MapWorkspace /> }],
  },
  {
    path: 'app',
    element: (
      <RequireRole roles={['denr', 'admin']}>
        <DenrLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <Overview /> },
      { path: 'watersheds', element: <Watersheds /> },
      { path: 'watersheds/:id', element: <WatershedDetail /> },
      { path: 'analytics/anomalies', element: <AnalyticsAnomalies /> },
      { path: 'analytics/outlook', element: <AnalyticsOutlook /> },
      { path: 'analytics/land-cover', element: <LandCover /> },
      { path: 'priority', element: <Priority /> },
      { path: 'recommendations', element: <Recommendations /> },
      { path: 'recommendations/:id', element: <RecommendationDetail /> },
      { path: 'validations', element: <Validations /> },
      { path: 'validations/new', element: <ValidationNew /> },
      { path: 'validations/:id', element: <ValidationDetail /> },
      { path: 'reports', element: <ReportManagement /> },
      { path: 'reports/new', element: <ReportGenerator /> },
      { path: 'reports/:id', element: <ReportDetail /> },
      { path: 'plans', element: <Plans /> },
      { path: 'plans/:id', element: <PlanDetail /> },
      { path: 'projects', element: <Projects /> },
      { path: 'projects/:id', element: <ProjectDetail /> },
      { path: 'advisories', element: <AdvisoryManagement /> },
      { path: 'sensors', element: <Sensors /> },
      { path: 'settings', element: <Settings /> },
      { path: '*', element: <Navigate to="/app" replace /> },
    ],
  },
  {
    path: 'admin',
    element: (
      <RequireRole roles={['admin']}>
        <AdminLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <Navigate to="/admin/users" replace /> },
      { path: 'users', element: <AdminUsers /> },
      { path: 'data-sources', element: <DataSources /> },
      { path: 'audit', element: <Audit /> },
      { path: '*', element: <Navigate to="/admin/users" replace /> },
    ],
  },
    ],
  },
]);
