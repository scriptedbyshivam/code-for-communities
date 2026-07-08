import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Network, Search, Brain, Plus, Trash2, Calendar, 
  Sparkles, ShieldAlert, ArrowRight, RefreshCw, Layers, 
  Activity, BookOpen, AlertCircle, CheckCircle, FileText,
  User, Sprout, TrendingUp, HelpCircle, Pill, MessageSquare
} from 'lucide-react';
import { GlassCard, SectionHeader, SecondaryButton } from '../components/UI';
import { SeverityType } from '../types/crop_health';

interface GraphNode {
  id: string;
  label: string;
  type: 'Farmer' | 'Farm' | 'Season' | 'Crop' | 'Disease' | 'Medicine' | 'Result' | 'Yield';
  properties: Record<string, any>;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
}

export function MemoryHub() {
  const [activeTab, setActiveTab] = useState<'graph' | 'search' | 'similarity' | 'crud'>('graph');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Database States
  const [memoryDb, setMemoryDb] = useState<any>(null);
  const [graphData, setGraphData] = useState<{ nodes: GraphNode[]; edges: GraphEdge[] }>({ nodes: [], edges: [] });
  const [cognitiveSummary, setCognitiveSummary] = useState('');
  
  // Graph Explorer States
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<string[]>([]);

  // Search Engine States
  const [searchType, setSearchType] = useState<'semantic' | 'keyword' | 'timeline' | 'crop' | 'disease'>('semantic');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Similarity Engine States
  const [similarityCrop, setSimilarityCrop] = useState('Grapes');
  const [similarityDesc, setSimilarityDesc] = useState('white powdery spots under leaves with dry yellow patches');
  const [similarityResult, setSimilarityResult] = useState<any | null>(null);

  // CRUD Form States
  const [crudCategory, setCrudCategory] = useState<'farmHistory' | 'cropHistory' | 'yieldHistory' | 'medicineHistory' | 'expertHistory'>('farmHistory');
  const [newRecord, setNewRecord] = useState<Record<string, any>>({});

  useEffect(() => {
    fetchMemoryDatabase();
    fetchKnowledgeGraph();
  }, []);

  const fetchMemoryDatabase = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/memory/db');
      const data = await res.json();
      if (data.success) {
        setMemoryDb(data.db);
      }
    } catch (err) {
      console.error('Failed to load memory database:', err);
      setError('Could not connect to memory database.');
    } finally {
      setLoading(false);
    }
  };

  const fetchKnowledgeGraph = async () => {
    try {
      const res = await fetch('/api/memory/knowledge-graph');
      const data = await res.json();
      if (data.success) {
        setGraphData(data.graph);
        setCognitiveSummary(data.summary);
      }
    } catch (err) {
      console.error('Failed to load Knowledge Graph:', err);
    }
  };

  // Node Click Behavior (highlights connected nodes & edges)
  const handleNodeClick = (node: GraphNode) => {
    if (selectedNode?.id === node.id) {
      // Deselect
      setSelectedNode(null);
      setHighlightedNodeIds([]);
      return;
    }

    setSelectedNode(node);
    
    // Find all directly connected nodes
    const connectedIds = [node.id];
    graphData.edges.forEach(edge => {
      if (edge.source === node.id) connectedIds.push(edge.target);
      if (edge.target === node.id) connectedIds.push(edge.source);
    });
    setHighlightedNodeIds(connectedIds);
  };

  // Multimodal Search Query Runner
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/memory/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: searchType, query: searchQuery, cropName: searchQuery, diseaseName: searchQuery })
      });
      const data = await res.json();
      if (data.success) {
        setSearchResults(data.results);
      }
    } catch (err) {
      console.error('Search query failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Pathology Similarity Analyzer
  const handleSimilarityCheck = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/memory/similarity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cropType: similarityCrop, description: similarityDesc })
      });
      const data = await res.json();
      if (data.success) {
        setSimilarityResult(data);
      }
    } catch (err) {
      console.error('Similarity check failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // CRUD Store Handler
  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `rec_${Date.now()}`;
    const timestamp = new Date().toISOString();
    
    const recordPayload = {
      id,
      timestamp,
      farmId: 'farm_default',
      ...newRecord
    };

    try {
      setLoading(true);
      const res = await fetch('/api/memory/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: crudCategory, record: recordPayload })
      });
      const data = await res.json();
      if (data.success) {
        setNewRecord({});
        fetchMemoryDatabase();
        fetchKnowledgeGraph();
        // Show success alert
        alert('Permanent record successfully saved to AI memory collections!');
      }
    } catch (err) {
      console.error('Failed to store record:', err);
    } finally {
      setLoading(false);
    }
  };

  // CRUD Delete Handler
  const handleDeleteRecord = async (category: any, id: string) => {
    if (!window.confirm('Are you sure you want to delete this event from permanent memory? This will rebuild the Knowledge Graph.')) return;

    try {
      setLoading(true);
      const res = await fetch('/api/memory/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, id })
      });
      const data = await res.json();
      if (data.success) {
        fetchMemoryDatabase();
        fetchKnowledgeGraph();
      }
    } catch (err) {
      console.error('Failed to delete memory:', err);
    } finally {
      setLoading(false);
    }
  };

  // Node Styling Helper
  const getNodeColor = (type: string) => {
    switch (type) {
      case 'Farmer': return 'bg-emerald-500 border-emerald-400 text-white';
      case 'Farm': return 'bg-teal-600 border-teal-500 text-white';
      case 'Season': return 'bg-blue-600 border-blue-500 text-white';
      case 'Crop': return 'bg-green-500 border-green-400 text-white';
      case 'Disease': return 'bg-rose-500 border-rose-400 text-white';
      case 'Medicine': return 'bg-purple-500 border-purple-400 text-white';
      case 'Result': return 'bg-amber-500 border-amber-400 text-black';
      case 'Yield': return 'bg-yellow-400 border-yellow-300 text-black';
      default: return 'bg-zinc-600 border-zinc-500 text-white';
    }
  };

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'Farmer': return <User className="w-4 h-4" />;
      case 'Farm': return <Layers className="w-4 h-4" />;
      case 'Season': return <Calendar className="w-4 h-4" />;
      case 'Crop': return <Sprout className="w-4 h-4" />;
      case 'Disease': return <AlertCircle className="w-4 h-4" />;
      case 'Medicine': return <Pill className="w-4 h-4" />;
      case 'Result': return <CheckCircle className="w-4 h-4" />;
      case 'Yield': return <TrendingUp className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  return (
    <div className="p-1 md:p-4 space-y-8 animate-in fade-in duration-300">
      
      {/* Title Header */}
      <div className="bg-[#0a0a0c]/90 p-6 rounded-2xl border border-brand-ink/15 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-brand-accent/15 border border-brand-accent/20 rounded-2xl text-brand-accent shadow-[0_0_15px_rgba(0,255,127,0.1)]">
            <Network className="w-8 h-8 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-brand-accent/15 text-brand-accent px-2 py-0.5 rounded-full font-mono font-extrabold border border-brand-accent/10">
                ACTIVE COGNITION STORAGE
              </span>
              <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-mono font-extrabold border border-blue-500/10">
                FIRESTORE ACTIVE
              </span>
            </div>
            <h1 className="font-sans font-black text-2xl md:text-3xl text-white mt-1">
              Saarthi Farm Knowledge Graph
            </h1>
            <p className="text-sm text-white/75 mt-0.5 font-medium">
              Google DeepMind Memory Engine for localized crops, past pathogens, yields, and expert consultations.
            </p>
          </div>
        </div>
        
        {/* Memory Stats Panel */}
        <div className="flex gap-3 bg-black/40 p-3 rounded-xl border border-brand-ink/10 self-start md:self-center">
          <div className="text-center px-4 border-r border-brand-ink/10">
            <span className="text-xs font-mono text-white/50 block uppercase">Nodes</span>
            <span className="text-lg font-black text-white font-mono">{graphData.nodes.length}</span>
          </div>
          <div className="text-center px-4 border-r border-brand-ink/10">
            <span className="text-xs font-mono text-white/50 block uppercase">Relations</span>
            <span className="text-lg font-black text-brand-accent font-mono">{graphData.edges.length}</span>
          </div>
          <div className="text-center px-4">
            <span className="text-xs font-mono text-white/50 block uppercase">Sync Rate</span>
            <span className="text-lg font-black text-blue-400 font-mono">100%</span>
          </div>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex flex-wrap gap-2.5 border-b border-brand-ink/10 pb-4">
        {[
          { id: 'graph', label: 'Graph Explorer', icon: Network },
          { id: 'search', label: 'Semantic Search', icon: Search },
          { id: 'similarity', label: 'Disease Similarity Analyzer', icon: Brain },
          { id: 'crud', label: 'Memory CRUD Manager', icon: Layers }
        ].map(t => (
          <motion.button
            key={t.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveTab(t.id as any)}
            className={`flex items-center gap-2.5 px-5 py-3 rounded-xl font-bold text-sm cursor-pointer border transition-all duration-300 ${
              activeTab === t.id 
                ? 'bg-brand-accent/15 border-brand-accent/40 text-brand-accent shadow-[inset_0_1px_4px_rgba(0,255,127,0.05)]'
                : 'bg-[#0a0a0c]/80 border-brand-ink/10 text-white/80 hover:text-white hover:border-white/20'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </motion.button>
        ))}
      </div>

      {/* Tab Panels */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* 1. KNOWLEDGE GRAPH EXPLORER PANEL */}
          {activeTab === 'graph' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Interactive Graph Box */}
              <div className="lg:col-span-8 flex flex-col space-y-4">
                <GlassCard className="bg-[#0a0a0c] p-4 flex-1 min-h-[500px] flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-2 left-2 z-10 flex items-center gap-2 bg-black/85 px-3 py-1.5 rounded-lg border border-brand-ink/15 text-[10px] font-mono text-white/75 uppercase font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
                    Click any node to explore relations
                  </div>
                  
                  {/* SVG Nodes and Relations Grid */}
                  <div className="relative flex-1 w-full flex items-center justify-center p-6 border border-brand-ink/10 rounded-xl bg-black/30 overflow-x-auto">
                    {/* SVG Connections/Edges */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none">
                      {/* Draw decorative connection lines inside grid positions */}
                      <g className="opacity-40">
                        {graphData.edges.map((edge, idx) => {
                          const sourceIndex = graphData.nodes.findIndex(n => n.id === edge.source);
                          const targetIndex = graphData.nodes.findIndex(n => n.id === edge.target);
                          
                          if (sourceIndex === -1 || targetIndex === -1) return null;
                          
                          // Grid Layout coordinates simulation
                          const srcX = 100 + (sourceIndex % 4) * 160 + (Math.floor(sourceIndex / 4) * 15);
                          const srcY = 80 + Math.floor(sourceIndex / 4) * 110;
                          
                          const tgtX = 100 + (targetIndex % 4) * 160 + (Math.floor(targetIndex / 4) * 15);
                          const tgtY = 80 + Math.floor(targetIndex / 4) * 110;

                          const isHighlighted = highlightedNodeIds.length > 0 && 
                                               highlightedNodeIds.includes(edge.source) && 
                                               highlightedNodeIds.includes(edge.target);

                          return (
                            <line
                              key={edge.id}
                              x1={srcX}
                              y1={srcY}
                              x2={tgtX}
                              y2={tgtY}
                              stroke={isHighlighted ? '#00ff7f' : 'rgba(255, 255, 255, 0.15)'}
                              strokeWidth={isHighlighted ? 3 : 1.5}
                              strokeDasharray={edge.relation === 'TREATED_WITH' || edge.relation === 'DIAGNOSED_WITH' ? '4,4' : 'none'}
                              className="transition-all duration-300"
                            />
                          );
                        })}
                      </g>
                    </svg>

                    {/* Nodes Array Container */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-12 gap-y-16 relative w-full max-w-2xl z-10 py-6">
                      {graphData.nodes.map((node, idx) => {
                        const isHighlighted = highlightedNodeIds.length === 0 || highlightedNodeIds.includes(node.id);
                        const isSelected = selectedNode?.id === node.id;

                        return (
                          <motion.div
                            key={node.id}
                            whileHover={{ scale: 1.05, y: -2 }}
                            onClick={() => handleNodeClick(node)}
                            className={`p-3.5 rounded-2xl border text-center flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${getNodeColor(node.type)} ${
                              isSelected 
                                ? 'ring-4 ring-brand-accent/50 scale-105 shadow-[0_0_20px_rgba(0,255,127,0.3)]' 
                                : isHighlighted 
                                  ? 'opacity-100 shadow-md' 
                                  : 'opacity-25'
                            }`}
                          >
                            <div className="bg-black/20 p-2 rounded-lg mb-1.5">
                              {getNodeIcon(node.type)}
                            </div>
                            <span className="text-xs font-extrabold tracking-tight block max-w-[120px] truncate leading-tight">
                              {node.label}
                            </span>
                            <span className="text-[9px] font-mono font-bold tracking-widest uppercase opacity-75 mt-1 block">
                              {node.type}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                  
                  {/* Legend Board */}
                  <div className="flex flex-wrap gap-4 pt-4 border-t border-brand-ink/5 text-xs text-white/70">
                    <span className="font-bold text-white uppercase font-mono">LEGEND:</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Farmer</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span> Farm</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Season</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-green-500"></span> Crop</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Disease</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span> Medicine</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-yellow-400"></span> Yield</span>
                  </div>
                </GlassCard>
              </div>

              {/* Node Inspector & Cognitive Summary */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                
                {/* Node Inspector Panel */}
                <GlassCard className="bg-[#0a0a0c] p-5 border border-brand-ink/15">
                  <h3 className="font-sans font-black text-lg text-white mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-brand-accent" />
                    Relation Node Inspector
                  </h3>
                  
                  {selectedNode ? (
                    <div className="space-y-4 animate-in fade-in duration-200">
                      <div className={`p-4 rounded-xl border flex items-center gap-3.5 ${getNodeColor(selectedNode.type)}`}>
                        <div className="bg-black/25 p-2.5 rounded-lg shrink-0">
                          {getNodeIcon(selectedNode.type)}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-base leading-tight">{selectedNode.label}</h4>
                          <p className="text-[10px] font-mono font-bold tracking-wider uppercase opacity-80">{selectedNode.type} Node</p>
                        </div>
                      </div>
                      
                      <div className="space-y-2.5">
                        <span className="text-xs font-mono font-bold text-white/50 uppercase block">NODE PROPERTIES:</span>
                        <div className="bg-black/40 p-3.5 rounded-xl border border-brand-ink/10 space-y-2">
                          {Object.entries(selectedNode.properties).map(([k, v]) => (
                            <div key={k} className="flex justify-between items-center text-xs">
                              <span className="font-bold text-white/70 capitalize font-mono">{k.replace(/([A-Z])/g, ' $1')}:</span>
                              <span className="font-extrabold text-white">{String(v)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Display active edges */}
                      <div className="space-y-2.5">
                        <span className="text-xs font-mono font-bold text-white/50 uppercase block">GRAPH CONNECTIONS:</span>
                        <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                          {graphData.edges
                            .filter(e => e.source === selectedNode.id || e.target === selectedNode.id)
                            .map(edge => {
                              const otherNodeId = edge.source === selectedNode.id ? edge.target : edge.source;
                              const otherNode = graphData.nodes.find(n => n.id === otherNodeId);
                              return (
                                <div key={edge.id} className="p-2 bg-black/20 rounded-lg border border-brand-ink/5 flex justify-between items-center text-xs">
                                  <span className="text-brand-accent font-mono font-black uppercase text-[10px]">{edge.relation}</span>
                                  <span className="font-extrabold text-white truncate max-w-[150px]">{otherNode?.label} ({otherNode?.type})</span>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 text-center text-white/55 flex flex-col items-center">
                      <HelpCircle className="w-12 h-12 text-white/10 mb-3" />
                      <p className="text-sm font-bold">No Node Selected</p>
                      <p className="text-xs mt-1 max-w-[200px] mx-auto">Click any bubble in the knowledge graph to query properties and connected nodes.</p>
                    </div>
                  )}
                </GlassCard>

                {/* Cognitive Summary Banner */}
                <GlassCard className="bg-brand-accent/5 border border-brand-accent/15 p-5">
                  <h3 className="font-sans font-black text-sm text-brand-accent block uppercase tracking-widest mb-3">
                    🧠 Memory Brain Digest
                  </h3>
                  <div className="text-xs font-medium text-white/90 leading-relaxed font-mono whitespace-pre-wrap">
                    {cognitiveSummary || "Loading brain cognitive summary..."}
                  </div>
                </GlassCard>

              </div>
            </div>
          )}

          {/* 2. MULTIMODAL SEARCH PANEL */}
          {activeTab === 'search' && (
            <div className="space-y-6">
              <GlassCard className="bg-[#0a0a0c] p-6 border border-brand-ink/15">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                  
                  {/* Select type */}
                  <div className="w-full md:w-64">
                    <label className="text-xs font-mono font-bold text-white/50 uppercase block mb-1.5">Search Engine Type</label>
                    <select
                      value={searchType}
                      onChange={(e: any) => setSearchType(e.target.value)}
                      className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm font-bold text-white focus:border-brand-accent focus:outline-none"
                    >
                      <option value="semantic">🧠 Jaccard Semantic Search</option>
                      <option value="keyword">🔍 Plain Keyword Search</option>
                      <option value="crop">🌾 Filter By Crop Name</option>
                      <option value="disease">🍂 Filter By Disease Name</option>
                    </select>
                  </div>

                  {/* Search query input */}
                  <div className="flex-1 w-full">
                    <label className="text-xs font-mono font-bold text-white/50 uppercase block mb-1.5">Search Query</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="e.g. Tomato blight treatment copper oxide, Cotton yield Kharif, or Ramesh Patil"
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        className="w-full bg-black border border-brand-ink/15 pl-11 pr-4 py-3.5 rounded-xl text-sm font-bold text-white placeholder-white/35 focus:border-brand-accent focus:outline-none"
                      />
                      <Search className="absolute left-4 top-4 w-4 h-4 text-white/40" />
                    </div>
                  </div>

                  {/* Search Button */}
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleSearch}
                    className="w-full md:w-auto self-end bg-brand-accent text-black font-black font-mono text-sm px-8 py-3.5 rounded-xl shadow-md cursor-pointer hover:bg-brand-accent/90 shrink-0 mt-4 md:mt-0"
                  >
                    RUN COGNITIVE SEARCH
                  </motion.button>
                </div>
              </GlassCard>

              {/* Search Results rendering */}
              <div className="space-y-4">
                <SectionHeader title="Grounded Memories Retrieved" subtitle={`${searchResults.length} events matching search criteria`} />
                
                {searchResults.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {searchResults.map((rec, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-5 hover:border-brand-accent/30 transition-all duration-300 relative group overflow-hidden"
                      >
                        <span className="absolute top-0 right-0 bg-brand-accent/10 border-l border-b border-brand-accent/20 px-3 py-1 text-[9px] font-mono font-bold text-brand-accent uppercase rounded-bl-xl">
                          {rec._searchType ? rec._searchType.replace('_', ' ') : 'MEMORY NODE'}
                        </span>
                        
                        <div className="flex items-start gap-4">
                          <div className="p-2.5 bg-black rounded-xl border border-brand-ink/10 text-brand-accent shrink-0 mt-1">
                            {rec._searchType === 'medicine_history' ? <Pill className="w-5 h-5" /> :
                             rec._searchType === 'expert_history' ? <User className="w-5 h-5" /> :
                             rec._searchType === 'crop_history' ? <Sprout className="w-5 h-5" /> :
                             <Activity className="w-5 h-5" />}
                          </div>
                          <div className="space-y-2 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-extrabold text-white text-base leading-tight">
                                {rec.activity || rec.diseaseName || rec.expertName || rec.cropName}
                              </h4>
                            </div>
                            <p className="text-xs text-white/50 font-mono font-bold flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" /> 
                              {new Date(rec.timestamp || rec.sowingDate).toLocaleDateString()}
                            </p>
                            
                            <p className="text-sm font-medium text-white/80 leading-relaxed pt-1">
                              {rec.notes || rec.symptoms || rec.adviceGiven || `Planted ${rec.cropName} crop variety ${rec.variety || 'N/A'} for season ${rec.season}.`}
                            </p>
                            
                            {rec.result && (
                              <div className="flex gap-2.5 pt-2 flex-wrap">
                                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-mono border border-emerald-500/15 px-2.5 py-0.5 rounded font-extrabold uppercase">
                                  Result: {rec.result}
                                </span>
                                <span className="text-[10px] bg-purple-500/10 text-purple-400 font-mono border border-purple-500/15 px-2.5 py-0.5 rounded font-extrabold uppercase">
                                  Medicine: {rec.medicineName}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="py-20 text-center bg-black/20 rounded-2xl border border-brand-ink/5 text-white/45 flex flex-col items-center">
                    <Search className="w-12 h-12 text-white/10 mb-3" />
                    <p className="text-sm font-bold">No Memory Matches Found</p>
                    <p className="text-xs mt-1 max-w-[280px] mx-auto">Try typing broad terms like 'Tomato', 'Grapes', 'Blight', 'Patil' or 'spraying'.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. SIMILARITY ANALYZER PANEL */}
          {activeTab === 'similarity' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Input Form */}
              <GlassCard className="bg-[#0a0a0c] p-6 border border-brand-ink/15 space-y-5">
                <h3 className="font-sans font-black text-lg text-white flex items-center gap-2">
                  <Brain className="w-5 h-5 text-brand-accent animate-pulse" />
                  Compare Symptom Pathology With Memories
                </h3>
                
                <p className="text-xs text-white/70 leading-relaxed font-medium">
                  Whenever a farmer uploads crop observations or disease descriptions, this module scans prior cases in the permanent Knowledge Graph database to compare outcomes, matching medication dosages, and recovery days.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-mono font-bold text-white/50 uppercase block mb-1.5">Crop Cultivation Type</label>
                    <select
                      value={similarityCrop}
                      onChange={(e) => setSimilarityCrop(e.target.value)}
                      className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm font-bold text-white focus:border-brand-accent focus:outline-none"
                    >
                      <option value="Grapes">🍇 Thompson Grapes</option>
                      <option value="Onion">🧅 Red Onion</option>
                      <option value="Tomato">🍅 Hybrid Tomato</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-mono font-bold text-white/50 uppercase block mb-1.5">Observations / Symptom Details</label>
                    <textarea
                      rows={4}
                      value={similarityDesc}
                      onChange={(e) => setSimilarityDesc(e.target.value)}
                      placeholder="Describe leaf yellowing, spots, mold, or insect tunnels..."
                      className="w-full bg-black border border-brand-ink/15 p-3.5 rounded-xl text-sm font-bold text-white focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSimilarityCheck}
                    className="w-full bg-brand-accent text-black font-black font-mono text-sm py-4 rounded-xl shadow-md cursor-pointer hover:bg-brand-accent/90"
                  >
                    SCAN SIMILARITY MATRIX
                  </motion.button>
                </div>
              </GlassCard>

              {/* Analyzer Results */}
              <div className="flex flex-col">
                {similarityResult ? (
                  <GlassCard className="bg-black/40 border border-brand-accent/20 p-6 flex-1 space-y-6">
                    {similarityResult.similarFound ? (
                      <div className="space-y-6 animate-in fade-in duration-300">
                        <div className="flex items-center justify-between border-b border-brand-ink/10 pb-4">
                          <div>
                            <span className="text-[10px] font-mono font-bold text-brand-accent block uppercase">COMPARE SUCCESS RATE</span>
                            <h4 className="font-extrabold text-white text-lg mt-0.5">Similar Match Located!</h4>
                          </div>
                          <div className="bg-brand-accent/15 border border-brand-accent/30 text-brand-accent font-mono text-xl font-black px-4 py-2 rounded-xl shadow-inner">
                            {similarityResult.comparisonResult.matchPercentage}% MATCH
                          </div>
                        </div>

                        {/* Comparative Breakdown */}
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <span className="text-xs font-mono font-bold text-white/50 uppercase block">SIMILAR CASE METADATA:</span>
                            <div className="p-4 bg-[#0a0a0c] border border-brand-ink/10 rounded-xl">
                              <div className="flex justify-between items-center mb-1">
                                <span className="font-extrabold text-white text-sm">{similarityResult.previousDiagnosis.diseaseName}</span>
                                <span className="text-[10px] font-mono font-bold text-white/45">{new Date(similarityResult.previousDiagnosis.timestamp).toLocaleDateString()}</span>
                              </div>
                              <p className="text-xs text-white/70 italic">"Symptoms: {similarityResult.previousDiagnosis.symptoms}"</p>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <span className="text-xs font-mono font-bold text-white/50 uppercase block">DIAGNOSTIC ANALYTICS OVERLAPS:</span>
                            <p className="text-sm text-white/90 leading-relaxed font-medium bg-black p-4 rounded-xl border border-brand-ink/5">
                              {similarityResult.comparisonResult.diagnosticSummary}
                            </p>
                          </div>

                          <div className="space-y-1.5">
                            <span className="text-xs font-mono font-bold text-white/50 uppercase block">TREATMENT & EFFICACY OUTCOME:</span>
                            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-2">
                              <p className="text-sm font-bold text-emerald-400">
                                {similarityResult.comparisonResult.effectiveTreatment}
                              </p>
                              <p className="text-xs font-semibold text-white/80">
                                {similarityResult.comparisonResult.dosageAdvice}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-20 text-center text-white/55 flex flex-col items-center">
                        <AlertCircle className="w-12 h-12 text-white/15 mb-3" />
                        <p className="text-sm font-bold">No Overlapping Crop Cases In Memory</p>
                        <p className="text-xs mt-1 max-w-[240px] mx-auto">We do not have existing diagnostic databases for this crop species yet.</p>
                      </div>
                    )}
                  </GlassCard>
                ) : (
                  <GlassCard hoverEffect={false} className="bg-black/20 border border-brand-ink/5 flex-1 flex flex-col items-center justify-center text-center p-8 py-20">
                    <Brain className="w-16 h-16 text-white/5 mb-4 animate-bounce" />
                    <h4 className="font-extrabold text-white text-base">Awaiting Diagnostic Input</h4>
                    <p className="text-xs text-white/45 max-w-[240px] mx-auto mt-1">Provide symptoms and click analyze to compute the similarity metrics against previous crop blights.</p>
                  </GlassCard>
                )}
              </div>
            </div>
          )}

          {/* 4. CRUD MEMORY MANAGER PANEL */}
          {activeTab === 'crud' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Add record form */}
              <div className="lg:col-span-5">
                <GlassCard className="bg-[#0a0a0c] p-6 border border-brand-ink/15">
                  <h3 className="font-sans font-black text-lg text-white mb-4 flex items-center gap-2">
                    <Plus className="w-5 h-5 text-brand-accent" />
                    Add Permanent Memory Node
                  </h3>

                  <form onSubmit={handleAddRecord} className="space-y-4">
                    <div>
                      <label className="text-xs font-mono font-bold text-white/50 uppercase block mb-1.5">Memory Category</label>
                      <select
                        value={crudCategory}
                        onChange={(e: any) => {
                          setCrudCategory(e.target.value);
                          setNewRecord({});
                        }}
                        className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm font-bold text-white focus:border-brand-accent focus:outline-none"
                      >
                        <option value="farmHistory">🚜 Farm History (Activities)</option>
                        <option value="cropHistory">🌾 Crop History (Planted)</option>
                        <option value="yieldHistory">💰 Yield & Revenue Records</option>
                        <option value="medicineHistory">💊 Medicine & Spray History</option>
                        <option value="expertHistory">👨‍🌾 Expert Visits & Advice</option>
                      </select>
                    </div>

                    {/* DYNAMIC FIELD RENDERERS BASED ON CATEGORY */}
                    {crudCategory === 'farmHistory' && (
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Activity Name</label>
                          <input type="text" placeholder="e.g. Tilling, Pruning" required value={newRecord.activity || ''} onChange={e => setNewRecord({ ...newRecord, activity: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Notes / Description</label>
                          <textarea placeholder="e.g. Ground plowed to 15cm deep" required value={newRecord.notes || ''} onChange={e => setNewRecord({ ...newRecord, notes: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Operator</label>
                          <input type="text" placeholder="Rajesh Kumar" required value={newRecord.operator || ''} onChange={e => setNewRecord({ ...newRecord, operator: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                      </div>
                    )}

                    {crudCategory === 'cropHistory' && (
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Crop Name</label>
                          <input type="text" placeholder="e.g. Grapes, Onion" required value={newRecord.cropName || ''} onChange={e => setNewRecord({ ...newRecord, cropName: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Season</label>
                          <select required value={newRecord.season || ''} onChange={e => setNewRecord({ ...newRecord, season: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent">
                            <option value="">Select Season</option>
                            <option value="Kharif">Kharif (Monsoon)</option>
                            <option value="Rabi">Rabi (Winter)</option>
                            <option value="Zaid">Zaid (Summer)</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Year</label>
                          <input type="number" placeholder="2026" required value={newRecord.year || ''} onChange={e => setNewRecord({ ...newRecord, year: parseInt(e.target.value) })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Area Planted (Acres)</label>
                          <input type="number" step="0.1" placeholder="3.2" required value={newRecord.areaPlanted || ''} onChange={e => setNewRecord({ ...newRecord, areaPlanted: parseFloat(e.target.value) })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Sowing Date</label>
                          <input type="date" required value={newRecord.sowingDate || ''} onChange={e => setNewRecord({ ...newRecord, sowingDate: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Status</label>
                          <select required value={newRecord.status || ''} onChange={e => setNewRecord({ ...newRecord, status: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent">
                            <option value="Growing">Growing</option>
                            <option value="Harvested">Harvested</option>
                            <option value="Failed">Failed</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {crudCategory === 'yieldHistory' && (
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Crop Name</label>
                          <input type="text" placeholder="Onion, Wheat" required value={newRecord.cropName || ''} onChange={e => setNewRecord({ ...newRecord, cropName: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Year</label>
                          <input type="number" placeholder="2026" required value={newRecord.year || ''} onChange={e => setNewRecord({ ...newRecord, year: parseInt(e.target.value) })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Quantity</label>
                          <input type="number" placeholder="180" required value={newRecord.quantity || ''} onChange={e => setNewRecord({ ...newRecord, quantity: parseFloat(e.target.value) })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Unit</label>
                          <input type="text" placeholder="Quintals" required value={newRecord.unit || ''} onChange={e => setNewRecord({ ...newRecord, unit: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Total Revenue (INR)</label>
                          <input type="number" placeholder="270000" required value={newRecord.revenue || ''} onChange={e => setNewRecord({ ...newRecord, revenue: parseFloat(e.target.value) })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                      </div>
                    )}

                    {crudCategory === 'medicineHistory' && (
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Disease/Pathogen Name</label>
                          <input type="text" placeholder="Downy Mildew, Purple Blotch" required value={newRecord.diseaseName || ''} onChange={e => setNewRecord({ ...newRecord, diseaseName: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Crop Host Name</label>
                          <input type="text" placeholder="Grapes" required value={newRecord.cropName || ''} onChange={e => setNewRecord({ ...newRecord, cropName: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Symptoms Description</label>
                          <input type="text" placeholder="Oil spots, white downy underneath" required value={newRecord.symptoms || ''} onChange={e => setNewRecord({ ...newRecord, symptoms: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Medicine Name (Active Agent)</label>
                          <input type="text" placeholder="Copper Oxychloride" required value={newRecord.medicineName || ''} onChange={e => setNewRecord({ ...newRecord, medicineName: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Dosage Applied</label>
                          <input type="text" placeholder="3g/L spray" required value={newRecord.dosage || ''} onChange={e => setNewRecord({ ...newRecord, dosage: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Recovery Duration (Days)</label>
                          <input type="number" placeholder="8" required value={newRecord.recoveryDays || ''} onChange={e => setNewRecord({ ...newRecord, recoveryDays: parseInt(e.target.value) })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Efficacy Outcome</label>
                          <select required value={newRecord.result || ''} onChange={e => setNewRecord({ ...newRecord, result: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent">
                            <option value="Effective">Effective (Successful)</option>
                            <option value="Partial">Partial Control</option>
                            <option value="Ineffective">Ineffective</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {crudCategory === 'expertHistory' && (
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Expert Name</label>
                          <input type="text" placeholder="Dr. Ramesh Patil" required value={newRecord.expertName || ''} onChange={e => setNewRecord({ ...newRecord, expertName: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Role / Department</label>
                          <input type="text" placeholder="Chief Agronomist" required value={newRecord.role || ''} onChange={e => setNewRecord({ ...newRecord, role: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Symptoms Observed</label>
                          <input type="text" placeholder="Halo lesions and blossom end burns" required value={newRecord.symptomsObserved || ''} onChange={e => setNewRecord({ ...newRecord, symptomsObserved: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                        <div>
                          <label className="text-xs font-mono font-bold text-white/50 block mb-1">Advice Details Given</label>
                          <textarea placeholder="Apply foliar calcium nitrate..." required value={newRecord.adviceGiven || ''} onChange={e => setNewRecord({ ...newRecord, adviceGiven: e.target.value })} className="w-full bg-black border border-brand-ink/15 p-3 rounded-xl text-sm text-white focus:outline-none focus:border-brand-accent" />
                        </div>
                      </div>
                    )}

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="w-full bg-brand-accent text-black font-black font-mono text-sm py-3.5 rounded-xl mt-4 cursor-pointer hover:bg-brand-accent/90"
                    >
                      COMMIT NODE TO STORE
                    </motion.button>
                  </form>
                </GlassCard>
              </div>

              {/* View Records & Delete them */}
              <div className="lg:col-span-7 space-y-4">
                <SectionHeader title="Active Datasets" subtitle="Review memory table rows and prune logs" />
                
                <div className="space-y-3.5 max-h-[600px] overflow-y-auto pr-2">
                  {memoryDb && memoryDb[crudCategory] && (memoryDb[crudCategory] as any[]).length > 0 ? (
                    (memoryDb[crudCategory] as any[]).map((rec: any, idx: number) => (
                      <div
                        key={rec.id}
                        className="p-4 bg-[#0a0a0c] border border-brand-ink/10 rounded-xl flex items-start justify-between gap-4 hover:border-brand-ink/20 transition-colors"
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-white text-sm truncate">
                              {rec.activity || rec.cropName || rec.expertName || rec.diseaseName}
                            </h4>
                            {rec.season && (
                              <span className="bg-brand-accent/10 border border-brand-accent/20 text-brand-accent text-[9px] font-mono font-bold px-2 py-0.5 rounded">
                                {rec.season} {rec.year}
                              </span>
                            )}
                          </div>
                          
                          <p className="text-xs text-white/80 leading-relaxed font-medium">
                            {rec.notes || rec.symptoms || rec.adviceGiven || `Planted variety ${rec.variety || 'N/A'}`}
                          </p>
                          
                          <div className="flex items-center gap-3 text-[10px] text-white/50 font-mono font-bold">
                            <span>ID: {rec.id}</span>
                            <span>•</span>
                            <span>{new Date(rec.timestamp || rec.sowingDate).toLocaleDateString()}</span>
                          </div>
                        </div>

                        <motion.button
                          whileHover={{ scale: 1.1, color: '#f43f5e' }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleDeleteRecord(crudCategory, rec.id)}
                          className="text-white/40 p-1.5 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer self-center"
                          title="Prune this node"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </motion.button>
                      </div>
                    ))
                  ) : (
                    <div className="py-20 text-center bg-black/10 rounded-xl border border-brand-ink/5 text-white/45 flex flex-col items-center">
                      <Layers className="w-10 h-10 text-white/10 mb-2" />
                      <p className="text-sm font-bold">No Records Found</p>
                      <p className="text-xs mt-0.5">Start seeding your farm timeline above.</p>
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </motion.div>
      </AnimatePresence>

    </div>
  );
}
