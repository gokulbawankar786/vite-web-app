import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const NAV = {
  retailer: [
    { to: '/search',           icon: '🔍', label: 'Search Medicines' },
    { to: '/retailer',         icon: '📊', label: 'Dashboard' },
    { to: '/retailer/orders',  icon: '📦', label: 'My Orders' },
    { to: '/retailer/saved',   icon: '💾', label: 'Saved Stockists' },
  ],
  agency: [
    { to: '/agency',           icon: '📊', label: 'Dashboard' },
    { to: '/agency/inventory', icon: '📦', label: 'Inventory' },
    { to: '/agency/inquiries', icon: '📨', label: 'Inquiries', badge: true },
    { to: '/agency/profile',   icon: '🏭', label: 'My Profile' },
    { to: '/subscription',     icon: '💳', label: 'Subscription' },
  ],
  admin: [
    { to: '/admin',            icon: '📊', label: 'Analytics' },
    { to: '/admin/agencies',   icon: '🏭', label: 'Agencies' },
    { to: '/admin/retailers',  icon: '🏪', label: 'Retailers' },
    { to: '/admin/products',   icon: '💊', label: 'Products DB' },
  ],
};

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = NAV[user?.role] || [];
  const initials = user?.businessName ? user.businessName.slice(0, 2).toUpperCase() : user?.name?.slice(0, 2).toUpperCase();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const SidebarContent = () => (
    <div className="sidebar-inner">
      <div className="sb-brand">
        <div className="sb-logo">PL</div>
        {!collapsed && <div className="sb-brand-text"><div className="sb-name">PharmaLink</div><div className="sb-tagline">Stockist Locator</div></div>}
      </div>
      <nav className="sb-nav">
        {navItems.map(item => (
          <NavLink key={item.to} to={item.to} end={item.to === '/agency' || item.to === '/admin' || item.to === '/retailer'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            onClick={() => setMobileOpen(false)}>
            <span className="nav-icon">{item.icon}</span>
            {!collapsed && <span className="nav-label">{item.label}</span>}
            {item.badge && !collapsed && <span className="nav-badge">3</span>}
          </NavLink>
        ))}
      </nav>
      <div className="sb-footer">
        <NavLink to="/profile" className={({ isActive }) => `user-tile${isActive ? ' active' : ''}`} onClick={() => setMobileOpen(false)}>
          <div className={`av av-${user?.role === 'admin' ? 'b' : user?.role === 'agency' ? 'a' : 'g'}`}>{initials}</div>
          {!collapsed && <div className="user-info"><div className="un">{user?.businessName || user?.name}</div><div className="ur">{user?.role}</div></div>}
        </NavLink>
        <button className="logout-btn" onClick={handleLogout} title="Logout">{collapsed ? '🚪' : '🚪 Logout'}</button>
      </div>
    </div>
  );

  return (
    <div className={`app-shell${collapsed ? ' collapsed' : ''}`}>
      {/* Mobile overlay */}
      {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)} />}

      {/* Sidebar desktop */}
      <aside className="sidebar desktop-only"><SidebarContent /></aside>

      {/* Sidebar mobile drawer */}
      <aside className={`sidebar mobile-drawer${mobileOpen ? ' open' : ''}`}><SidebarContent /></aside>

      <div className="main-area">
        <header className="topbar">
          <button className="ham" onClick={() => { setCollapsed(c => !c); setMobileOpen(o => !o); }}>☰</button>
          <div className="topbar-breadcrumb" id="page-title">PharmaLink</div>
          <div className="topbar-right">
            {user?.role === 'retailer' && (
              <div className="city-badge">📍 Nagpur</div>
            )}
            <button className="notif-btn" title="Notifications">🔔<span className="notif-dot" /></button>
            <NavLink to="/profile" className="tb-av">{initials}</NavLink>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}
