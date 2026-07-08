import { NavLink } from 'react-router-dom';
import './Sidebar.css';

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="sidebar-logo-icon">📦</span>
        <span className="sidebar-logo-text">EstoqueApp</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/fornecedores" className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
          <span className="sidebar-link-icon">🏢</span>
          Fornecedores
        </NavLink>

        <NavLink to="/produtos" className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}>
          <span className="sidebar-link-icon">📦</span>
          Produtos
        </NavLink>
      </nav>
    </aside>
  );
}
