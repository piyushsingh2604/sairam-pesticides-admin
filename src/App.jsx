import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ALL_SCREENS } from './constants/screens';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import { SubAdminFormPage, SubAdminListPage } from './pages/SubAdminPage';
import {
  BannersPage,
  BrandsPage,
  CategoryPage,
  MasterCityPage,
  SubCategoryPage,
  TaxCategoryPage,
} from './pages/CatalogPages';
import { ProductFormPage, ProductsListPage } from './pages/ProductsPage';
import StockPage from './pages/StockPage';
import { UsersPage } from './pages/UsersPages';
import {
  BigShipPage,
  CartManagementPage,
  DraftOrdersPage,
  OrderDetailPage,
  OrdersPage,
} from './pages/OrdersPages';
import {
  CreditOrdersPage,
  CreditOverduePage,
  CreditPaymentsPaidPage,
  LedgerPage,
  PaymentReportPage,
  PaymentTransactionsPage,
  RazorpayOrdersPage,
  RazorpayRefundsPage,
  RazorpaySettlementsPage,
  ReportsHubPage,
  SalesReportPage,
  UserReportPage,
} from './pages/FinanceCreditPages';
import {
  ComplaintsPage,
  CreateDispatchManagerPage,
  CreateNotificationPage,
  CreateScheduledNotificationPage,
  DatabaseBackupPage,
  DispatchManagersPage,
  NotificationsPage,
  ScheduledNotificationsPage,
  WabContactImportPage,
  WabCrmPage,
} from './pages/OperationsPages';

function ProtectedShell() {
  const { firebaseUser, staffProfile, loading, isActive, permissions } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
        Loading SaiRam Pesticides Admin...
      </div>
    );
  }

  if (!firebaseUser || !staffProfile || !isActive || permissions.length === 0) {
    return <Navigate to="/login" replace />;
  }

  return <Layout />;
}

function PermissionRoute({ screenKey, children }) {
  const { hasPermission, permissions } = useAuth();
  if (!hasPermission(screenKey)) {
    const firstScreen = ALL_SCREENS.find((s) => permissions.includes(s.key));
    return <Navigate to={firstScreen ? firstScreen.path : '/login'} replace />;
  }
  return children;
}

function DefaultRedirect() {
  const { permissions } = useAuth();
  const firstScreen = ALL_SCREENS.find((s) => permissions.includes(s.key));
  return <Navigate to={firstScreen ? firstScreen.path : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedShell />}>
            <Route index element={<DefaultRedirect />} />
            <Route path="/home" element={<PermissionRoute screenKey="home"><DashboardPage /></PermissionRoute>} />
            <Route path="/users" element={<PermissionRoute screenKey="users"><UsersPage /></PermissionRoute>} />
            <Route path="/users/credit-users" element={<PermissionRoute screenKey="credit_users"><UsersPage creditOnly /></PermissionRoute>} />
            <Route path="/orders" element={<PermissionRoute screenKey="orders"><OrdersPage /></PermissionRoute>} />
            <Route path="/orders/show/:id" element={<PermissionRoute screenKey="orders"><OrderDetailPage /></PermissionRoute>} />
            <Route path="/orders/bigship/serviceability" element={<PermissionRoute screenKey="bigship"><BigShipPage /></PermissionRoute>} />
            <Route path="/draft-orders" element={<PermissionRoute screenKey="draft_orders"><DraftOrdersPage /></PermissionRoute>} />
            <Route path="/payment" element={<PermissionRoute screenKey="payments"><PaymentTransactionsPage /></PermissionRoute>} />
            <Route path="/razorpay/orders" element={<PermissionRoute screenKey="razorpay_orders"><RazorpayOrdersPage /></PermissionRoute>} />
            <Route path="/cart" element={<PermissionRoute screenKey="cart"><CartManagementPage /></PermissionRoute>} />

            <Route path="/credit-orders" element={<PermissionRoute screenKey="credit_orders"><CreditOrdersPage /></PermissionRoute>} />
            <Route path="/credit-overdue" element={<PermissionRoute screenKey="credit_overdue"><CreditOverduePage /></PermissionRoute>} />
            <Route path="/credit-payments" element={<PermissionRoute screenKey="credit_payments"><CreditPaymentsPaidPage /></PermissionRoute>} />

            <Route path="/reports" element={<PermissionRoute screenKey="reports"><ReportsHubPage /></PermissionRoute>} />
            <Route path="/reports/sales" element={<PermissionRoute screenKey="reports"><SalesReportPage /></PermissionRoute>} />
            <Route path="/reports/payment" element={<PermissionRoute screenKey="reports"><PaymentReportPage /></PermissionRoute>} />
            <Route path="/reports/user" element={<PermissionRoute screenKey="reports"><UserReportPage /></PermissionRoute>} />
            <Route path="/ledger" element={<PermissionRoute screenKey="ledger"><LedgerPage /></PermissionRoute>} />
            <Route path="/banners" element={<PermissionRoute screenKey="banners"><BannersPage /></PermissionRoute>} />
            <Route path="/brands" element={<PermissionRoute screenKey="brands"><BrandsPage /></PermissionRoute>} />
            <Route path="/category" element={<PermissionRoute screenKey="category"><CategoryPage /></PermissionRoute>} />
            <Route path="/subcategory" element={<PermissionRoute screenKey="subcategory"><SubCategoryPage /></PermissionRoute>} />
            <Route path="/taxcat" element={<PermissionRoute screenKey="taxcat"><TaxCategoryPage /></PermissionRoute>} />
            <Route path="/master-city" element={<PermissionRoute screenKey="master_city"><MasterCityPage /></PermissionRoute>} />
            <Route path="/razorpay/settlements" element={<PermissionRoute screenKey="razorpay_settlements"><RazorpaySettlementsPage /></PermissionRoute>} />
            <Route path="/razorpay/refunds" element={<PermissionRoute screenKey="razorpay_refunds"><RazorpayRefundsPage /></PermissionRoute>} />

            <Route path="/products" element={<PermissionRoute screenKey="products"><ProductsListPage /></PermissionRoute>} />
            <Route path="/products/add" element={<PermissionRoute screenKey="products"><ProductFormPage /></PermissionRoute>} />
            <Route path="/products/edit/:id" element={<PermissionRoute screenKey="products"><ProductFormPage /></PermissionRoute>} />
            <Route path="/complaints" element={<PermissionRoute screenKey="complaints"><ComplaintsPage /></PermissionRoute>} />

            <Route path="/push-notifications" element={<PermissionRoute screenKey="scheduled_notifications"><ScheduledNotificationsPage /></PermissionRoute>} />
            <Route path="/push-notifications/create" element={<PermissionRoute screenKey="scheduled_notifications"><CreateScheduledNotificationPage /></PermissionRoute>} />
            <Route path="/notification" element={<PermissionRoute screenKey="notifications"><NotificationsPage /></PermissionRoute>} />
            <Route path="/notification/create" element={<PermissionRoute screenKey="notifications"><CreateNotificationPage /></PermissionRoute>} />
            <Route path="/stock" element={<PermissionRoute screenKey="stock"><StockPage /></PermissionRoute>} />

            <Route path="/subadmin" element={<PermissionRoute screenKey="subadmin"><SubAdminListPage /></PermissionRoute>} />
            <Route path="/subadmin/create" element={<PermissionRoute screenKey="subadmin"><SubAdminFormPage /></PermissionRoute>} />
            <Route path="/subadmin/edit/:id" element={<PermissionRoute screenKey="subadmin"><SubAdminFormPage /></PermissionRoute>} />

            <Route path="/dispatch-manager" element={<PermissionRoute screenKey="dispatch_manager"><DispatchManagersPage /></PermissionRoute>} />
            <Route path="/dispatch-manager/create" element={<PermissionRoute screenKey="dispatch_manager"><CreateDispatchManagerPage /></PermissionRoute>} />
            <Route path="/backups" element={<PermissionRoute screenKey="backups"><DatabaseBackupPage /></PermissionRoute>} />
            <Route path="/wabcrm" element={<PermissionRoute screenKey="wabcrm"><WabCrmPage /></PermissionRoute>} />
            <Route path="/wabcrm/contacts" element={<PermissionRoute screenKey="wab_contacts"><WabContactImportPage /></PermissionRoute>} />
            <Route path="*" element={<DefaultRedirect />} />
          </Route>
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
