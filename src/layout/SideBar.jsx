import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/users', label: 'Felhasználók', icon: Users },
  { to: '/organization', label: 'Szervezet', icon: Building2 },
  { to: '/settings', label: 'Beállítások', icon: Settings },
];

export default function Sidebar({ collapsed, onToggle }) {
  return (
    <aside className={collapsed ? 'sidebar collapsed' : 'sidebar'}>
      <div className="sidebar-brand">
        <div className="sidebar-logo">F</div>

        {!collapsed && (
          <div>
            <strong>Fempy</strong>
            <span>Admin</span>
          </div>
        )}
      </div>

   <button className="sidebar-collapse-button" onClick={onToggle} type="button">
  {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
</button>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink key={item.to} to={item.to} title={item.label}>
              <Icon size={19} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}