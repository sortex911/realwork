import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Reorder } from 'framer-motion';
import {
  collection,
  query,
  orderBy,
  onSnapshot
} from "firebase/firestore";
import { signOut } from 'firebase/auth';
import { db } from '../firebase';
import { auth } from '../firebaseAuth';
import { useAuth } from '../context/AuthContext';
import {
  addProject, updateProject, deleteProject, updateProjectsOrder,
  addCategory, deleteCategory, updateCategoriesOrder,
  addTeamMember, updateTeamMember, deleteTeamMember, updateTeamOrder,
  addNews, updateNews, deleteNews, updateNewsOrder,
  addClientLogo, deleteClientLogo, updateClientsOrder,
  addService, updateService, deleteService, updateServicesOrder,
  deleteInquiry,
  COL_PROJECTS, COL_CATEGORIES, COL_TEAM, COL_NEWS, COL_CLIENTS, COL_INQUIRIES, COL_SERVICES,
  NEWS_CAT_RECENT, NEWS_CAT_PUBLICATIONS, NEWS_CAT_INTERVIEWS, NEWS_CAT_ONLINE,
  uploadImagesToSupabase, uploadImageToSupabase
} from '../services/adminService';
import '../styles/admin.css';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const genId = () => Math.random().toString(36).slice(2, 10);

// ─── Toast ────────────────────────────────────────────────────────────────────
const useToast = () => {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = genId();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3800);
  }, []);
  return { toasts, push };
};

// ─── Modal ────────────────────────────────────────────────────────────────────
const Modal = ({ title, onClose, children }) => (
  <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
    <div className="modal-box" onClick={e => e.stopPropagation()}>
      <div className="modal-header">
        <h3 className="modal-title">{title}</h3>
        <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <div className="modal-body">{children}</div>
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toasts, push: toast } = useToast();

  // ── Data ──
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [team, setTeam] = useState([]);
  const [news, setNews] = useState([]);
  const [clients, setClients] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [services, setServices] = useState([]);

  // ── UI state ──
  const [activeTab, setActiveTab] = useState('projects');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [editProject, setEditProject] = useState(null);
  const [addingModal, setAddingModal] = useState(false);
  const [addingTeamModal, setAddingTeamModal] = useState(false);
  const [editTeamMember, setEditTeamMember] = useState(null);
  const [addingNewsModal, setAddingNewsModal] = useState(false);
  const [editNewsItem, setEditNewsItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteTeamTarget, setDeleteTeamTarget] = useState(null);
  const [deleteNewsTarget, setDeleteNewsTarget] = useState(null);
  const [deleteClientTarget, setDeleteClientTarget] = useState(null);
  const [addingClientModal, setAddingClientModal] = useState(false);
  const [filterNewsCat, setFilterNewsCat] = useState('all');
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showProjectOrderModal, setShowProjectOrderModal] = useState(false);
  const [showTeamOrderModal, setShowTeamOrderModal] = useState(false);
  const [showCatOrderModal, setShowCatOrderModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [deleteInquiryTarget, setDeleteInquiryTarget] = useState(null);
  const [addingServiceModal, setAddingServiceModal] = useState(false);
  const [editServiceTarget, setEditServiceTarget] = useState(null);
  const [deleteServiceTarget, setDeleteServiceTarget] = useState(null);
  const [showServiceOrderModal, setShowServiceOrderModal] = useState(false);
  const [showClientOrderModal, setShowClientOrderModal] = useState(false);

  // ── Realtime listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!db) return;

    const unsubP = onSnapshot(
      query(collection(db, COL_PROJECTS), orderBy('createdAt', 'desc')),
      snap => setProjects(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const unsubC = onSnapshot(
      collection(db, COL_CATEGORIES),
      snap => setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const unsubT = onSnapshot(
      query(collection(db, COL_TEAM), orderBy('createdAt', 'desc')),
      snap => setTeam(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const unsubN = onSnapshot(
      query(collection(db, COL_NEWS), orderBy('createdAt', 'desc')),
      snap => setNews(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const unsubClients = onSnapshot(
      query(collection(db, COL_CLIENTS), orderBy('createdAt', 'desc')),
      snap => setClients(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const unsubInquiries = onSnapshot(
      query(collection(db, COL_INQUIRIES), orderBy('createdAt', 'desc')),
      snap => setInquiries(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const unsubServices = onSnapshot(
      query(collection(db, COL_SERVICES), orderBy('createdAt', 'desc')),
      snap => setServices(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return () => { unsubP(); unsubC(); unsubT(); unsubN(); unsubClients(); unsubInquiries(); unsubServices(); };
  }, []);

  // ── Filtered projects ───────────────────────────────────────────────────────
  const sortedProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      const timeA = a.createdAt?.seconds ?? 0;
      const timeB = b.createdAt?.seconds ?? 0;
      return timeB - timeA;
    });
  }, [projects]);

  const visibleProjects = useMemo(() => {
    return sortedProjects.filter(p => {
      const matchSearch = p.title?.toLowerCase()?.includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase()?.includes(searchQuery.toLowerCase());
      const matchCat = filterCat === 'all' || p.categoryId === filterCat;
      return matchSearch && matchCat;
    });
  }, [sortedProjects, searchQuery, filterCat]);

  // ── Team members sorting ────────────────────────────────────────────────────
  const sortedTeam = useMemo(() => {
    return [...team].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      const timeA = a.createdAt?.seconds ?? 0;
      const timeB = b.createdAt?.seconds ?? 0;
      return timeB - timeA;
    });
  }, [team]);

  // ── Categories sorting ──────────────────────────────────────────────────────
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.name?.localeCompare(b.name);
    });
  }, [categories]);

  // ── Filtered news ───────────────────────────────────────────────────────────
  const sortedNews = useMemo(() => {
    return [...news].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      // Fallback to createdAt if order is the same
      const timeA = a.createdAt?.seconds ?? 0;
      const timeB = b.createdAt?.seconds ?? 0;
      return timeB - timeA;
    });
  }, [news]);

  const visibleNews = useMemo(() => {
    return sortedNews.filter(item => {
      return filterNewsCat === 'all' || item.category === filterNewsCat;
    });
  }, [sortedNews, filterNewsCat]);

  // ── Services sorting ────────────────────────────────────────────────────────
  const sortedServices = useMemo(() => {
    return [...services].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      const timeA = a.createdAt?.seconds ?? 0;
      const timeB = b.createdAt?.seconds ?? 0;
      return timeB - timeA;
    });
  }, [services]);

  // ── Clients sorting ─────────────────────────────────────────────────────────
  const sortedClients = useMemo(() => {
    return [...clients].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      const timeA = a.createdAt?.seconds ?? 0;
      const timeB = b.createdAt?.seconds ?? 0;
      return timeB - timeA;
    });
  }, [clients]);

  // ── Logout ──────────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    await signOut(auth);
    navigate('/', { replace: true });
  };

  // ── Delete ──────────────────────────────────────────────────────────────────
  const confirmDelete = async () => {
    try {
      await deleteProject(deleteTarget);
      toast('Project deleted.', 'info');
    } catch {
      toast('Failed to delete project.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const confirmDeleteTeam = async () => {
    try {
      await deleteTeamMember(deleteTeamTarget);
      toast('Team member removed.', 'info');
    } catch {
      toast('Failed to remove team member.', 'error');
    } finally {
      setDeleteTeamTarget(null);
    }
  };

  const confirmDeleteNews = async () => {
    try {
      await deleteNews(deleteNewsTarget);
      toast('News item deleted.', 'info');
    } catch {
      toast('Failed to delete news item.', 'error');
    } finally {
      setDeleteNewsTarget(null);
    }
  };

  const confirmDeleteClient = async () => {
    try {
      await deleteClientLogo(deleteClientTarget);
      toast('Client logo removed.', 'info');
    } catch {
      toast('Failed to remove client logo.', 'error');
    } finally {
      setDeleteClientTarget(null);
    }
  };

  const confirmDeleteInquiry = async () => {
    try {
      await deleteInquiry(deleteInquiryTarget);
      toast('Inquiry deleted.', 'info');
    } catch {
      toast('Failed to delete inquiry.', 'error');
    } finally {
      setDeleteInquiryTarget(null);
    }
  };

  const confirmDeleteService = async () => {
    try {
      await deleteService(deleteServiceTarget);
      toast('Service deleted.', 'info');
    } catch {
      toast('Failed to delete service.', 'error');
    } finally {
      setDeleteServiceTarget(null);
    }
  };

  // ── Add Category ─────────────────────────────────────────────────────────────
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await addCategory(newCatName);
      setNewCatName('');
      toast('Category added!');
    } catch {
      toast('Failed to add category.', 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await deleteCategory(id);
      toast('Category deleted.', 'info');
    } catch {
      toast('Failed to delete.', 'error');
    }
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="admin-dashboard">

      {/* ── Sidebar ── */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-icon">🌿</span>
          <span>Admin Panel</span>
        </div>

        <nav className="admin-nav">
          {[
            {
              id: 'projects', label: 'Projects', icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>)
            },
            {
              id: 'categories', label: 'Categories', icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659
                     1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095
                     0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16
                     3.66A2.25 2.25 0 009.568 3z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
                </svg>)
            },
            {
              id: 'team', label: 'Team', icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>)
            },
            {
              id: 'news', label: 'News', icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
                </svg>)
            },
            {
              id: 'clients', label: 'Clients', icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v14.25A2.25 2.25 0 006 19.5h12a2.25 2.25 0 002.25-2.25V3m-18 18h18M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h8.25c.621 0 1.125.504 1.125 1.125V21M3 3h18" />
                </svg>)
            },
            {
              id: 'inquiries', label: 'Inquiries', icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>)
            },
            {
              id: 'services', label: 'Services', icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 7.125C2.25 6.504 2.754 6 3.375 6h6c.621 0 1.125.504 1.125 1.125v3.75c0 .621-.504 1.125-1.125 1.125h-6a1.125 1.125 0 01-1.125-1.125v-3.75zM14.25 8.625c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v8.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 01-1.125-1.125v-8.25zM3.75 16.125c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v2.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 01-1.125-1.125v-2.25z" />
                </svg>)
            },
          ].map(tab => (
            <button
              key={tab.id}
              className={`admin-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}{tab.label}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user-badge">
            <div className="admin-avatar">{user?.email?.[0]?.toUpperCase()}</div>
            <span className="admin-email" title={user?.email}>{user?.email}</span>
          </div>
          <button className="admin-logout-btn" onClick={handleLogout}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25
                   2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15
                   M12 9l-3 3m0 0l3 3m-3-3h12.75"/>
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="admin-main">

        {/* Toast stack */}
        <div className="toast-stack" aria-live="polite">
          {toasts.map(t => (
            <div key={t.id} className={`admin-toast admin-toast--${t.type}`}>
              {t.type === 'success' && '✅ '}
              {t.type === 'error' && '❌ '}
              {t.type === 'info' && 'ℹ️ '}
              {t.message}
            </div>
          ))}
        </div>

        {/* ══ Projects Tab ══ */}
        {activeTab === 'projects' && (
          <>
            {/* Toolbar */}
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <h2 className="admin-page-title">
                  Projects
                  <span className="admin-badge">{visibleProjects.length}</span>
                </h2>
              </div>
              <div className="admin-toolbar-right">
                <div className="search-box">
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd"
                      d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817
                         4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                      clipRule="evenodd" />
                  </svg>
                  <input
                    type="search"
                    placeholder="Search projects…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="admin-filter-select"
                  value={filterCat}
                  onChange={e => setFilterCat(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <button
                  className="admin-btn-secondary"
                  onClick={() => setShowProjectOrderModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}>
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  List / Order
                </button>
                <button
                  className="admin-btn-primary"
                  onClick={() => setAddingModal(true)}
                >
                  + Add Project
                </button>
              </div>
            </div>

            {/* Project grid */}
            {visibleProjects.length === 0 ? (
              <div className="admin-empty">
                {searchQuery || filterCat !== 'all'
                  ? 'No projects match your search / filter.'
                  : 'No projects yet. Click "+ Add Project" to get started.'}
              </div>
            ) : (
              <div className="admin-project-grid">
                {visibleProjects.map(project => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    categories={categories}
                    onEdit={() => setEditProject(project)}
                    onDelete={() => setDeleteTarget(project.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* ══ Categories Tab ══ */}
        {activeTab === 'categories' && (
          <div className="admin-section">
            <div className="admin-toolbar" style={{ marginBottom: '20px', padding: 0, background: 'none' }}>
              <div className="admin-toolbar-left">
                <h2 className="admin-section-title" style={{ margin: 0 }}>Manage Categories</h2>
              </div>
              <div className="admin-toolbar-right">
                <button
                  className="admin-btn-secondary"
                  onClick={() => setShowCatOrderModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}>
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  List / Order
                </button>
              </div>
            </div>

            <form className="admin-form admin-form--inline" onSubmit={handleAddCategory}>
              <div className="admin-form-group" style={{ flex: 1 }}>
                <label htmlFor="new-cat-name">Category Name</label>
                <input
                  id="new-cat-name"
                  type="text"
                  placeholder="e.g. Residence Landscape Projects"
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="admin-btn-primary admin-btn--align-bottom"
              >
                Add Category
              </button>
            </form>

            <div className="admin-cat-list">
              {sortedCategories.length === 0 && (
                <div className="admin-empty">No categories yet.</div>
              )}
              {sortedCategories.map(cat => (
                <div className="admin-cat-item" key={cat.id}>
                  <div>
                    <span className="admin-cat-label">{cat.name}</span>
                    <code className="admin-cat-id">{cat.id}</code>
                  </div>
                  <button
                    className="admin-btn-danger"
                    onClick={() => handleDeleteCategory(cat.id)}
                    aria-label={`Delete ${cat.name}`}
                  >
                    🗑️ Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ Team Tab ══ */}
        {activeTab === 'team' && (
          <>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <h2 className="admin-page-title">
                  Our Team
                  <span className="admin-badge">{team.length}</span>
                </h2>
              </div>
              <div className="admin-toolbar-right">
                <button
                  className="admin-btn-secondary"
                  onClick={() => setShowTeamOrderModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}>
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  List / Order
                </button>
                <button
                  className="admin-btn-primary"
                  onClick={() => setAddingTeamModal(true)}
                >
                  + Add Team Member
                </button>
              </div>
            </div>

            {sortedTeam.length === 0 ? (
              <div className="admin-empty">No team members yet. Click "+ Add Team Member" to get started.</div>
            ) : (
              <div className="admin-project-grid">
                {sortedTeam.map(member => (
                  <TeamMemberCard
                    key={member.id}
                    member={member}
                    onEdit={() => setEditTeamMember(member)}
                    onDelete={() => setDeleteTeamTarget(member.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* ══ News Tab ══ */}
        {activeTab === 'news' && (
          <>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <h2 className="admin-page-title">
                  News Items
                  <span className="admin-badge">{visibleNews.length}</span>
                </h2>
              </div>
              <div className="admin-toolbar-right">
                <select
                  className="admin-filter-select"
                  value={filterNewsCat}
                  onChange={e => setFilterNewsCat(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  <option value={NEWS_CAT_RECENT}>Home Page News</option>
                  <option value={NEWS_CAT_PUBLICATIONS}>Recent Publication</option>
                  <option value={NEWS_CAT_INTERVIEWS}>Media Interview</option>
                  <option value={NEWS_CAT_ONLINE}>Online Feature</option>
                </select>
                <button
                  className="admin-btn-secondary"
                  onClick={() => setShowOrderModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}>
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  List / Order
                </button>
                <button
                  className="admin-btn-primary"
                  onClick={() => setAddingNewsModal(true)}
                >
                  + Add News Item
                </button>
              </div>
            </div>

            {visibleNews.length === 0 ? (
              <div className="admin-empty">
                {filterNewsCat !== 'all' 
                  ? 'No news items found for this category.' 
                  : 'No news items yet. Click "+ Add News Item" to get started.'}
              </div>
            ) : (
              <div className="admin-project-grid">
                {visibleNews.map(item => (
                  <NewsCard
                    key={item.id}
                    item={item}
                    onEdit={() => setEditNewsItem(item)}
                    onDelete={() => setDeleteNewsTarget(item.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* ══ Clients Tab ══ */}
        {activeTab === 'clients' && (
          <>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <h2 className="admin-page-title">
                  Client Logos
                  <span className="admin-badge">{sortedClients.length}</span>
                </h2>
              </div>
              <div className="admin-toolbar-right">
                <button
                  className="admin-btn-secondary"
                  onClick={() => setShowClientOrderModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}>
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  List / Order
                </button>
                <button
                  className="admin-btn-primary"
                  onClick={() => setAddingClientModal(true)}
                >
                  + Add Client Logo
                </button>
              </div>
            </div>

            {sortedClients.length === 0 ? (
              <div className="admin-empty">No client logos yet. Click "+ Add Client Logo" to get started.</div>
            ) : (
              <div className="admin-project-grid">
                {sortedClients.map(client => (
                  <ClientLogoCard
                    key={client.id}
                    client={client}
                    onDelete={() => setDeleteClientTarget(client.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
        {/* ══ Inquiries Tab ══ */}
        {activeTab === 'inquiries' && (
          <>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <h2 className="admin-page-title">
                  Contact Inquiries
                  <span className="admin-badge">{inquiries.length}</span>
                </h2>
              </div>
            </div>

            {inquiries.length === 0 ? (
              <div className="admin-empty">No inquiries yet. New contact form submissions will appear here.</div>
            ) : (
              <div className="admin-inquiry-list">
                {inquiries.map(inquiry => (
                  <div key={inquiry.id} className="admin-inquiry-card">
                    <div className="inquiry-header">
                      <div className="inquiry-user">
                        <h3>{inquiry.name}</h3>
                        <div className="inquiry-meta">
                          <span>📧 {inquiry.email}</span>
                          <span>📱 {inquiry.phone}</span>
                        </div>
                      </div>
                      <div className="inquiry-date">
                        {inquiry.createdAt?.toDate ? inquiry.createdAt.toDate().toLocaleString() : 'Just now'}
                      </div>
                    </div>
                    <div className="inquiry-message">
                      <p>{inquiry.message}</p>
                    </div>
                    <div className="inquiry-actions">
                      <button 
                        className="admin-btn-danger admin-btn-sm"
                        onClick={() => setDeleteInquiryTarget(inquiry.id)}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ══ Services Tab ══ */}
        {activeTab === 'services' && (
          <>
            <div className="admin-toolbar">
              <div className="admin-toolbar-left">
                <h2 className="admin-page-title">
                  Services
                  <span className="admin-badge">{services.length}</span>
                </h2>
              </div>
              <div className="admin-toolbar-right">
                <button
                  className="admin-btn-secondary"
                  onClick={() => setShowServiceOrderModal(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '16px' }}>
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  List / Order
                </button>
                <button
                  className="admin-btn-primary"
                  onClick={() => setAddingServiceModal(true)}
                >
                  + Add Service
                </button>
              </div>
            </div>

            {sortedServices.length === 0 ? (
              <div className="admin-empty">No services yet. Click "+ Add Service" to get started.</div>
            ) : (
              <div className="admin-project-grid">
                {sortedServices.map(service => (
                  <ServiceAdminCard
                    key={service.id}
                    service={service}
                    onEdit={() => setEditServiceTarget(service)}
                    onDelete={() => setDeleteServiceTarget(service.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* ══ Add Project Modal ══ */}
      {addingModal && (
        <ProjectFormModal
          mode="add"
          categories={categories}
          onClose={() => setAddingModal(false)}
          onSuccess={(msg) => { toast(msg); setAddingModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Edit Project Modal ══ */}
      {editProject && (
        <ProjectFormModal
          mode="edit"
          project={editProject}
          categories={categories}
          onClose={() => setEditProject(null)}
          onSuccess={(msg) => { toast(msg); setEditProject(null); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}



      {/* ══ Add Team Member Modal ══ */}
      {addingTeamModal && (
        <TeamFormModal
          mode="add"
          onClose={() => setAddingTeamModal(false)}
          onSuccess={(msg) => { toast(msg); setAddingTeamModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Edit Team Member Modal ══ */}
      {editTeamMember && (
        <TeamFormModal
          mode="edit"
          member={editTeamMember}
          onClose={() => setEditTeamMember(null)}
          onSuccess={(msg) => { toast(msg); setEditTeamMember(null); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Add News Modal ══ */}
      {addingNewsModal && (
        <NewsFormModal
          mode="add"
          onClose={() => setAddingNewsModal(false)}
          onSuccess={(msg) => { toast(msg); setAddingNewsModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Edit News Modal ══ */}
      {editNewsItem && (
        <NewsFormModal
          mode="edit"
          item={editNewsItem}
          onClose={() => setEditNewsItem(null)}
          onSuccess={(msg) => { toast(msg); setEditNewsItem(null); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ News Order Modal ══ */}
      {showOrderModal && (
        <NewsOrderModal
          news={news}
          onClose={() => setShowOrderModal(false)}
          onSuccess={(msg) => { toast(msg); setShowOrderModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Project Order Modal ══ */}
      {showProjectOrderModal && (
        <ProjectOrderModal
          projects={projects}
          categories={categories}
          onClose={() => setShowProjectOrderModal(false)}
          onSuccess={(msg) => { toast(msg); setShowProjectOrderModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Add Client Logo Modal ══ */}
      {addingClientModal && (
        <ClientLogoFormModal
          onClose={() => setAddingClientModal(false)}
          onSuccess={(msg) => { toast(msg); setAddingClientModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Team Order Modal ══ */}
      {showTeamOrderModal && (
        <TeamOrderModal
          team={team}
          onClose={() => setShowTeamOrderModal(false)}
          onSuccess={(msg) => { toast(msg); setShowTeamOrderModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Add Service Modal ══ */}
      {addingServiceModal && (
        <ServiceFormModal
          mode="add"
          onClose={() => setAddingServiceModal(false)}
          onSuccess={(msg) => { toast(msg); setAddingServiceModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Edit Service Modal ══ */}
      {editServiceTarget && (
        <ServiceFormModal
          mode="edit"
          service={editServiceTarget}
          onClose={() => setEditServiceTarget(null)}
          onSuccess={(msg) => { toast(msg); setEditServiceTarget(null); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Service Order Modal ══ */}
      {showServiceOrderModal && (
        <ServiceOrderModal
          services={services}
          onClose={() => setShowServiceOrderModal(false)}
          onSuccess={(msg) => { toast(msg); setShowServiceOrderModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Client Order Modal ══ */}
      {showClientOrderModal && (
        <ClientOrderModal
          clients={clients}
          onClose={() => setShowClientOrderModal(false)}
          onSuccess={(msg) => { toast(msg); setShowClientOrderModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Confirm Delete Modals ══ */}
      {deleteTarget && (
        <Modal title="⚠️ Confirm Delete" onClose={() => setDeleteTarget(null)}>
          <p>Are you sure you want to delete this project? This action cannot be undone.</p>
          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <button className="admin-btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
            <button className="admin-btn-danger" onClick={confirmDelete}>Delete Project</button>
          </div>
        </Modal>
      )}

      {deleteTeamTarget && (
        <Modal title="⚠️ Confirm Delete" onClose={() => setDeleteTeamTarget(null)}>
          <p>Remove this team member?</p>
          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <button className="admin-btn-secondary" onClick={() => setDeleteTeamTarget(null)}>Cancel</button>
            <button className="admin-btn-danger" onClick={confirmDeleteTeam}>Remove Member</button>
          </div>
        </Modal>
      )}

      {deleteNewsTarget && (
        <Modal title="⚠️ Confirm Delete" onClose={() => setDeleteNewsTarget(null)}>
          <p>Delete this news item?</p>
          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <button className="admin-btn-secondary" onClick={() => setDeleteNewsTarget(null)}>Cancel</button>
            <button className="admin-btn-danger" onClick={confirmDeleteNews}>Delete News</button>
          </div>
        </Modal>
      )}

      {deleteClientTarget && (
        <Modal title="⚠️ Confirm Delete" onClose={() => setDeleteClientTarget(null)}>
          <p>Remove this client logo?</p>
          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <button className="admin-btn-secondary" onClick={() => setDeleteClientTarget(null)}>Cancel</button>
            <button className="admin-btn-danger" onClick={confirmDeleteClient}>Remove Logo</button>
          </div>
        </Modal>
      )}

      {deleteInquiryTarget && (
        <Modal title="⚠️ Confirm Delete" onClose={() => setDeleteInquiryTarget(null)}>
          <p>Delete this inquiry?</p>
          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <button className="admin-btn-secondary" onClick={() => setDeleteInquiryTarget(null)}>Cancel</button>
            <button className="admin-btn-danger" onClick={confirmDeleteInquiry}>Delete Inquiry</button>
          </div>
        </Modal>
      )}

      {deleteServiceTarget && (
        <Modal title="⚠️ Confirm Delete" onClose={() => setDeleteServiceTarget(null)}>
          <p>Are you sure you want to delete this service? This will remove it from the home page.</p>
          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <button className="admin-btn-secondary" onClick={() => setDeleteServiceTarget(null)}>Cancel</button>
            <button className="admin-btn-danger" onClick={confirmDeleteService}>Delete Service</button>
          </div>
        </Modal>
      )}

      {/* ══ Category Order Modal ══ */}
      {showCatOrderModal && (
        <CategoryOrderModal
          categories={categories}
          onClose={() => setShowCatOrderModal(false)}
          onSuccess={(msg) => { toast(msg); setShowCatOrderModal(false); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* ══ Delete Client Confirmation Modal ══ */}
      {deleteClientTarget && (
        <Modal title="Confirm Remove" onClose={() => setDeleteClientTarget(null)}>
          <p className="modal-confirm-text">
            Are you sure you want to remove this client logo?
            <br />
            <span className="modal-confirm-sub">This action cannot be undone.</span>
          </p>
          <div className="modal-actions">
            <button className="admin-btn-secondary" onClick={() => setDeleteClientTarget(null)}>
              Cancel
            </button>
            <button className="admin-btn-danger" onClick={confirmDeleteClient}>
              Yes, Remove
            </button>
          </div>
        </Modal>
      )}

      {/* ══ Delete News Confirmation Modal ══ */}
      {deleteNewsTarget && (
        <Modal title="Confirm Delete" onClose={() => setDeleteNewsTarget(null)}>
          <p className="modal-confirm-text">
            Are you sure you want to delete this news item?
            <br />
            <span className="modal-confirm-sub">This action cannot be undone.</span>
          </p>
          <div className="modal-actions">
            <button className="admin-btn-secondary" onClick={() => setDeleteNewsTarget(null)}>
              Cancel
            </button>
            <button className="admin-btn-danger" onClick={confirmDeleteNews}>
              Yes, Delete
            </button>
          </div>
        </Modal>
      )}

      {/* ══ Delete Inquiry Confirmation Modal ══ */}
      {deleteInquiryTarget && (
        <Modal title="Confirm Delete" onClose={() => setDeleteInquiryTarget(null)}>
          <p className="modal-confirm-text">
            Are you sure you want to delete this inquiry?
            <br />
            <span className="modal-confirm-sub">This action cannot be undone.</span>
          </p>
          <div className="modal-actions">
            <button className="admin-btn-secondary" onClick={() => setDeleteInquiryTarget(null)}>
              Cancel
            </button>
            <button className="admin-btn-danger" onClick={confirmDeleteInquiry}>
              Yes, Delete
            </button>
          </div>
        </Modal>
      )}

      {/* ══ Delete Team Confirmation Modal ══ */}
      {deleteTeamTarget && (
        <Modal title="Confirm Remove" onClose={() => setDeleteTeamTarget(null)}>
          <p className="modal-confirm-text">
            Are you sure you want to remove this team member?
            <br />
            <span className="modal-confirm-sub">This action cannot be undone.</span>
          </p>
          <div className="modal-actions">
            <button className="admin-btn-secondary" onClick={() => setDeleteTeamTarget(null)}>
              Cancel
            </button>
            <button className="admin-btn-danger" onClick={confirmDeleteTeam}>
              Yes, Remove
            </button>
          </div>
        </Modal>
      )}

      {/* ══ Delete Confirmation Modal ══ */}
      {deleteTarget && (
        <Modal title="Confirm Delete" onClose={() => setDeleteTarget(null)}>
          <p className="modal-confirm-text">
            Are you sure you want to delete this project?
            <br />
            <span className="modal-confirm-sub">This action cannot be undone.</span>
          </p>
          <div className="modal-actions">
            <button className="admin-btn-secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button className="admin-btn-danger" onClick={confirmDelete}>
              Yes, Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── ProjectCard ─────────────────────────────────────────────────────────────
const ProjectCard = ({ project, categories, onEdit, onDelete }) => {
  const catName = categories.find(c => c.id === project.categoryId)?.name || project.categoryId || '—';
  const createdAt = project.createdAt?.toDate?.()?.toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  }) ?? '—';

  // Support both images[] array and legacy imageUrl string
  const cover = project.images?.[0] ?? project.imageUrl ?? '';
  const extraCount = (project.images?.length ?? 0) - 1;

  return (
    <div className="admin-project-card">
      {cover ? (
        <div style={{ position: 'relative' }}>
          <img
            src={cover}
            alt={project.title}
            className="admin-project-img"
            loading="lazy"
          />
          {extraCount > 0 && (
            <div style={{
              position: 'absolute', bottom: '6px', right: '6px',
              background: 'rgba(0,0,0,0.65)', color: '#fff',
              borderRadius: '12px', padding: '2px 8px', fontSize: '0.75rem',
            }}>
              +{extraCount} more
            </div>
          )}
        </div>
      ) : (
        <div className="admin-project-img admin-project-img--placeholder">No Image</div>
      )}
      <div className="admin-project-info">
        <div className="admin-project-meta">
          <span className="admin-project-cat">{catName}</span>
          <span className="admin-project-date">{createdAt}</span>
        </div>
        <h3 className="admin-project-title">{project.title}</h3>
        {project.location && (
          <p className="admin-project-location" style={{ fontSize: '0.85rem', color: 'var(--color-accent)', marginBottom: '8px', fontWeight: '500' }}>
            📍 {project.location}
          </p>
        )}
        {project.description && (
          <p className="admin-project-desc">{project.description}</p>
        )}
        <div className="admin-project-actions">
          <button className="admin-btn-edit" onClick={onEdit}>✏️ Edit</button>
          <button className="admin-btn-danger" onClick={onDelete}>🗑️ Delete</button>
        </div>
      </div>
    </div>
  );
};

// ─── ProjectFormModal ─────────────────────────────────────────────────────────
const ProjectFormModal = ({ mode, project, categories, onClose, onSuccess, onError }) => {

  const [form, setForm] = useState({
    title: project?.title ?? '',
    location: project?.location ?? '',
    description: project?.description ?? '',
    categoryId: project?.categoryId ?? '',
  });

  // Each entry: { type: 'url'|'file', preview: string, file?: File }
  const initImages = () => {
    const existing = project?.images ?? (project?.imageUrl ? [project.imageUrl] : []);
    return existing.map(url => ({ id: genId(), type: 'url', preview: url, file: null }));
  };
  const [images, setImages] = useState(initImages);
  const [urlInput, setUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  // Add image by URL
  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setImages(prev => [...prev, { id: genId(), type: 'url', preview: trimmed, file: null }]);
    setUrlInput('');
  };

  // Add images via file picker (multiple)
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files ?? []);
    if (files.some(f => !f.type.startsWith('image/'))) {
      onError('Only image files are allowed.');
      return;
    }
    const newEntries = files.map(file => ({
      id: genId(),
      type: 'file',
      preview: URL.createObjectURL(file),
      file,
    }));
    setImages(prev => [...prev, ...newEntries]);
    e.target.value = '';
  };

  // Remove individual image
  const handleRemove = (idx) => {
    setImages(prev => {
      const copy = [...prev];
      if (copy[idx].type === 'file') URL.revokeObjectURL(copy[idx].preview);
      copy.splice(idx, 1);
      return copy;
    });
  };

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) return onError('Add at least one image.');

    setSaving(true);

    try {
      const urlEntries = images.filter(i => i.type === 'url');
      const fileEntries = images.filter(i => i.type === 'file');

      // Step 1 — Upload local files to Supabase Storage
      let uploadedUrls = [];
      if (fileEntries.length > 0) {
        console.log('[handleSubmit] Uploading', fileEntries.length, 'file(s) to Supabase…');
        uploadedUrls = await uploadImagesToSupabase(fileEntries.map(i => i.file), 'projects');
        console.log('[handleSubmit] ✅ Supabase uploads resolved. URLs:', uploadedUrls);
      }

      // Step 2 — Rebuild final ordered URL list (preserves user ordering)
      let uploadIdx = 0;
      const finalImages = images.map(entry =>
        entry.type === 'url' ? entry.preview : uploadedUrls[uploadIdx++]
      );
      console.log('[handleSubmit] Final image list:', finalImages);

      // Step 3 — Save to Firestore
      const payload = {
        title: form.title.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        categoryId: form.categoryId,
        images: finalImages,
        imageUrl: finalImages[0] ?? null, // backward-compat cover
      };
      console.log('[handleSubmit] Saving payload to Firestore:', payload);

      if (mode === 'edit') {
        await updateProject(project.id, payload);
        console.log('[handleSubmit] ✅ Project updated.');
        onSuccess('Project updated!');
      } else {
        await addProject(payload);
        console.log('[handleSubmit] ✅ Project added.');
        onSuccess('Project added!');
      }
    } catch (err) {
      console.error('[handleSubmit] ❌ UPLOAD/SAVE ERROR:', err);
      onError('Upload failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={mode === 'edit' ? '✏️ Edit Project' : '➕ Add New Project'} onClose={onClose}>
      <form className="admin-form" onSubmit={handleSubmit}>

        {/* Title + Category */}
        <div className="admin-form-row">
          <div className="admin-form-group">
            <label htmlFor="pf-title">Project Title *</label>
            <input id="pf-title" type="text"
              placeholder="e.g. Mr. Thrimurthy Landscape"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              required
            />
          </div>
          <div className="admin-form-group">
            <label htmlFor="pf-location">Location</label>
            <input id="pf-location" type="text"
              placeholder="e.g. Palakkad"
              value={form.location}
              onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
            />
          </div>
          <div className="admin-form-group">
            <label htmlFor="pf-category">Category *</label>
            <select id="pf-category" value={form.categoryId}
              onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
              required
            >
              <option value="">— Select Category —</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Description */}
        <div className="admin-form-group">
          <label htmlFor="pf-desc">Description</label>
          <textarea id="pf-desc" rows={3}
            placeholder="Brief description of the project…"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
        </div>

        {/* Images */}
        <div className="admin-form-group">
          <label>
            Images * <span style={{ opacity: 0.5, fontWeight: 400 }}>({images.length} added — first is the cover)</span>
          </label>

          {/* URL row */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input type="url" placeholder="Paste image URL and click Add…"
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddUrl())}
              style={{ flex: 1 }}
            />
            <button type="button" onClick={handleAddUrl}
              className="admin-btn-secondary"
              style={{ whiteSpace: 'nowrap', padding: '0 14px' }}>
              + Add URL
            </button>
          </div>

          {/* File upload zone */}
          <input ref={fileInputRef} type="file" accept="image/*" multiple
            style={{ display: 'none' }} onChange={handleFileChange} />
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '2px dashed rgba(61,122,94,0.5)', borderRadius: '10px',
              padding: '18px', textAlign: 'center', cursor: 'pointer',
              color: 'rgba(232,237,233,0.5)', fontSize: '0.88rem',
              background: 'rgba(61,122,94,0.04)', transition: 'border-color 0.2s',
            }}
            onMouseOver={e => e.currentTarget.style.borderColor = '#3d7a5e'}
            onMouseOut={e => e.currentTarget.style.borderColor = 'rgba(61,122,94,0.5)'}
          >
            📷 Click to upload photos (multiple allowed)
          </div>
        </div>

        {/* Image previews list with Reorder */}
        {images.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <p style={{ fontSize: '0.75rem', color: 'rgba(232,237,233,0.5)', marginBottom: '10px' }}>
              ↔️ Drag images left/right to change order. The first image is the <strong>Primary Cover</strong>.
            </p>
            <Reorder.Group
              axis="x"
              values={images}
              onReorder={setImages}
              style={{
                display: 'flex',
                gap: '12px',
                overflowX: 'auto',
                padding: '10px 4px 20px 4px',
                scrollSnapType: 'x mandatory'
              }}
            >
              {images.map((img, idx) => (
                <Reorder.Item
                  key={img.id}
                  value={img}
                  style={{
                    flex: '0 0 110px',
                    position: 'relative',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    aspectRatio: '1',
                    border: idx === 0 ? '3px solid #3d7a5e' : '1px solid rgba(255,255,255,0.1)',
                    cursor: 'grab',
                    background: 'rgba(255,255,255,0.02)',
                    zIndex: images.length - idx
                  }}
                  whileDrag={{ 
                    scale: 1.1, 
                    boxShadow: '0 12px 28px rgba(0,0,0,0.4)', 
                    cursor: 'grabbing',
                    zIndex: 100 
                  }}
                >
                  <img
                    src={img.preview}
                    alt={`img-${idx}`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
                  />
                  {idx === 0 && (
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      background: 'rgba(61,122,94,0.9)',
                      color: '#fff', fontSize: '0.6rem', fontWeight: 'bold',
                      textAlign: 'center', padding: '4px 2px'
                    }}>
                      COVER
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleRemove(idx); }}
                    style={{
                      position: 'absolute', top: '4px', right: '4px',
                      background: 'rgba(239,68,68,0.95)', border: 'none',
                      borderRadius: '50%', width: '22px', height: '22px',
                      cursor: 'pointer', color: '#fff', fontSize: '0.8rem',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      zIndex: 20
                    }}
                    aria-label="Remove"
                  >
                    ×
                  </button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </div>
        )}

        {/* Upload progress — shown as indeterminate bar while saving */}
        {saving && (
          <div>
            <div style={{ height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{
                height: '100%', width: '100%', background: '#3d7a5e',
                animation: 'indeterminate-bar 1.4s ease infinite',
                transformOrigin: 'left',
              }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'rgba(232,237,233,0.5)', marginTop: '4px' }}>
              Uploading and saving… please wait
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="modal-actions">
          <button type="button" className="admin-btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            {saving ? <><span className="btn-spinner" /> Saving…</> : mode === 'edit' ? 'Update Project' : 'Add Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ─── TeamMemberCard ──────────────────────────────────────────────────────────
const TeamMemberCard = ({ member, onEdit, onDelete }) => {
  return (
    <div className="admin-project-card">
      {member.image ? (
        <img src={member.image} alt={member.name} className="admin-project-img" loading="lazy" />
      ) : (
        <div className="admin-project-img admin-project-img--placeholder">No Photo</div>
      )}
      <div className="admin-project-info">
        <h3 className="admin-project-title" style={{ marginTop: '0' }}>{member.name}</h3>
        <p className="admin-project-cat" style={{ color: 'var(--color-accent)', fontWeight: '600' }}>{member.role}</p>
        <div className="admin-project-actions" style={{ marginTop: '12px' }}>
          <button className="admin-btn-edit" onClick={onEdit}>✏️ Edit</button>
          <button className="admin-btn-danger" onClick={onDelete}>🗑️ Remove</button>
        </div>
      </div>
    </div>
  );
};

// ─── TeamFormModal ────────────────────────────────────────────────────────────
const TeamFormModal = ({ mode, member, onClose, onSuccess, onError }) => {
  const [form, setForm] = useState({
    name: member?.name ?? '',
    role: member?.role ?? '',
    image: member?.image ?? '',
    isFounder: member?.isFounder ?? false,
    description: member?.description ?? '',
  });
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return onError('Only images allowed.');

    setSaving(true);
    try {
      const [url] = await uploadImagesToSupabase([file], 'team');
      setForm(prev => ({ ...prev, image: url }));
      // onSuccess('Photo uploaded!'); // Removed to prevent premature closing of the modal
    } catch (err) {
      onError('Upload failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.role) return onError('Name and Role are required.');

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        role: form.role.trim(),
        image: form.image,
        isFounder: form.isFounder,
        description: form.description.trim(),
      };

      if (mode === 'edit') {
        await updateTeamMember(member.id, payload);
        onSuccess('Member updated!');
      } else {
        await addTeamMember(payload);
        onSuccess('Member added!');
      }
    } catch (err) {
      onError('Save failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={mode === 'edit' ? '✏️ Edit Member' : '➕ Add Team Member'} onClose={onClose}>
      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-form-group">
          <label>Member Photo</label>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            {form.image ? (
              <img src={form.image} alt="Preview" style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #3d7a5e' }} />
            ) : (
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', border: '2px dashed rgba(255,255,255,0.1)' }}>👤</div>
            )}
            <div style={{ flex: 1 }}>
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />
              <button type="button" className="admin-btn-secondary" onClick={() => fileInputRef.current.click()} disabled={saving}>
                {form.image ? 'Change Photo' : 'Upload Photo'}
              </button>
              <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', marginTop: '4px' }}>Recommended: Square image</p>
            </div>
          </div>
        </div>

        <div className="admin-form-group">
          <label htmlFor="tm-name">Full Name *</label>
          <input id="tm-name" type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
        </div>

        <div className="admin-form-group">
          <label htmlFor="tm-role">Role / Designation *</label>
          <input id="tm-role" type="text" placeholder="e.g. Principal Architect" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} required />
        </div>

        <div className="admin-form-group">
          <label htmlFor="tm-desc">Description / Bio</label>
          <textarea id="tm-desc" rows={4} placeholder="Enter member biography or description..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
        </div>

        <div className="admin-form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
          <input
            id="tm-founder"
            type="checkbox"
            checked={form.isFounder}
            onChange={e => setForm(f => ({ ...f, isFounder: e.target.checked }))}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          <label htmlFor="tm-founder" style={{ cursor: 'pointer', marginBottom: 0, textTransform: 'none' }}>
            Is Founder / Core Team Member? (Shown in Founders section)
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="admin-btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : mode === 'edit' ? 'Update Member' : 'Add Member'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ─── NewsCard ─────────────────────────────────────────────────────────────────
const NewsCard = ({ item, onEdit, onDelete }) => {
  const getCatLabel = (cat) => {
    switch (cat) {
      case NEWS_CAT_RECENT: return 'Home News';
      case NEWS_CAT_PUBLICATIONS: return 'Publication';
      case NEWS_CAT_INTERVIEWS: return 'Interview';
      case NEWS_CAT_ONLINE: return 'Online Feature';
      default: return 'News';
    }
  };

  return (
    <div className="admin-project-card">
      {item.image ? (
        <img src={item.image} alt={item.title} className="admin-project-img" loading="lazy" />
      ) : (
        <div className="admin-project-img admin-project-img--placeholder">No Image</div>
      )}
      <div className="admin-project-info">
        <div className="admin-project-meta">
          <span className="admin-project-cat" style={{ background: 'var(--color-accent)', color: '#fff' }}>
            {getCatLabel(item.category)}
          </span>
          <span className="admin-project-date">{item.date}</span>
        </div>
        <h3 className="admin-project-title" style={{ marginTop: '8px' }}>{item.title}</h3>
        <p className="admin-project-desc">{item.text}</p>
        {item.link && (
          <p className="admin-project-desc" style={{ fontSize: '0.75rem', opacity: 0.6, marginTop: '4px' }}>
            🔗 {item.link}
          </p>
        )}
        <div className="admin-project-actions">
          <button className="admin-btn-edit" onClick={onEdit}>✏️ Edit</button>
          <button className="admin-btn-danger" onClick={onDelete}>🗑️ Delete</button>
        </div>
      </div>
    </div>
  );
};

// ─── NewsFormModal ────────────────────────────────────────────────────────────
const NewsFormModal = ({ mode, item, onClose, onSuccess, onError }) => {
  const [form, setForm] = useState({
    category: item?.category ?? NEWS_CAT_PUBLICATIONS,
    title: item?.title ?? '',
    date: item?.date ?? new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, ' / '),
    text: item?.text ?? '',
    link: item?.link ?? '',
  });
  const [image, setImage] = useState({ type: 'url', preview: item?.image ?? '', file: null });
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const isRecentNews = form.category === NEWS_CAT_RECENT;
  const isInterviewOrOnline = form.category === NEWS_CAT_INTERVIEWS || form.category === NEWS_CAT_ONLINE;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return onError('Only image files are allowed.');
    setImage({ type: 'file', preview: URL.createObjectURL(file), file });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      let imageUrl = image.preview;
      // Only upload if it's not Recent News (as requested)
      if (!isRecentNews && image.type === 'file' && image.file) {
        imageUrl = await uploadImageToSupabase(image.file, 'news');
      }

      const payload = { 
        ...form, 
        image: isRecentNews ? null : imageUrl,
        link: isRecentNews || form.category === NEWS_CAT_PUBLICATIONS ? null : form.link 
      };

      if (mode === 'edit') {
        await updateNews(item.id, payload);
        onSuccess('News item updated!');
      } else {
        await addNews(payload);
        onSuccess('News item added!');
      }
    } catch (err) {
      onError('Action failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={mode === 'edit' ? '✏️ Edit News' : '➕ Add News'} onClose={onClose}>
      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-form-group">
          <label>Category *</label>
          <select 
            value={form.category} 
            onChange={e => setForm({ ...form, category: e.target.value })}
            required
          >
            <option value={NEWS_CAT_RECENT}>Home Page - Recent News</option>
            <option value={NEWS_CAT_PUBLICATIONS}>News Page - Recent Publication</option>
            <option value={NEWS_CAT_INTERVIEWS}>News Page - Media Interview</option>
            <option value={NEWS_CAT_ONLINE}>News Page - Online Feature</option>
          </select>
        </div>

        <div className="admin-form-group">
          <label>{isRecentNews ? 'News Number (e.g. 01) *' : 'News Title *'}</label>
          <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
        </div>

        <div className="admin-form-group">
          <label>Date (e.g. 16 / 01 / 2025)</label>
          <input type="text" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        </div>

        <div className="admin-form-group">
          <label>Description / Text</label>
          <textarea rows={4} value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} />
        </div>

        {!isRecentNews && (
          <div className="admin-form-group">
            <label>News Image *</label>
            <div 
              className="image-upload-zone"
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed rgba(61,122,94,0.5)', borderRadius: '10px',
                padding: '20px', textAlign: 'center', cursor: 'pointer',
                background: 'rgba(61,122,94,0.04)', marginBottom: '12px'
              }}
            >
              {image.preview ? (
                <img src={image.preview} alt="Preview" style={{ maxHeight: '120px', borderRadius: '6px' }} />
              ) : (
                <span style={{ opacity: 0.6 }}>📷 Click to upload news photo</span>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />
          </div>
        )}

        {isInterviewOrOnline && (
          <div className="admin-form-group">
            <label>External Link (e.g. Youtube/Website Link) *</label>
            <input 
              type="url" 
              placeholder="https://..." 
              value={form.link} 
              onChange={e => setForm({ ...form, link: e.target.value })} 
              required 
            />
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="admin-btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : mode === 'edit' ? 'Update News' : 'Add News'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ─── NewsOrderModal ───────────────────────────────────────────────────────────
const NewsOrderModal = ({ news, onClose, onSuccess, onError }) => {
  const [activeOrderCat, setActiveOrderCat] = useState(NEWS_CAT_PUBLICATIONS);
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Filter items by selected category and sort them by current order/createdAt
    const filtered = news
      .filter(n => n.category === activeOrderCat)
      .sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
      });
    setItems(filtered);
  }, [activeOrderCat, news]);

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      // Map new order based on current index in the list
      const updates = items.map((item, index) => ({
        id: item.id,
        order: index + 1 // 1-based ordering
      }));
      await updateNewsOrder(updates);
      onSuccess('Order updated successfully!');
    } catch (err) {
      onError('Failed to save order: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="📦 Manage News Order" onClose={onClose}>
      <div className="admin-form">
        <div className="admin-form-group">
          <label>Select Category to Reorder</label>
          <select 
            value={activeOrderCat} 
            onChange={e => setActiveOrderCat(e.target.value)}
            disabled={saving}
          >
            <option value={NEWS_CAT_RECENT}>Home Page News</option>
            <option value={NEWS_CAT_PUBLICATIONS}>Recent Publication</option>
            <option value={NEWS_CAT_INTERVIEWS}>Media Interview</option>
            <option value={NEWS_CAT_ONLINE}>Online Feature</option>
          </select>
          <p style={{ fontSize: '0.75rem', opacity: 0.6, marginTop: '8px' }}>
            💡 Drag items up or down to change their display order on the website.
          </p>
        </div>

        <div className="admin-reorder-list-container" style={{ 
          maxHeight: '400px', 
          overflowY: 'auto', 
          background: 'rgba(255,255,255,0.02)',
          borderRadius: '12px',
          padding: '10px'
        }}>
          {items.length === 0 ? (
            <div className="admin-empty" style={{ padding: '40px 0' }}>No items in this category.</div>
          ) : (
            <Reorder.Group axis="y" values={items} onReorder={setItems} className="admin-reorder-list">
              {items.map(item => (
                <Reorder.Item key={item.id} value={item} className="admin-reorder-item">
                  <div className="reorder-handle">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M8 9h8M8 15h8" />
                    </svg>
                  </div>
                  <div className="reorder-content">
                    <span className="reorder-title">{item.title}</span>
                    <span className="reorder-date">{item.date}</span>
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )}
        </div>

        <div className="modal-actions" style={{ marginTop: '24px' }}>
          <button type="button" className="admin-btn-secondary" onClick={onClose} disabled={saving}>
            Close
          </button>
          <button 
            type="button" 
            className="admin-btn-primary" 
            onClick={handleSaveOrder} 
            disabled={saving || items.length < 2}
          >
            {saving ? 'Saving...' : 'Save New Order'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── ProjectOrderModal ────────────────────────────────────────────────────────
const ProjectOrderModal = ({ projects, categories, onClose, onSuccess, onError }) => {
  const [activeCat, setActiveCat] = useState('all');
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const filtered = projects
      .filter(p => activeCat === 'all' || p.categoryId === activeCat)
      .sort((a, b) => {
        const orderA = a.order ?? 999;
        const orderB = b.order ?? 999;
        if (orderA !== orderB) return orderA - orderB;
        return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
      });
    setItems(filtered);
  }, [activeCat, projects]);

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      const updates = items.map((item, index) => ({ id: item.id, order: index + 1 }));
      await updateProjectsOrder(updates);
      onSuccess('Projects order updated!');
    } catch (err) {
      onError('Failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="📦 Project Display Order" onClose={onClose}>
      <div className="admin-form">
        <div className="admin-form-group">
          <label>Filter by Category</label>
          <select value={activeCat} onChange={e => setActiveCat(e.target.value)}>
            <option value="all">All Projects</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="admin-reorder-list-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <Reorder.Group axis="y" values={items} onReorder={setItems} className="admin-reorder-list">
            {items.map(item => (
              <Reorder.Item key={item.id} value={item} className="admin-reorder-item">
                <div className="reorder-handle">⠿</div>
                <div className="reorder-content">
                  <span className="reorder-title">{item.title}</span>
                </div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
        <div className="modal-actions" style={{ marginTop: '20px' }}>
          <button className="admin-btn-secondary" onClick={onClose} disabled={saving}>Close</button>
          <button className="admin-btn-primary" onClick={handleSaveOrder} disabled={saving || items.length < 2}>
            {saving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── TeamOrderModal ───────────────────────────────────────────────────────────
const TeamOrderModal = ({ team, onClose, onSuccess, onError }) => {
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const sorted = [...team].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
    });
    setItems(sorted);
  }, [team]);

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      const updates = items.map((item, index) => ({ id: item.id, order: index + 1 }));
      await updateTeamOrder(updates);
      onSuccess('Team order updated!');
    } catch (err) {
      onError('Failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="👥 Team Display Order" onClose={onClose}>
      <div className="admin-form">
        <p style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '15px' }}>Drag members to change their sequence in the "About Us" section.</p>
        <div className="admin-reorder-list-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <Reorder.Group axis="y" values={items} onReorder={setItems} className="admin-reorder-list">
            {items.map(item => (
              <Reorder.Item key={item.id} value={item} className="admin-reorder-item">
                <div className="reorder-handle">⠿</div>
                <div className="reorder-content">
                  <span className="reorder-title">{item.name}</span>
                  <span className="reorder-date">{item.role}</span>
                </div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
        <div className="modal-actions" style={{ marginTop: '20px' }}>
          <button className="admin-btn-secondary" onClick={onClose} disabled={saving}>Close</button>
          <button className="admin-btn-primary" onClick={handleSaveOrder} disabled={saving || items.length < 2}>
            {saving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── CategoryOrderModal ───────────────────────────────────────────────────────
const CategoryOrderModal = ({ categories, onClose, onSuccess, onError }) => {
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const sorted = [...categories].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.name?.localeCompare(b.name);
    });
    setItems(sorted);
  }, [categories]);

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      const updates = items.map((item, index) => ({ id: item.id, order: index + 1 }));
      await updateCategoriesOrder(updates);
      onSuccess('Category order updated!');
    } catch (err) {
      onError('Failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="📂 Category List Order" onClose={onClose}>
      <div className="admin-form">
        <p style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '15px' }}>Drag to change how categories appear in filter dropdowns.</p>
        <div className="admin-reorder-list-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <Reorder.Group axis="y" values={items} onReorder={setItems} className="admin-reorder-list">
            {items.map(item => (
              <Reorder.Item key={item.id} value={item} className="admin-reorder-item">
                <div className="reorder-handle">⠿</div>
                <div className="reorder-content">
                  <span className="reorder-title">{item.name}</span>
                </div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
        <div className="modal-actions" style={{ marginTop: '20px' }}>
          <button className="admin-btn-secondary" onClick={onClose} disabled={saving}>Close</button>
          <button className="admin-btn-primary" onClick={handleSaveOrder} disabled={saving || items.length < 2}>
            {saving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── ClientLogoCard ──────────────────────────────────────────────────────────
const ClientLogoCard = ({ client, onDelete }) => {
  return (
    <div className="admin-project-card">
      <div style={{ position: 'relative', paddingTop: '10px' }}>
        <img src={client.imageUrl} alt="Client Logo" className="admin-project-img" style={{ objectFit: 'contain', background: 'white', padding: '10px' }} loading="lazy" />
      </div>
      <div className="admin-project-info" style={{ padding: '12px' }}>
        <div className="admin-project-actions" style={{ justifyContent: 'center' }}>
          <button className="admin-btn-danger" onClick={onDelete} style={{ width: '100%' }}>🗑️ Remove</button>
        </div>
      </div>
    </div>
  );
};

// ─── ClientLogoFormModal ───────────────────────────────────────────────────────
const ClientLogoFormModal = ({ onClose, onSuccess, onError }) => {
  const [images, setImages] = useState([]); // Array of { preview, file }
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files ?? []);
    if (files.some(f => !f.type.startsWith('image/'))) {
      onError('Only image files are allowed.');
      return;
    }
    
    const newEntries = files.map(file => ({
      preview: URL.createObjectURL(file),
      file,
    }));
    
    setImages(prev => [...prev, ...newEntries]);
    e.target.value = '';
  };

  const handleRemove = (idx) => {
    setImages(prev => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[idx].preview);
      copy.splice(idx, 1);
      return copy;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) return onError('Please select at least one image.');
    setSaving(true);

    try {
      const uploadPromises = images.map(img => uploadImageToSupabase(img.file, 'clients'));
      const urls = await Promise.all(uploadPromises);

      // Add each logo as a separate document
      const savePromises = urls.map(url => addClientLogo({ imageUrl: url }));
      await Promise.all(savePromises);

      onSuccess(`${images.length} logo(s) added!`);
    } catch (err) {
      onError('Action failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="➕ Add Client Logos" onClose={onClose}>
      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-form-group">
          <label>Select Logos * <span style={{ opacity: 0.5, fontWeight: 400 }}>({images.length} selected)</span></label>
          <div 
            className="image-upload-zone"
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '2px dashed rgba(61,122,94,0.5)', borderRadius: '10px',
              padding: '30px', textAlign: 'center', cursor: 'pointer',
              background: 'rgba(61,122,94,0.04)', marginBottom: '12px'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <span style={{ fontSize: '2rem' }}>📷</span>
              <span style={{ opacity: 0.6 }}>Click to upload multiple client logos</span>
            </div>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFileChange} />
        </div>

        {/* Previews grid */}
        {images.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
            gap: '10px',
            marginBottom: '20px',
            maxHeight: '200px',
            overflowY: 'auto',
            padding: '10px',
            background: 'rgba(0,0,0,0.1)',
            borderRadius: '8px'
          }}>
            {images.map((img, idx) => (
              <div key={idx} style={{ position: 'relative', aspectRatio: '1', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
                <img src={img.preview} alt={`preview-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'contain', background: 'white', padding: '5px' }} />
                <button 
                  type="button" 
                  onClick={() => handleRemove(idx)}
                  style={{
                    position: 'absolute', top: '2px', right: '2px',
                    background: 'rgba(239,68,68,0.9)', border: 'none',
                    borderRadius: '50%', width: '18px', height: '18px',
                    color: 'white', fontSize: '12px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}
                >×</button>
              </div>
            ))}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="admin-btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            {saving ? 'Uploading...' : 'Add Logos'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ─── ServiceAdminCard ────────────────────────────────────────────────────────
const ServiceAdminCard = ({ service, onEdit, onDelete }) => {
  return (
    <div className="admin-project-card">
      <div className="admin-project-img-wrapper">
        <img src={service.images?.[0]} alt={service.title} className="admin-project-img" loading="lazy" />
        <div className="admin-project-badge">{service.images?.length || 0} Photos</div>
      </div>
      <div className="admin-project-info">
        <h3 className="admin-project-title">{service.title}</h3>
        <p className="admin-project-desc" style={{ fontSize: '0.8rem', opacity: 0.7 }}>
          {service.desc?.substring(0, 100)}{service.desc?.length > 100 ? '...' : ''}
        </p>
        <div className="admin-project-actions">
          <button className="admin-btn-secondary" onClick={onEdit}>✏️ Edit</button>
          <button className="admin-btn-danger" onClick={onDelete}>🗑️ Delete</button>
        </div>
      </div>
    </div>
  );
};

// ─── ServiceFormModal ────────────────────────────────────────────────────────
const ServiceFormModal = ({ mode, service, onClose, onSuccess, onError }) => {
  const [form, setForm] = useState({
    title: service?.title || '',
    desc: service?.desc || '',
    icon: service?.icon || '🌿', // Default icon string or emoji
  });
  const [images, setImages] = useState(
    service?.images?.map(url => ({ preview: url, file: null, existing: true })) || []
  );
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files ?? []);
    if (images.length + files.length > 2) {
      onError('Each service can have exactly 2 photos.');
      return;
    }
    
    const newEntries = files.map(file => ({
      preview: URL.createObjectURL(file),
      file,
      existing: false
    }));
    
    setImages(prev => [...prev, ...newEntries]);
    e.target.value = '';
  };

  const handleRemoveImage = (idx) => {
    setImages(prev => {
      const copy = [...prev];
      if (!copy[idx].existing) URL.revokeObjectURL(copy[idx].preview);
      copy.splice(idx, 1);
      return copy;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length !== 2) return onError('Please provide exactly 2 photos for the service.');
    setSaving(true);

    try {
      // 1. Upload new files
      const uploadPromises = images.map(img => {
        if (img.existing) return Promise.resolve(img.preview);
        return uploadImageToSupabase(img.file, 'services');
      });
      const urls = await Promise.all(uploadPromises);

      const payload = { ...form, images: urls };

      if (mode === 'edit') {
        await updateService(service.id, payload);
        onSuccess('Service updated!');
      } else {
        await addService(payload);
        onSuccess('Service added!');
      }
    } catch (err) {
      onError('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={mode === 'edit' ? '✏️ Edit Service' : '➕ Add Service'} onClose={onClose}>
      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-form-group">
          <label>Service Title *</label>
          <input 
            type="text" 
            placeholder="e.g. Landscape Consultation" 
            value={form.title} 
            onChange={e => setForm({ ...form, title: e.target.value })} 
            required 
          />
        </div>

        <div className="admin-form-group">
          <label>Description *</label>
          <textarea 
            rows={4} 
            placeholder="Describe the service..." 
            value={form.desc} 
            onChange={e => setForm({ ...form, desc: e.target.value })} 
            required 
          />
        </div>

        <div className="admin-form-group">
          <label>Service Photos (Exactly 2) *</label>
          <div 
            className="image-upload-zone"
            onClick={() => images.length < 2 && fileInputRef.current?.click()}
            style={{
              border: '2px dashed rgba(61,122,94,0.5)', borderRadius: '10px',
              padding: '20px', textAlign: 'center', 
              cursor: images.length < 2 ? 'pointer' : 'not-allowed',
              background: 'rgba(61,122,94,0.04)', marginBottom: '12px',
              opacity: images.length < 2 ? 1 : 0.6
            }}
          >
            {images.length < 2 ? (
              <span style={{ opacity: 0.6 }}>📷 Click to upload photos ({images.length}/2)</span>
            ) : (
              <span style={{ opacity: 0.6 }}>✅ 2 photos selected</span>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFileChange} />
          
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {images.map((img, idx) => (
              <div key={idx} style={{ position: 'relative', width: '100px', height: '100px', borderRadius: '8px', overflow: 'hidden' }}>
                <img src={img.preview} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button 
                  type="button" 
                  onClick={() => handleRemoveImage(idx)}
                  style={{
                    position: 'absolute', top: '5px', right: '5px',
                    background: 'rgba(239,68,68,0.9)', border: 'none',
                    borderRadius: '50%', width: '20px', height: '20px',
                    color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}
                >×</button>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="admin-btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="admin-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : mode === 'edit' ? 'Update Service' : 'Add Service'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ─── ServiceOrderModal ────────────────────────────────────────────────────────
const ServiceOrderModal = ({ services, onClose, onSuccess, onError }) => {
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const sorted = [...services].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
    });
    setItems(sorted);
  }, [services]);

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      const updates = items.map((item, index) => ({ id: item.id, order: index + 1 }));
      await updateServicesOrder(updates);
      onSuccess('Services order updated!');
    } catch (err) {
      onError('Failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="📦 Service Display Order" onClose={onClose}>
      <div className="admin-form">
        <p style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '15px' }}>Drag services to change their order on the home page.</p>
        <div className="admin-reorder-list-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <Reorder.Group axis="y" values={items} onReorder={setItems} className="admin-reorder-list">
            {items.map(item => (
              <Reorder.Item key={item.id} value={item} className="admin-reorder-item">
                <div className="reorder-handle">⠿</div>
                <div className="reorder-content">
                  <span className="reorder-title">{item.title}</span>
                </div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
        <div className="modal-actions" style={{ marginTop: '20px' }}>
          <button className="admin-btn-secondary" onClick={onClose} disabled={saving}>Close</button>
          <button className="admin-btn-primary" onClick={handleSaveOrder} disabled={saving || items.length < 2}>
            {saving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// ─── ClientOrderModal ─────────────────────────────────────────────────────────
const ClientOrderModal = ({ clients, onClose, onSuccess, onError }) => {
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const sorted = [...clients].sort((a, b) => {
      const orderA = a.order ?? 999;
      const orderB = b.order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
    });
    setItems(sorted);
  }, [clients]);

  const handleSaveOrder = async () => {
    setSaving(true);
    try {
      const updates = items.map((item, index) => ({ id: item.id, order: index + 1 }));
      await updateClientsOrder(updates);
      onSuccess('Client logos order updated!');
    } catch (err) {
      onError('Failed to save order: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="🏷️ Client Logos Display Order" onClose={onClose}>
      <div className="admin-form">
        <p style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '15px' }}>
          Drag logos up or down to change which client logo appears first on the website.
        </p>
        <div className="admin-reorder-list-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {items.length === 0 ? (
            <div className="admin-empty" style={{ padding: '40px 0' }}>No client logos to reorder.</div>
          ) : (
            <Reorder.Group axis="y" values={items} onReorder={setItems} className="admin-reorder-list">
              {items.map(item => (
                <Reorder.Item key={item.id} value={item} className="admin-reorder-item">
                  <div className="reorder-handle">⠿</div>
                  <div className="reorder-content" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img
                      src={item.imageUrl}
                      alt="Client Logo"
                      style={{ width: '40px', height: '40px', objectFit: 'contain', background: '#ffffff', borderRadius: '6px', padding: '4px' }}
                    />
                    <span className="reorder-title">{item.title || item.name || 'Client Logo'}</span>
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )}
        </div>
        <div className="modal-actions" style={{ marginTop: '20px' }}>
          <button className="admin-btn-secondary" onClick={onClose} disabled={saving}>Close</button>
          <button className="admin-btn-primary" onClick={handleSaveOrder} disabled={saving || items.length < 2}>
            {saving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default AdminDashboard;

