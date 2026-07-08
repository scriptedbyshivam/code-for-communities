import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  ShieldAlert, Users, Radio, ToggleLeft, ToggleRight, Database, Eye, CheckCircle, 
  Trash2, PlusCircle, AlertCircle, RefreshCw, Cpu, Activity, Server, Clock, LogOut, Settings 
} from 'lucide-react';
import { GlassCard, PrimaryButton } from '../UI';
import { motion, AnimatePresence } from 'motion/react';
import { UserRole, UserModel } from '../../types';

const INITIAL_USERS: Partial<UserModel>[] = [
  { uid: 'u_1', email: 'suresh.farmer@gmail.com', fullName: 'Suresh Patil', role: 'farmer', status: 'active', profileCompleted: true },
  { uid: 'u_2', email: 'vikram.singh@gov.in', fullName: 'Vikram Singh', role: 'officer', status: 'active', profileCompleted: true },
  { uid: 'u_3', email: 'ananya.iyer@uni.edu', fullName: 'Dr. Ananya Iyer', role: 'expert', status: 'active', profileCompleted: true },
  { uid: 'u_4', email: 'district.nashik@gov.in', fullName: 'District Admin', role: 'district_admin', status: 'active', profileCompleted: true },
  { uid: 'u_5', email: 'super.admin@krishisaarthi.ai', fullName: 'Super Admin', role: 'super_admin', status: 'active', profileCompleted: true },
  { uid: 'u_6', email: 'malicious.user@spam.com', fullName: 'Spam Bot Profile', role: 'farmer', status: 'inactive', profileCompleted: false }
];

const INITIAL_AUDIT_LOGS = [
  { id: 'aud_930', action: 'ROLE_MODIFICATION', details: 'User ananya.iyer elevated to expert role', user: 'Super Admin', ip: '192.168.1.101', date: '2026-07-06 14:22:10' },
  { id: 'aud_931', action: 'DATASET_SYNCHRONIZATION', details: 'Landsat dataset dindori synchronized', user: 'District Admin', ip: '192.168.1.144', date: '2026-07-05 09:12:35' },
  { id: 'aud_932', action: 'ACCOUNT_DEACTIVATION', details: 'User malicious.user flagged and deactivated', user: 'Super Admin', ip: '192.168.1.101', date: '2026-07-04 18:04:12' }
];

export default function SuperAdminLayout() {
  const { user, logout } = useApp();
  const [activeTab, setActiveTab] = useState<'control' | 'users' | 'flags' | 'audit'>('control');
  
  const [usersList, setUsersList] = useState<Partial<UserModel>[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);
  
  // Feature Flags state
  const [featureFlags, setFeatureFlags] = useState({
    offlineSync: true,
    aiCopilot: true,
    maintenanceMode: false,
    googleWorkspaceOAuth: true,
    villageScanner: true,
  });

  // User management states
  const [selectedUserUid, setSelectedUserUid] = useState<string | null>(null);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('farmer');
  const [showAddUser, setShowAddUser] = useState(false);

  const handleRoleChange = (uid: string, newRole: UserRole) => {
    const targetUser = usersList.find(u => u.uid === uid);
    if (!targetUser) return;

    setUsersList(prev => prev.map(u => u.uid === uid ? { ...u, role: newRole } : u));
    setAuditLogs(prev => [
      {
        id: `aud_${Date.now()}`,
        action: 'ROLE_MODIFICATION',
        details: `User ${targetUser.email} changed to role ${newRole}`,
        user: user?.fullName || 'Super Admin',
        ip: '127.0.0.1',
        date: new Date().toISOString().replace('T', ' ').substring(0, 19)
      },
      ...prev
    ]);
  };

  const handleStatusToggle = (uid: string) => {
    const targetUser = usersList.find(u => u.uid === uid);
    if (!targetUser) return;

    const newStatus = targetUser.status === 'active' ? 'inactive' : 'active';
    setUsersList(prev => prev.map(u => u.uid === uid ? { ...u, status: newStatus } : u));
    setAuditLogs(prev => [
      {
        id: `aud_${Date.now()}`,
        action: newStatus === 'inactive' ? 'ACCOUNT_DEACTIVATION' : 'ACCOUNT_ACTIVATION',
        details: `User ${targetUser.email} status set to ${newStatus}`,
        user: user?.fullName || 'Super Admin',
        ip: '127.0.0.1',
        date: new Date().toISOString().replace('T', ' ').substring(0, 19)
      },
      ...prev
    ]);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserName) return;

    const newUid = `u_${Date.now()}`;
    const newUser: Partial<UserModel> = {
      uid: newUid,
      email: newUserEmail,
      fullName: newUserName,
      role: newUserRole,
      status: 'active',
      profileCompleted: true
    };

    setUsersList(prev => [...prev, newUser]);
    setAuditLogs(prev => [
      {
        id: `aud_${Date.now()}`,
        action: 'USER_REGISTRATION',
        details: `Registered user ${newUserEmail} as ${newUserRole}`,
        user: user?.fullName || 'Super Admin',
        ip: '127.0.0.1',
        date: new Date().toISOString().replace('T', ' ').substring(0, 19)
      },
      ...prev
    ]);

    setNewUserEmail('');
    setNewUserName('');
    setNewUserRole('farmer');
    setShowAddUser(false);
  };

  const handleToggleFlag = (key: keyof typeof featureFlags) => {
    setFeatureFlags(prev => ({ ...prev, [key]: !prev[key] }));
    setAuditLogs(prev => [
      {
        id: `aud_${Date.now()}`,
        action: 'FEATURE_FLAG_CHANGE',
        details: `Remote config flag '${String(key)}' set to ${!featureFlags[key]}`,
        user: user?.fullName || 'Super Admin',
        ip: '127.0.0.1',
        date: new Date().toISOString().replace('T', ' ').substring(0, 19)
      },
      ...prev
    ]);
  };

  const navItems = [
    { id: 'control', label: 'Telemetry', icon: Cpu },
    { id: 'users', label: 'RBAC Directory', icon: Users },
    { id: 'flags', label: 'Remote Config', icon: Radio },
    { id: 'audit', label: 'Audit Logs', icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen bg-brand-bg font-sans text-brand-ink flex flex-col md:flex-row relative overflow-hidden">
      <div className="dot-grid"></div>

      {/* Decorative Red Glow Sphere */}
      <div className="fixed top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-red-500/5 blur-[120px] pointer-events-none z-0" />

      {/* Desktop Side Navigation */}
      <aside className="hidden md:flex flex-col justify-between items-center w-28 bg-[#0a0a0c]/95 border-r border-white/5 py-8 px-4 z-40 h-screen sticky top-0 shrink-0">
        <div className="flex flex-col items-center gap-1.5 w-full text-center">
          <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-full text-red-400 shadow-md">
            <ShieldAlert className="w-6 h-6 filter drop-shadow-[0_0_6px_rgba(239,68,68,0.3)]" />
          </div>
          <span className="text-[10px] font-mono font-black tracking-widest text-white uppercase mt-2">SUPER</span>
          <span className="text-[8px] font-mono text-red-400 tracking-widest font-black">// ENTERPRISE</span>
        </div>

        <nav className="flex flex-col gap-5 w-full">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex flex-col items-center justify-center w-18 h-18 rounded-3xl transition-all relative group cursor-pointer ${
                activeTab === item.id 
                  ? 'text-red-400' 
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {activeTab === item.id && (
                <motion.div
                  layoutId="super-nav-pill"
                  className="absolute inset-0 bg-red-500/10 border border-red-500/20 rounded-3xl -z-10"
                  transition={{ type: 'spring', duration: 0.4 }}
                />
              )}
              <item.icon className="w-5.5 h-5.5" />
              <span className="text-[9px] font-semibold mt-1.5 text-center leading-none tracking-tight">{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>

        <button
          onClick={logout}
          className="flex flex-col items-center justify-center w-18 h-18 rounded-3xl text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-all cursor-pointer"
        >
          <LogOut className="w-5.5 h-5.5" />
          <span className="text-[9px] font-semibold mt-1">Logout</span>
        </button>
      </aside>

      {/* Mobile Header bar */}
      <header className="md:hidden bg-[#0a0a0c]/90 border-b border-white/5 p-4 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-red-500/10 text-red-400 rounded-full border border-red-500/20">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-mono font-black text-white uppercase tracking-widest">SUPER COMMAND</div>
            <div className="text-[9px] font-mono text-red-400 font-bold uppercase tracking-widest">// ROOT SESSION</div>
          </div>
        </div>
        <button onClick={logout} className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20 text-xs font-mono font-bold uppercase cursor-pointer">
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Main content area */}
      <main className="flex-1 overflow-x-hidden max-w-7xl mx-auto w-full px-4 md:px-8 py-6 md:py-10 z-10 min-h-screen flex flex-col justify-between pb-28 md:pb-10">
        <div>
          {/* Header dashboard banner */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-red-400 uppercase tracking-widest px-2.5 py-1 bg-red-500/10 border border-red-500/20 rounded-full">
                  ENTERPRISE SECURITY CONTEXT // ROOT
                </span>
                <span className="text-[10px] font-mono text-white/50 tracking-widest">KEY: AES-GCM-256</span>
              </div>
              <h1 className="text-3xl font-display font-extrabold text-white mt-1 uppercase tracking-tight">
                {user?.fullName || 'Super Administrator'}
              </h1>
              <p className="text-white/70 text-sm font-medium">Enterprise Architect - Root Role Based Controller</p>
            </div>

            <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl px-4 py-2.5 font-mono text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              <span className="text-white/60">NODE:</span>
              <span className="text-red-400 font-bold">KSAARTHI-CLOUD-RUN-01</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'control' && (
              /* TAB 1: SYSTEM TELEMETRY */
              <motion.div
                key="control"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Visual Telemetry Blocks */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <GlassCard className="p-5 border-l-4 border-l-red-500 bg-[#0a0a0c]/70">
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-white/50 uppercase tracking-wider">
                      <Activity className="w-4 h-4 text-red-400" /> API LATENCY
                    </div>
                    <div className="text-3xl font-sans font-black text-white mt-1">14 ms</div>
                    <div className="text-[10px] font-mono text-emerald-400 mt-1 font-bold">OPTIMAL GATEWAY STATUS</div>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-orange-500 bg-[#0a0a0c]/70">
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-white/50 uppercase tracking-wider">
                      <Server className="w-4 h-4 text-orange-400" /> FIREBASE SYNC
                    </div>
                    <div className="text-3xl font-sans font-black text-white mt-1">100%</div>
                    <div className="text-[10px] font-mono text-orange-400 mt-1 font-bold">REALTIME SYNC ACTIVE</div>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-emerald-500 bg-[#0a0a0c]/70">
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-white/50 uppercase tracking-wider">
                      <Cpu className="w-4 h-4 text-emerald-400" /> NEURAL CONFIDENCE
                    </div>
                    <div className="text-3xl font-sans font-black text-white mt-1">98.2%</div>
                    <div className="text-[10px] font-mono text-emerald-400 mt-1 font-bold">DIAGNOSTIC BACKBONE</div>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-purple-500 bg-[#0a0a0c]/70">
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-white/50 uppercase tracking-wider">
                      <Clock className="w-4 h-4 text-purple-400" /> SECURE AUDITS
                    </div>
                    <div className="text-3xl font-sans font-black text-white mt-1">2,840</div>
                    <div className="text-[10px] font-mono text-purple-400 mt-1 font-bold">RECORDS CAPTURED</div>
                  </GlassCard>
                </div>

                {/* Cloud Node Metrics */}
                <GlassCard className="p-6 bg-[#0a0a0c]/80 border border-white/5 space-y-4">
                  <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider border-b border-white/5 pb-2">Cloud Node Telemetry Logs</h3>
                  <div className="space-y-2 text-xs font-mono">
                    <div className="flex justify-between items-center p-2.5 bg-black/40 border border-white/5 rounded-xl">
                      <span className="text-white/60">Node Connection Identifier:</span>
                      <span className="text-white font-bold">Antigravity-secure-run-container</span>
                    </div>
                    <div className="flex justify-between items-center p-2.5 bg-black/40 border border-white/5 rounded-xl">
                      <span className="text-white/60">Security Framework Rules:</span>
                      <span className="text-emerald-400 font-bold">Firestore RBAC rules matched successfully</span>
                    </div>
                    <div className="flex justify-between items-center p-2.5 bg-black/40 border border-white/5 rounded-xl">
                      <span className="text-white/60">Server Ingress Influx:</span>
                      <span className="text-red-400 font-bold">3,112 Req / Sec</span>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {activeTab === 'users' && (
              /* TAB 2: USER DIRECTORY & COMPLETE RBAC CONTROLS */
              <motion.div
                key="users"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">System RBAC User Registry</h3>
                    <p className="text-xs text-white/70">Alter user security clearances, roles, and profiles instantly on the live node</p>
                  </div>
                  <button 
                    onClick={() => setShowAddUser(!showAddUser)}
                    className="py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-full font-mono text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" /> Provision User Profile
                  </button>
                </div>

                {showAddUser && (
                  <motion.form 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    onSubmit={handleAddUser}
                    className="p-5 bg-[#0a0a0c] border border-red-500/20 rounded-3xl space-y-4 max-w-xl"
                  >
                    <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Provision Enterprise Profile</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] text-white/60 font-mono block">Profile Email Address</label>
                        <input 
                          type="email" 
                          required
                          placeholder="e.g. name@government.in" 
                          value={newUserEmail} 
                          onChange={(e) => setNewUserEmail(e.target.value)}
                          className="w-full bg-brand-bg text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-medium outline-none focus:border-red-400"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] text-white/60 font-mono block">Profile Full Name</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Vikram Singh" 
                          value={newUserName} 
                          onChange={(e) => setNewUserName(e.target.value)}
                          className="w-full bg-brand-bg text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-medium outline-none focus:border-red-400"
                        />
                      </div>
                      <div className="space-y-2 col-span-2">
                        <label className="text-[10px] text-white/60 font-mono block">Assign System Role</label>
                        <select
                          value={newUserRole}
                          onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                          className="w-full bg-brand-bg text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-mono font-bold outline-none focus:border-red-400"
                        >
                          <option value="farmer">Farmer (Green)</option>
                          <option value="officer">Extension Officer (Blue)</option>
                          <option value="expert">Agronomy Expert (Purple)</option>
                          <option value="district_admin">District Admin (Orange)</option>
                          <option value="super_admin">Super Admin (Red)</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <PrimaryButton type="submit">Deploy Credentials</PrimaryButton>
                      <button type="button" onClick={() => setShowAddUser(false)} className="py-3 px-6 border border-white/10 rounded-full text-xs text-white/60 font-mono font-bold hover:bg-white/5 transition-all cursor-pointer">
                        Cancel
                      </button>
                    </div>
                  </motion.form>
                )}

                {/* Users List Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {usersList.map((usr) => (
                    <GlassCard key={usr.uid} className={`p-5 border transition-all ${
                      usr.status === 'inactive' ? 'border-dashed border-red-500/20 bg-rose-950/5' : 'border-white/5'
                    }`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                            {usr.fullName}
                            {usr.uid === user?.uid && (
                              <span className="text-[8px] font-mono font-black bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded uppercase">YOU</span>
                            )}
                          </h4>
                          <span className="text-xs text-white/50 font-mono block mt-0.5">{usr.email}</span>
                          <span className="text-[10px] font-mono text-white/40 block mt-1">UID: {usr.uid}</span>
                        </div>

                        {/* Status Toggle Switch */}
                        <button 
                          onClick={() => handleStatusToggle(usr.uid)}
                          className={`py-1.5 px-3 rounded-full text-[9px] font-mono font-bold tracking-wider uppercase transition-all cursor-pointer border ${
                            usr.status === 'active' 
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}
                        >
                          {usr.status}
                        </button>
                      </div>

                      {/* Role drop-down switcher demonstrating exact real-time RBAC changes! */}
                      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                        <span className="text-[10px] font-mono text-white/40 uppercase">Role Clearance:</span>
                        <select
                          value={usr.role}
                          onChange={(e) => handleRoleChange(usr.uid, e.target.value as UserRole)}
                          className="bg-black border border-white/10 text-white font-mono text-xs font-bold rounded-xl py-1.5 px-3 outline-none focus:border-red-400 cursor-pointer"
                        >
                          <option value="farmer">Farmer</option>
                          <option value="officer">Extension Officer</option>
                          <option value="expert">Agronomy Expert</option>
                          <option value="district_admin">District Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'flags' && (
              /* TAB 3: FEATURE FLAGS & REMOTE CONFIG */
              <motion.div
                key="flags"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Remote Config & Feature Flags</h3>
                  <p className="text-xs text-white/70">Modify feature flags across the extension architecture in real-time</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(featureFlags).map(([key, value]) => (
                    <div key={key} className="p-4 bg-[#0a0a0c]/80 border border-white/5 rounded-2xl flex items-center justify-between transition-all hover:border-red-500/15">
                      <div>
                        <span className="text-xs font-mono font-bold text-white uppercase tracking-wide block">
                          {key.replace(/([A-Z])/g, ' $1')}
                        </span>
                        <span className="text-[10px] font-mono text-white/40 block mt-0.5">NAMESPACE: config.{key}</span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => handleToggleFlag(key as any)}
                        className="text-white/80 hover:text-white transition-all cursor-pointer"
                      >
                        {value ? (
                          <ToggleRight className="w-10 h-10 text-red-500" />
                        ) : (
                          <ToggleLeft className="w-10 h-10 text-white/30" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'audit' && (
              /* TAB 4: AUDIT LOGS */
              <motion.div
                key="audit"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Security Audit Logs</h3>
                  <p className="text-xs text-white/70">Immutable record tracking all administrative operations on user nodes</p>
                </div>

                <div className="space-y-3">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-4 bg-[#0a0a0c]/80 border border-white/5 rounded-2xl font-mono text-xs space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="text-red-400 font-bold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/10">{log.action}</span>
                        <span className="text-[10px] text-white/40">{log.date}</span>
                      </div>
                      <p className="text-white font-medium text-xs leading-relaxed mt-1">
                        {log.details}
                      </p>
                      <div className="flex justify-between text-[10px] text-white/30 pt-1.5 border-t border-white/5 uppercase">
                        <span>BY: {log.user}</span>
                        <span>IP: {log.ip}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dynamic Mobile Bottom Tabs */}
        <nav className="md:hidden fixed bottom-5 left-4 right-4 z-50 bg-[#0a0a0c]/90 backdrop-blur-3xl border border-white/10 rounded-[24px] shadow-lg py-3 px-2 flex justify-around">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                activeTab === item.id ? 'text-red-400' : 'text-white/55'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[9px] font-bold tracking-tight leading-none">{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>

        {/* Global Super Admin Footer */}
        <footer className="mt-12 text-center text-[10px] font-mono tracking-widest text-white/30 uppercase select-none pb-4">
          © KRISHISAARTHI // ENTERPRISE SECURITY PLATFORM // 2026
        </footer>
      </main>
    </div>
  );
}
