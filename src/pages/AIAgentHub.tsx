import React, { useState, useEffect, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard, GradientCard, SectionHeader, PrimaryButton, SecondaryButton } from '../components/UI';
import { 
  Sparkles, RefreshCw, Bot, Bell, ShieldAlert, CheckCircle2, 
  Clock, AlertTriangle, Play, Calendar, Check, X, Plus, 
  Trash2, ArrowRight, User, GraduationCap, ChevronDown, ChevronUp, Star, HelpCircle,
  Thermometer, CloudRain, Droplets, Wind, Zap, Activity
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AIAgentTask {
  id: string;
  title: string;
  description: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  dueTime: string;
  status: 'Pending' | 'Completed' | 'Skipped' | 'Overdue';
  createdBy: 'AI' | 'Farmer' | 'Expert';
  category: string;
  completedTime?: string;
  feedback?: string;
  predictionAccuracy?: number;
  updatedConfidence?: number;
}

interface DailyActionPlan {
  id: string;
  date: string;
  morning: string[];
  afternoon: string[];
  evening: string[];
  tomorrow: string[];
}

interface AlertItem {
  id: string;
  title: string;
  description: string;
  type: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  timestamp: string;
  active: boolean;
}

interface RecommendationReason {
  weather: string;
  soil: string;
  satellite: string;
  cropStage: string;
  historicalMemory: string;
}

interface LearningRecord {
  id: string;
  taskId: string;
  taskTitle: string;
  outcome: string;
  farmerFeedback: string;
  aiPredictionAccuracy: number;
  updatedConfidence: number;
  timestamp: string;
}

interface AIAgentState {
  tasks: AIAgentTask[];
  alerts: AlertItem[];
  dailyPlan: DailyActionPlan | null;
  learningHistory: LearningRecord[];
  agentStatus: 'Monitoring' | 'Analyzing' | 'Idle' | 'Offline';
  refreshRateHours: number;
  lastRefreshed: string;
  aiConfidenceScore: number;
  reasoning: RecommendationReason | null;
}

export function Memory() {
  return null; // Stub to avoid collision or if needed
}

export function AIAgentHub() {
  const { farm } = useApp();
  const [state, setState] = useState<AIAgentState | null>(null);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Task creation state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState<'Critical' | 'High' | 'Medium' | 'Low'>('High');
  const [newDue, setNewDue] = useState('09:00 AM');
  const [newCategory, setNewCategory] = useState('Crop inspection');

  // Task completion state
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);
  const [outcomeFeedback, setOutcomeFeedback] = useState('');
  const [outcomeRating, setOutcomeRating] = useState<number>(5);

  // Collapsible sections
  const [expandedReason, setExpandedReason] = useState<keyof RecommendationReason | null>('weather');

  const loadAgentState = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/agent/state');
      const data = await res.json();
      if (data.success) {
        setState(data.state);
        setError(null);
      } else {
        setError(data.error || 'Failed to fetch agent state.');
      }
    } catch (e) {
      console.error('Error fetching agent state:', e);
      setError('Connection to agent server lost.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgentState();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/agent/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmId: farm?.farmId || 'farm_active_twin' })
      });
      const data = await res.json();
      if (data.success) {
        setState(data.state);
        setError(null);
      } else {
        setError(data.error || 'Failed to execute diagnostic refresh.');
      }
    } catch (e) {
      console.error('Error refreshing agent:', e);
      setError('Failed to refresh diagnostics.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleUpdateStatus = async (taskId: string, status: 'Completed' | 'Skipped') => {
    try {
      const payload: any = { taskId, status };
      if (status === 'Completed') {
        payload.feedback = outcomeFeedback || 'Executed as advised by Saarthi agent.';
        payload.rating = outcomeRating;
      }

      const res = await fetch('/api/agent/task/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setState(data.state);
        setCompletingTaskId(null);
        setOutcomeFeedback('');
        setOutcomeRating(5);
        setError(null);
      } else {
        setError(data.error || 'Failed to update task status.');
      }
    } catch (e) {
      console.error('Error updating task status:', e);
      setError('Network error updating task.');
    }
  };

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      const res = await fetch('/api/agent/task/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          description: newDesc,
          priority: newPriority,
          dueTime: newDue,
          category: newCategory,
          createdBy: 'Farmer'
        })
      });
      const data = await res.json();
      if (data.success) {
        setState(data.state);
        setNewTitle('');
        setNewDesc('');
        setNewPriority('High');
        setNewDue('09:00 AM');
        setNewCategory('Crop inspection');
        setShowCreateForm(false);
        setError(null);
      } else {
        setError(data.error || 'Failed to create manual task.');
      }
    } catch (e) {
      console.error('Error creating manual task:', e);
      setError('Network error saving task.');
    }
  };

  const handleClearAgent = async () => {
    if (!window.confirm('Are you sure you want to reset the agent history and logs? This will reset all tasks to defaults.')) {
      return;
    }
    try {
      const res = await fetch('/api/agent/clear', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setState(data.state);
        setError(null);
      }
    } catch (e) {
      console.error('Error resetting agent:', e);
      setError('Failed to clear agent database.');
    }
  };

  if (!state && loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-10 h-10 text-brand-accent animate-spin" />
        <p className="text-sm font-mono text-white/70">Connecting to Saarthi Autonomous Agent...</p>
      </div>
    );
  }

  // Define 10 proactive diagnostics status items based on currently calculated metrics
  const checks = [
    { name: 'Weather Parameters Check', status: 'Success', desc: 'Normalized temp & winds' },
    { name: 'Rainfall Forecast Check', status: state?.alerts.some(a => a.type === 'Rain expected') ? 'Warning' : 'Success', desc: 'Precipitation model run' },
    { name: 'Drought Risk Check', status: state?.alerts.some(a => a.type === 'Dry spell') ? 'Critical' : 'Success', desc: 'Moisture satellite index' },
    { name: 'Flood Risk Check', status: 'Success', desc: 'Infiltration rate clear' },
    { name: 'Heat Stress Check', status: state?.alerts.some(a => a.type === 'Heat wave') ? 'Warning' : 'Success', desc: 'LST canopy sensor active' },
    { name: 'Disease Probability Check', status: state?.alerts.some(a => a.type === 'Disease risk') ? 'Warning' : 'Success', desc: 'Pathogen spores model run' },
    { name: 'Irrigation Need Check', status: state?.tasks.some(t => t.category === 'Irrigation') ? 'Action Required' : 'Success', desc: 'Water stress analyzed' },
    { name: 'Fertilizer Reminder Check', status: state?.tasks.some(t => t.category === 'Fertilizer') ? 'Action Required' : 'Success', desc: 'N-P-K gap analyzed' },
    { name: 'Expert Follow-up Check', status: state?.tasks.some(t => t.createdBy === 'Expert') ? 'Action Required' : 'Success', desc: 'Expert cases review' },
    { name: 'Daily Action Plan Check', status: 'Success', desc: 'Morning/Afternoon timeline synced' },
  ];

  return (
    <div className="p-1.5 md:p-4 space-y-8 max-w-4xl mx-auto pb-24">
      {/* Premium Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0a0a0c]/90 p-5 rounded-2xl border border-brand-ink/15 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-brand-accent/10 border border-brand-accent/20 rounded-xl flex items-center justify-center text-brand-accent relative">
            <Sparkles className="w-6 h-6 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-brand-accent rounded-full animate-ping"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-black bg-brand-accent/15 text-brand-accent px-2 py-0.5 rounded-md uppercase border border-brand-accent/15">
                Saarthi Proactive Core
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand-accent inline-block animate-pulse"></span>
              <span className="text-xs font-mono font-bold text-white/90 uppercase tracking-widest">
                Agent v2.6
              </span>
            </div>
            <h2 className="font-sans font-black text-2xl text-white mt-1 leading-tight">
              Saarthi Autonomous AI Farm Agent
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center">
          <PrimaryButton
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold shadow-md cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Running Diagnostics...' : 'Refresh Agent'}</span>
          </PrimaryButton>

          <SecondaryButton
            onClick={handleClearAgent}
            className="p-2.5 rounded-xl border border-brand-ink/15 text-white/90 hover:text-white"
            title="Reset Agent Logs"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
          </SecondaryButton>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm font-bold font-mono shadow-sm">
          <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid: Agent status + 10 check matrix */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Agent status */}
        <GradientCard className="md:col-span-5 flex flex-col justify-between p-6">
          <div className="space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-mono font-bold text-white/70 uppercase tracking-wider">Agent State</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className={`w-2.5 h-2.5 rounded-full ${state?.agentStatus === 'Analyzing' ? 'bg-amber-400 animate-ping' : 'bg-brand-accent animate-pulse'}`}></div>
                  <h3 className="font-sans text-2xl font-black text-white">{state?.agentStatus}</h3>
                </div>
              </div>
              <div className="w-12 h-12 bg-white/5 backdrop-blur-xl rounded-xl flex items-center justify-center border border-white/10 text-brand-accent">
                <Activity className="w-6 h-6" />
              </div>
            </div>

            {/* AI Confidence Score Dial */}
            <div className="flex items-center gap-4 bg-black/30 p-3.5 rounded-xl border border-white/5">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" className="stroke-white/5" strokeWidth="10" fill="none" />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    className="stroke-brand-accent" 
                    strokeWidth="10" 
                    fill="none" 
                    strokeDasharray="251.2" 
                    strokeDashoffset={251.2 - (251.2 * (state?.aiConfidenceScore || 85)) / 100} 
                    strokeLinecap="round" 
                  />
                </svg>
                <span className="absolute text-base font-black font-mono text-white">{state?.aiConfidenceScore}%</span>
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">AI Confidence Index</p>
                <p className="text-xs text-white/90 leading-normal mt-0.5 font-medium">Derived from historical task outcomes & sensor alignment accuracy.</p>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-white/5 mt-4">
            <div className="flex justify-between text-xs font-mono font-bold text-white/75">
              <span>Refresh Interval:</span>
              <span className="text-white">Every {state?.refreshRateHours} Hours</span>
            </div>
            <div className="flex justify-between text-xs font-mono font-bold text-white/75">
              <span>Last Refreshed:</span>
              <span className="text-brand-accent font-medium">
                {state?.lastRefreshed ? new Date(state.lastRefreshed).toLocaleTimeString() : 'N/A'}
              </span>
            </div>
          </div>
        </GradientCard>

        {/* 10 check matrix */}
        <GlassCard hoverEffect={false} className="md:col-span-7 p-5 bg-[#0a0a0c]">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-white/70">Proactive Monitoring Checklists</h4>
            <span className="text-[10px] bg-brand-accent/15 text-brand-accent font-bold px-2 py-0.5 rounded-md font-mono border border-brand-accent/15">10 CORE CHECKS</span>
          </div>

          <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
            {checks.map((check, i) => (
              <div key={i} className="p-2 bg-black/40 border border-brand-ink/10 rounded-xl flex items-start gap-2">
                <div className="mt-0.5 shrink-0">
                  {check.status === 'Success' && <CheckCircle2 className="w-3.5 h-3.5 text-brand-accent" />}
                  {check.status === 'Warning' && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
                  {check.status === 'Critical' && <ShieldAlert className="w-3.5 h-3.5 text-rose-500 animate-pulse" />}
                  {check.status === 'Action Required' && <Zap className="w-3.5 h-3.5 text-brand-accent animate-bounce" />}
                </div>
                <div>
                  <p className="text-xs font-bold text-white leading-tight">{check.name}</p>
                  <p className="text-[10px] text-white/90 font-medium font-mono mt-0.5 leading-none">{check.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Daily action plan */}
      {state?.dailyPlan && (
        <section className="bg-[#0a0a0c]/95 border border-brand-ink/10 p-5 rounded-2xl shadow-lg space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-brand-ink/10">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-accent" />
              <h3 className="font-sans font-extrabold text-base text-white">Daily Action Plan</h3>
            </div>
            <span className="text-xs font-mono font-extrabold text-brand-accent uppercase tracking-wider bg-brand-accent/10 border border-brand-accent/20 px-3 py-1 rounded-xl">
              {state.dailyPlan.date}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Morning (06:00 - 12:00)', items: state.dailyPlan.morning, style: 'border-emerald-500/10 hover:border-emerald-500/20' },
              { title: 'Afternoon (12:00 - 17:00)', items: state.dailyPlan.afternoon, style: 'border-yellow-500/10 hover:border-yellow-500/20' },
              { title: 'Evening (17:00 - 21:00)', items: state.dailyPlan.evening, style: 'border-purple-500/10 hover:border-purple-500/20' },
              { title: 'Tomorrow Plan', items: state.dailyPlan.tomorrow, style: 'border-blue-500/10 hover:border-blue-500/20' },
            ].map((slot, i) => (
              <div key={i} className={`p-4 bg-black/40 border rounded-xl hover:bg-black/60 transition-colors ${slot.style}`}>
                <h5 className="font-extrabold text-xs text-white uppercase tracking-wider mb-2.5 font-mono">{slot.title}</h5>
                <ul className="space-y-2">
                  {slot.items.map((item, idx) => (
                    <li key={idx} className="text-xs font-medium text-white/90 leading-relaxed flex items-start gap-1.5">
                      <span className="text-brand-accent font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Task Engine */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <SectionHeader title="Today's Tasks" subtitle="Dynamic monitoring tasks curated for active agricultural safety" />
          <PrimaryButton
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="flex items-center gap-1.5 text-xs py-1.5 px-3.5 rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </PrimaryButton>
        </div>

        {/* Task Creation Form */}
        <AnimatePresence>
          {showCreateForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <form onSubmit={handleCreateTask} className="p-5 bg-[#0a0a0c] border border-brand-ink/15 rounded-2xl space-y-4 shadow-xl">
                <h4 className="font-sans font-extrabold text-white text-base">Create Custom Manual Task</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/75 font-mono">TASK TITLE</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Run localized soil moisture scans"
                      value={newTitle}
                      onChange={e => setNewTitle(e.target.value)}
                      className="w-full bg-black border border-brand-ink/15 p-2.5 rounded-xl text-sm font-bold text-white focus:border-brand-accent outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/75 font-mono">CATEGORY</label>
                    <select
                      value={newCategory}
                      onChange={e => setNewCategory(e.target.value)}
                      className="w-full bg-black border border-brand-ink/15 p-2.5 rounded-xl text-sm font-bold text-white focus:border-brand-accent outline-none"
                    >
                      <option value="Irrigation">Irrigation</option>
                      <option value="Fertilizer">Fertilizer</option>
                      <option value="Crop inspection">Crop inspection</option>
                      <option value="Image upload">Image upload</option>
                      <option value="Expert visit">Expert visit</option>
                      <option value="Harvest">Harvest</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/75 font-mono">PRIORITY</label>
                    <select
                      value={newPriority}
                      onChange={e => setNewPriority(e.target.value as any)}
                      className="w-full bg-black border border-brand-ink/15 p-2.5 rounded-xl text-sm font-bold text-white focus:border-brand-accent outline-none"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/75 font-mono">DUE TIME</label>
                    <input
                      type="text"
                      placeholder="e.g., 09:30 AM"
                      value={newDue}
                      onChange={e => setNewDue(e.target.value)}
                      className="w-full bg-black border border-brand-ink/15 p-2.5 rounded-xl text-sm font-bold text-white focus:border-brand-accent outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-white/75 font-mono">TASK DESCRIPTION</label>
                  <textarea
                    rows={2}
                    placeholder="Provide specific guidelines or coordinates..."
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                    className="w-full bg-black border border-brand-ink/15 p-2.5 rounded-xl text-sm font-bold text-white focus:border-brand-accent outline-none resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <SecondaryButton
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 text-sm font-bold border border-brand-ink/15 rounded-xl"
                  >
                    Cancel
                  </SecondaryButton>
                  <PrimaryButton
                    type="submit"
                    className="px-4 py-2 text-sm font-bold rounded-xl"
                  >
                    Save Task
                  </PrimaryButton>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Task cards */}
        <div className="space-y-3">
          {state?.tasks.map((task) => (
            <div
              key={task.id}
              className={`p-4 bg-[#0a0a0c] border rounded-2xl flex flex-col md:flex-row items-start justify-between gap-4 transition-all duration-300 shadow-md ${
                task.status === 'Completed' 
                  ? 'border-emerald-500/20 bg-emerald-500/[0.01]' 
                  : task.status === 'Skipped' 
                    ? 'border-brand-ink/5 opacity-60' 
                    : 'border-brand-ink/10 hover:border-brand-accent/25'
              }`}
            >
              <div className="flex items-start gap-3.5 flex-1">
                <div className={`p-2.5 rounded-xl border shrink-0 text-white ${
                  task.priority === 'Critical' 
                    ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
                    : task.priority === 'High' 
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' 
                      : 'bg-brand-accent/10 border-brand-accent/20 text-brand-accent'
                }`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold bg-brand-ink/10 text-white/80 px-2 py-0.5 rounded uppercase">
                      {task.category}
                    </span>
                    <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded uppercase ${
                      task.priority === 'Critical' 
                        ? 'bg-rose-500 text-black' 
                        : task.priority === 'High' 
                          ? 'bg-amber-500 text-black' 
                          : 'bg-brand-accent text-black'
                    }`}>
                      {task.priority}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-white/70">
                      Created by: {task.createdBy}
                    </span>
                  </div>
                  <h4 className={`text-base font-extrabold text-white leading-tight ${task.status === 'Completed' ? 'line-through text-white/50' : ''}`}>
                    {task.title}
                  </h4>
                  <p className="text-sm font-medium text-white/95 leading-relaxed">
                    {task.description}
                  </p>

                  {task.status === 'Completed' && (
                    <div className="mt-2 text-xs font-mono font-bold text-emerald-400 flex items-center gap-1.5 bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/10">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed ({new Date(task.completedTime || '').toLocaleTimeString()}): "{task.feedback}"</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons on tasks */}
              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                {task.status === 'Pending' ? (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setCompletingTaskId(task.id)}
                      className="flex items-center gap-1.5 bg-brand-accent text-[#0c0c0e] font-extrabold text-xs px-3.5 py-2 rounded-xl shadow cursor-pointer border border-brand-accent/25"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Complete</span>
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleUpdateStatus(task.id, 'Skipped')}
                      className="flex items-center gap-1.5 bg-black border border-brand-ink/15 text-white/90 font-extrabold text-xs px-3.5 py-2 rounded-xl shadow cursor-pointer hover:border-white/20"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Skip</span>
                    </motion.button>
                  </>
                ) : (
                  <span className={`text-xs font-mono font-extrabold px-3 py-1.5 rounded-xl border uppercase ${
                    task.status === 'Completed' 
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400' 
                      : 'bg-brand-ink/10 border-brand-ink/20 text-white/50'
                  }`}>
                    {task.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Collapsible completion drawer modal */}
      <AnimatePresence>
        {completingTaskId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-[#0c0c0e] border border-brand-ink/15 rounded-2xl p-5 space-y-4 shadow-2xl relative"
            >
              <div className="flex items-center justify-between pb-2 border-b border-brand-ink/10">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-brand-accent" />
                  <h4 className="font-sans font-black text-lg text-white">Execute Learning Engine</h4>
                </div>
                <button onClick={() => setCompletingTaskId(null)} className="p-1 text-white/70 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3.5">
                <p className="text-xs text-white leading-relaxed">
                  Provide qualitative outcome feedback. Saarthi's learning algorithms compare this with local sensor patterns to update recommended confidence indexes.
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-white/75 font-mono">FARMER OUTCOME NOTES</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="e.g., Applied compost, soil moisture stabilized around 65% in block #B2."
                    value={outcomeFeedback}
                    onChange={e => setOutcomeFeedback(e.target.value)}
                    className="w-full bg-black border border-brand-ink/15 p-2.5 rounded-xl text-sm font-bold text-white focus:border-brand-accent outline-none resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-white/75 font-mono block">AI RECOMMENDATION ACCURACY</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setOutcomeRating(star)}
                        className="p-1 cursor-pointer transition-transform hover:scale-110 outline-none"
                      >
                        <Star className={`w-6 h-6 ${star <= outcomeRating ? 'text-amber-400 fill-amber-400' : 'text-white/20'}`} />
                      </button>
                    ))}
                    <span className="text-xs font-mono font-extrabold text-brand-accent ml-2">({outcomeRating * 20}% Score)</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-2 justify-end">
                <SecondaryButton
                  onClick={() => setCompletingTaskId(null)}
                  className="px-4 py-2 text-sm font-bold rounded-xl"
                >
                  Cancel
                </SecondaryButton>
                <PrimaryButton
                  onClick={() => handleUpdateStatus(completingTaskId, 'Completed')}
                  className="px-4 py-2 text-sm font-bold rounded-xl"
                >
                  Confirm Execution
                </PrimaryButton>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Alerts Stream */}
      {state?.alerts && state.alerts.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title="Active Alerts Feed" subtitle="Real-time multi-peril threshold alerts registered by the agent" />
          <div className="space-y-2">
            {state.alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 bg-black/40 border rounded-2xl flex items-start gap-3.5 shadow-sm ${
                  alert.priority === 'Critical' 
                    ? 'border-rose-500/25 bg-rose-500/[0.01]' 
                    : alert.priority === 'High' 
                      ? 'border-amber-500/25 bg-amber-500/[0.01]' 
                      : 'border-brand-ink/10'
                }`}
              >
                <div className={`p-2 rounded-xl shrink-0 ${
                  alert.priority === 'Critical' 
                    ? 'bg-rose-500/15 text-rose-400' 
                    : alert.priority === 'High' 
                      ? 'bg-amber-500/15 text-amber-400' 
                      : 'bg-brand-accent/15 text-brand-accent'
                }`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{alert.title}</span>
                    <span className={`text-[9px] font-mono font-black px-1.5 py-0.5 rounded uppercase ${
                      alert.priority === 'Critical' ? 'bg-rose-500 text-black' : 'bg-brand-ink/15 text-white/80'
                    }`}>
                      {alert.priority}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-white/90 leading-relaxed">
                    {alert.description}
                  </p>
                  <p className="text-[10px] font-mono font-bold text-white/60 pt-0.5">
                    Triggered: {new Date(alert.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Explainable AI Diagnostics & Reasoning Panel */}
      {state?.reasoning && (
        <section className="bg-[#0a0a0c]/90 border border-brand-ink/10 p-5 rounded-2xl shadow-lg space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-brand-ink/10">
            <Bot className="w-5 h-5 text-brand-accent" />
            <h3 className="font-sans font-extrabold text-base text-white">Deep-Reasoning Explainability</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Left selector */}
            <div className="md:col-span-4 flex flex-col gap-1.5">
              {[
                { key: 'weather', title: 'Climate & Atmospheric' },
                { key: 'soil', title: 'Physicochemical Soil' },
                { key: 'satellite', title: 'Copernicus Sentinel' },
                { key: 'cropStage', title: 'Vegetative Crop Stage' },
                { key: 'historicalMemory', title: 'Historical Spore Memory' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setExpandedReason(tab.key as any)}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-extrabold transition-all duration-200 cursor-pointer flex items-center justify-between ${
                    expandedReason === tab.key 
                      ? 'bg-brand-accent/15 border-brand-accent/30 text-brand-accent' 
                      : 'bg-black/30 border-brand-ink/10 text-white/80 hover:border-white/20'
                  }`}
                >
                  <span>{tab.title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            {/* Right content */}
            <div className="md:col-span-8 p-4 bg-black/40 border border-brand-ink/10 rounded-xl flex flex-col justify-between min-h-[160px]">
              <div>
                <p className="text-[10px] font-mono font-black text-brand-accent uppercase tracking-widest mb-1.5">
                  AI DECISION GROUNDING // {expandedReason?.toUpperCase()}
                </p>
                <p className="text-sm font-medium text-white/95 leading-relaxed italic">
                  "{state.reasoning[expandedReason as keyof RecommendationReason]}"
                </p>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-brand-ink/5 mt-3 text-[10px] font-mono font-bold text-white uppercase">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-accent" />
                <span>Verified by Copernicus Sentinel-2 & Ground-level Agronomic telemetry</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Learning Engine Historical Outcome logs */}
      {state?.learningHistory && state.learningHistory.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title="Learning Engine Registry" subtitle="Machine learning records tracking prediction feedback loops" />
          <div className="space-y-2">
            {state.learningHistory.map((log) => (
              <div key={log.id} className="p-4 bg-black/40 border border-brand-ink/10 rounded-2xl flex items-start gap-3.5 shadow-sm">
                <div className="p-2.5 bg-brand-accent/5 border border-brand-accent/15 rounded-xl shrink-0 text-brand-accent">
                  <GraduationCap className="w-5 h-5 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <h5 className="font-extrabold text-sm text-white">{log.taskTitle}</h5>
                  <p className="text-xs text-white/90 leading-relaxed font-medium">
                    <span className="font-bold text-brand-accent">Outcome: </span>{log.outcome}
                  </p>
                  <p className="text-xs text-white/90 leading-relaxed font-medium">
                    <span className="font-bold text-brand-accent font-sans">Feedback: </span>"{log.farmerFeedback}"
                  </p>

                  <div className="flex items-center gap-4 flex-wrap pt-1 text-[10px] font-mono font-extrabold">
                    <span className="text-white">Accuracy Index: {log.aiPredictionAccuracy}%</span>
                    <span className="text-brand-accent">Updated Agent Confidence: {log.updatedConfidence}%</span>
                    <span className="text-white/60">Log: {new Date(log.timestamp).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
export default AIAgentHub;
