import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './SideBar';
import Topbar from './TopBar';

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className={collapsed ? 'admin-shell sidebar-collapsed' : 'admin-shell'}>
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((prev) => !prev)}
      />

      <div className="admin-main">
        <Topbar />

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}