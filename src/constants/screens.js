export const SCREEN_SECTIONS = [
  { id: 'main', label: null },
  { id: 'credit', label: 'CREDIT TRANSACTION' },
  { id: 'reports', label: 'REPORTS' },
];

export const ALL_SCREENS = [
  { key: 'home', label: 'Home (Dashboard)', sidebarLabel: 'Dashboard', path: '/home', section: 'main', icon: 'LayoutDashboard' },
  { key: 'users', label: 'Users Management', sidebarLabel: 'Users', path: '/users', section: 'main', icon: 'Users' },
  { key: 'credit_users', label: 'Credit Users', sidebarLabel: 'Credit Users', path: '/users/credit-users', section: 'main', icon: 'UserCheck' },
  { key: 'orders', label: 'Order Management', sidebarLabel: 'Order Management', path: '/orders', section: 'main', icon: 'ShoppingBag', showPendingBadge: true },
  { key: 'bigship', label: 'BigShip Serviceability', sidebarLabel: 'BigShip Serviceability', path: '/orders/bigship/serviceability', section: 'main', icon: 'Truck' },
  { key: 'draft_orders', label: 'Order Draft', sidebarLabel: 'Order Draft', path: '/draft-orders', section: 'main', icon: 'FileText' },
  { key: 'payments', label: 'Payment Transactions', sidebarLabel: 'Payment Transactions', path: '/payment', section: 'main', icon: 'CreditCard' },
  { key: 'razorpay_orders', label: 'Razorpay Orders', sidebarLabel: 'Razorpay Orders', path: '/razorpay/orders', section: 'main', icon: 'IndianRupee' },
  { key: 'cart', label: 'Cart Management', sidebarLabel: 'Cart Management', path: '/cart', section: 'main', icon: 'ShoppingCart' },

  { key: 'credit_orders', label: 'Credit Orders', sidebarLabel: 'Credit Orders', path: '/credit-orders', section: 'credit', icon: 'Receipt' },
  { key: 'credit_overdue', label: 'Credit Overdue Payments', sidebarLabel: 'Credit Overdue Payments', path: '/credit-overdue', section: 'credit', icon: 'Clock' },
  { key: 'credit_payments', label: 'Credit Payments Paid', sidebarLabel: 'Credit Payments Paid', path: '/credit-payments', section: 'credit', icon: 'CheckCircle2' },

  { key: 'reports', label: 'Reports', sidebarLabel: 'Reports', path: '/reports', section: 'reports', icon: 'BarChart3' },
  { key: 'ledger', label: 'Ledger / Khatabook', sidebarLabel: 'Ledger/Khatabook', path: '/ledger', section: 'reports', icon: 'BookOpen' },
  { key: 'banners', label: 'Banners', sidebarLabel: 'Banners', path: '/banners', section: 'reports', icon: 'Image' },
  { key: 'brands', label: 'Brands Management', sidebarLabel: 'Brands', path: '/brands', section: 'reports', icon: 'Award' },
  { key: 'category', label: 'Category Management', sidebarLabel: 'Category', path: '/category', section: 'reports', icon: 'Grid' },
  { key: 'subcategory', label: 'Crops (SubCategory) Management', sidebarLabel: 'Crops (SubCategory)', path: '/subcategory', section: 'reports', icon: 'Layers' },
  { key: 'taxcat', label: 'Tax Category', sidebarLabel: 'Tax Category', path: '/taxcat', section: 'reports', icon: 'Percent' },
  { key: 'master_city', label: 'Master City', sidebarLabel: 'Master City', path: '/master-city', section: 'reports', icon: 'MapPin' },
  { key: 'razorpay_settlements', label: 'Razorpay Settlements', sidebarLabel: 'Razorpay Settlements', path: '/razorpay/settlements', section: 'reports', icon: 'Landmark' },
  { key: 'razorpay_refunds', label: 'Razorpay Refunds', sidebarLabel: 'Razorpay Refunds', path: '/razorpay/refunds', section: 'reports', icon: 'RotateCcw' },
  { key: 'products', label: 'Products Management', sidebarLabel: 'Products', path: '/products', section: 'reports', icon: 'Package' },
  { key: 'complaints', label: 'Customer Complaints', sidebarLabel: 'Complaints', path: '/complaints', section: 'reports', icon: 'MessageSquareWarning' },
  { key: 'scheduled_notifications', label: 'Scheduled Notifications', sidebarLabel: 'Scheduled Notifications', path: '/push-notifications', section: 'reports', icon: 'BellRing' },
  { key: 'notifications', label: 'Notifications', sidebarLabel: 'Notifications', path: '/notification', section: 'reports', icon: 'Bell' },
  { key: 'stock', label: 'Stock Management', sidebarLabel: 'Stock Management', path: '/stock', section: 'reports', icon: 'Boxes' },
  { key: 'subadmin', label: 'Sub Admin / Staff', sidebarLabel: 'SubAdmin', path: '/subadmin', section: 'reports', icon: 'UserCog' },
  { key: 'dispatch_manager', label: 'Dispatch Managers', sidebarLabel: 'Dispatch Managers', path: '/dispatch-manager', section: 'reports', icon: 'UserCheck' },
  { key: 'backups', label: 'Database Backup', sidebarLabel: 'Database Backup', path: '/backups', section: 'reports', icon: 'Database' },
  { key: 'wabcrm', label: 'WhatsApp CRM (WAB)', sidebarLabel: 'WhatsApp CRM (WAB)', path: '/wabcrm', section: 'reports', icon: 'MessageCircle' },
  { key: 'wab_contacts', label: 'WAB Contact Import', sidebarLabel: 'WAB Contact Import', path: '/wabcrm/contacts', section: 'reports', icon: 'FileSpreadsheet' },
];

export const ALL_SCREEN_KEYS = ALL_SCREENS.map((s) => s.key);
