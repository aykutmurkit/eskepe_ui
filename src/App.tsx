import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/lib/theme';
import { ToastProvider } from '@/lib/toast';
import { LoaderProvider } from '@/lib/loader';
import { Shell } from '@/layout/Shell';
import { DashboardPage } from '@/pages/DashboardPage';

const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const AnalyticsPage = page(() => import('@/pages/AnalyticsPage'), 'AnalyticsPage');
const MonitoringPage = page(() => import('@/pages/MonitoringPage'), 'MonitoringPage');
const OrdersPage = page(() => import('@/pages/OrdersPage'), 'OrdersPage');
const MapPage = page(() => import('@/pages/MapPage'), 'MapPage');
const MapDrawPage = page(() => import('@/pages/MapDrawPage'), 'MapDrawPage');
const LocationsPage = page(() => import('@/pages/LocationsPage'), 'LocationsPage');
const TasksPage = page(() => import('@/pages/TasksPage'), 'TasksPage');
const ProductsPage = page(() => import('@/pages/ProductsPage'), 'ProductsPage');
const UsersPage = page(() => import('@/pages/UsersPage'), 'UsersPage');
const RolesPage = page(() => import('@/pages/RolesPage'), 'RolesPage');
const NotificationsPage = page(() => import('@/pages/NotificationsPage'), 'NotificationsPage');
const AccountPage = page(() => import('@/pages/AccountPage'), 'AccountPage');
const ProfilePage = page(() => import('@/pages/ProfilePage'), 'ProfilePage');
const SettingsPage = page(() => import('@/pages/SettingsPage'), 'SettingsPage');
const ComponentsPage = page(() => import('@/pages/ComponentsPage'), 'ComponentsPage');
const FoundationsPage = page(() => import('@/pages/FoundationsPage'), 'FoundationsPage');
const LoadersPage = page(() => import('@/pages/LoadersPage'), 'LoadersPage');
const LoginPage = page(() => import('@/pages/LoginPage'), 'LoginPage');
const ForbiddenPage = page(() => import('@/pages/StatusPages'), 'ForbiddenPage');
const NotFoundPage = page(() => import('@/pages/StatusPages'), 'NotFoundPage');
const UnauthorizedPage = page(() => import('@/pages/StatusPages'), 'UnauthorizedPage');
const ServerErrorPage = page(() => import('@/pages/StatusPages'), 'ServerErrorPage');

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
      <LoaderProvider>
        <BrowserRouter>
          <Routes>
            <Route path="login" element={<LoginPage />} />
            <Route element={<Shell />}>
              <Route index element={<DashboardPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="monitoring" element={<MonitoringPage />} />
              <Route path="locations" element={<LocationsPage />} />
              <Route path="map" element={<MapPage />} />
              <Route path="map-draw" element={<MapDrawPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="roles" element={<RolesPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="account" element={<AccountPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="components" element={<ComponentsPage />} />
              <Route path="loaders" element={<LoadersPage />} />
              <Route path="foundations" element={<FoundationsPage />} />
              <Route path="403" element={<ForbiddenPage />} />
              <Route path="errors/401" element={<UnauthorizedPage />} />
              <Route path="errors/403" element={<ForbiddenPage />} />
              <Route path="errors/404" element={<NotFoundPage />} />
              <Route path="errors/500" element={<ServerErrorPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </LoaderProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
