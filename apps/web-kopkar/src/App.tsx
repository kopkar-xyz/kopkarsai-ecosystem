import React from 'react';
import { useRouter } from './app/router';
import { AppLayout } from './app/layout/AppLayout';
import { DashboardView } from './pages/DashboardView';
import { OrdersView } from './pages/OrdersView';
import { StoreSettingsView } from './pages/StoreSettingsView';
import { StoManagementView } from './pages/StoManagementView';
import { ProductsView } from './pages/ProductsView';
import { PromosManagementView } from './pages/PromosManagementView';
import { ProductSubmissionView } from './pages/ProductSubmissionView';
import { ProductDetailView } from './pages/ProductDetailView';
import { FinancialView } from './pages/FinancialView';
import { ProfileView } from './pages/ProfileView';
import { AdminMemberVerificationView } from './pages/AdminMemberVerificationView';
import { MasterMembersView } from './pages/MasterMembersView';
import { SupplierMonitoringView } from './pages/SupplierMonitoringView';
import { SampleTestingScheduleView } from './pages/SampleTestingScheduleView';
import { ProductRevisionHistoryView } from './pages/ProductRevisionHistoryView';

/**
 * App — Root View Orchestrator aplikasi KOPKAR (Portal Gateway, Login, & Registrasi berada di web-gateway).
 * Budget: < 200 LOC.
 */
export const App: React.FC = () => {
  const { currentPath } = useRouter();

  const renderActiveView = () => {
    switch (currentPath) {
      case '/':
        return <DashboardView />;
      case '/orders':
        return <OrdersView />;
      case '/settings':
        return <StoreSettingsView />;
      case '/sto':
        return <StoManagementView />;
      case '/products':
        return <ProductsView />;
      case '/promos':
        return <PromosManagementView />;
      case '/products/new':
        return <ProductSubmissionView />;
      case '/products/detail':
        return <ProductDetailView />;
      case '/supplier/samples':
        return <SampleTestingScheduleView />;
      case '/supplier/revisions':
        return <ProductRevisionHistoryView />;
      case '/admin/verification':
        return <AdminMemberVerificationView />;
      case '/admin/approval':
        return <AdminMemberVerificationView initialStage="head" />;
      case '/admin/members':
        return <MasterMembersView />;
      case '/admin/suppliers':
        return <SupplierMonitoringView />;
      case '/financial':
        return <FinancialView />;
      case '/profile':
        return <ProfileView />;
      default:
        return <DashboardView />;
    }
  };

  return <AppLayout>{renderActiveView()}</AppLayout>;
};
