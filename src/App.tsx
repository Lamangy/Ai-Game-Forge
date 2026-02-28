import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, 
  Play, 
  Terminal, 
  Gamepad2, 
  BookOpen, 
  Palette, 
  Code2, 
  Cpu,
  ChevronRight,
  Loader2,
  Save,
  RefreshCw,
  Zap,
  Volume2,
  Scale,
  FileText,
  Bug,
  X,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  generateGameStory, 
  generateGameCode, 
  generateGameAsset,
  generateSoundDesign,
  generateBalancing,
  generateDocumentation,
  generateTests,
  AgentInstructions,
  BackendConfig
} from './services/geminiService';

interface LogEntry {
  id: string;
  agent: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'thought';
  timestamp: Date;
}

interface GameProject {
  id: string;
  title: string;
  story: string;
  html: string;
  css: string;
  js: string;
  previewUrl?: string;
  assets: string[];
  soundDesign?: string;
  balancingReport?: string;
  documentation?: string;
  testReport?: string;
}

import JSZip from 'jszip';

const AGENT_EXAMPLES: Record<string, string> = {
  storyWriter: "e.g. Write in the style of H.P. Lovecraft. Focus on psychological horror and cosmic dread.",
  gameDeveloper: "e.g. Use a retro pixel-art aesthetic. Implement tight platforming controls and a double-jump mechanic.",
  soundDesigner: "e.g. Dark ambient music with industrial drones. Sound effects should have a metallic, echoing quality.",
  balancingExpert: "e.g. Ensure a smooth difficulty curve. The first level should be a tutorial, level 5 should be a major challenge.",
  documentationAgent: "e.g. Write for absolute beginners. Include a section on hidden secrets and speedrunning tips.",
  testAgent: "e.g. Pay special attention to collision detection at screen boundaries and performance on low-end devices."
};

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [project, setProject] = useState<GameProject | null>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview' | 'logs' | 'docs'>('editor');
  const [backend, setBackend] = useState<'gemini' | 'ollama'>('gemini');
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'agents' | 'ollama'>('agents');
  const [previewKey, setPreviewKey] = useState(0);
  const [ollamaConfig, setOllamaConfig] = useState({
    url: 'http://localhost:11434',
    model: 'qwen2.5-coder',
    status: 'unknown' as 'unknown' | 'connected' | 'error'
  });
  const [instructions, setInstructions] = useState<AgentInstructions>({
    storyWriter: '',
    gameDeveloper: '',
    soundDesigner: '',
    balancingExpert: '',
    documentationAgent: '',
    testAgent: ''
  });
  
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const addLog = (agent: string, message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      agent,
      message,
      type,
      timestamp: new Date()
    }]);
  };

  const handleRestartPreview = () => {
    setPreviewKey(prev => prev + 1);
    addLog('System', 'Restarting game preview...', 'info');
  };

  const handleDownloadZip = async () => {
    if (!project) return;
    
    addLog('System', 'Preparing ZIP archive...', 'info');
    const zip = new JSZip();
    
    const fullHtml = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${project.title}</title>
    <style>${project.css}</style>
</head>
<body>
    ${project.html}
    <script>${project.js}</script>
</body>
</html>`;

    zip.file("index.html", fullHtml);
    zip.file("story.md", project.story);
    if (project.documentation) zip.file("documentation.md", project.documentation);
    if (project.soundDesign) zip.file("sound_design.md", project.soundDesign);
    if (project.balancingReport) zip.file("balancing_report.md", project.balancingReport);
    if (project.testReport) zip.file("test_report.md", project.testReport);

    const content = await zip.generateAsync({ type: "blob" });
    const url = window.URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.title.replace(/\s+/g, '_')}_project.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    addLog('System', 'ZIP archive downloaded successfully.', 'success');
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setIsGenerating(true);
    setLogs([]);
    setProject(null);
    setActiveTab('logs');

    const backendConfig: BackendConfig = {
      type: backend,
      ollama: backend === 'ollama' ? { url: ollamaConfig.url, model: ollamaConfig.model } : undefined
    };

    try {
      // 1. Project Manager starts
      addLog('Project Manager', `Initializing project: "${prompt}" using ${backend.toUpperCase()} backend`, 'info');
      
      // 2. Story Writer
      addLog('Story Writer', 'Crafting game lore and mechanics...', 'info');
      const storyRes = await generateGameStory(prompt, instructions.storyWriter, backendConfig);
      addLog('Story Writer', 'Lore generated successfully.', 'success');
      
      // 3. Graphic Designer
      addLog('Graphic Designer', 'Generating main visual assets...', 'info');
      const asset = await generateGameAsset(`${prompt} main character`);
      addLog('Graphic Designer', 'Assets generated.', 'success');

      // 4. Game Developer
      addLog('Game Developer', 'Writing game engine and logic...', 'info');
      const code = await generateGameCode(storyRes.content, instructions.gameDeveloper, backendConfig);
      addLog('Game Developer', 'Code generation complete.', 'success');

      // 5. Sound Designer
      addLog('Sound Designer', 'Designing the acoustic atmosphere...', 'info');
      const soundDesign = await generateSoundDesign(storyRes.content, instructions.soundDesigner, backendConfig);
      addLog('Sound Designer', 'Soundscape designed.', 'success');

      // 6. Balancing Expert
      addLog('Balancing Expert', 'Analyzing mechanics for fairness...', 'info');
      const balancingReport = await generateBalancing(storyRes.content, JSON.stringify(code), instructions.balancingExpert, backendConfig);
      addLog('Balancing Expert', 'Balancing report ready.', 'success');

      // 7. Documentation Agent
      addLog('Documentation Agent', 'Writing manuals and technical docs...', 'info');
      const documentation = await generateDocumentation(storyRes.content, JSON.stringify(code), instructions.documentationAgent, backendConfig);
      addLog('Documentation Agent', 'Documentation complete.', 'success');

      // 8. Test Agent
      addLog('Test Agent', 'Performing virtual QA and bug hunting...', 'info');
      const testReport = await generateTests(JSON.stringify(code), instructions.testAgent, backendConfig);
      addLog('Test Agent', 'QA report finalized.', 'success');

      // 9. Save and Preview
      addLog('Project Manager', 'Assembling final build...', 'info');
      const projectId = Math.random().toString(36).substr(2, 9);
      
      const saveRes = await fetch('/api/save-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...code, projectId })
      });
      
      const { url } = await saveRes.json();
      
      setProject({
        id: projectId,
        title: 'New Game',
        story: storyRes.content,
        ...code,
        previewUrl: url,
        assets: [asset],
        soundDesign,
        balancingReport,
        documentation,
        testReport
      });

      addLog('Project Manager', 'Game is live! Check the preview tab.', 'success');
      setActiveTab('preview');
    } catch (error: any) {
      addLog('System', `Error: ${error.message}`, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const updateInstruction = (agent: keyof AgentInstructions, value: string) => {
    setInstructions(prev => ({ ...prev, [agent]: value }));
  };

  const checkOllamaConnection = async () => {
    setOllamaConfig(prev => ({ ...prev, status: 'unknown' }));
    try {
      const response = await fetch(`${ollamaConfig.url}/api/tags`);
      if (response.ok) {
        setOllamaConfig(prev => ({ ...prev, status: 'connected' }));
        addLog('System', 'Ollama connection successful.', 'success');
      } else {
        throw new Error('Ollama returned an error status.');
      }
    } catch (error) {
      setOllamaConfig(prev => ({ ...prev, status: 'error' }));
      addLog('System', 'Ollama connection failed. Make sure Ollama is running and CORS is enabled.', 'error');
    }
  };

  return (
    <div className="flex h-screen overflow-hidden text-sm">
      {/* Sidebar - Configuration */}
      <aside className="w-64 border-r border-neutral-800 flex flex-col glass-panel">
        <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Zap className="text-black w-5 h-5" />
            </div>
            <h1 className="font-bold text-lg tracking-tight">GameForge</h1>
          </div>
          <button 
            onClick={() => setShowSettings(true)}
            className="p-1.5 hover:bg-neutral-800 rounded-md text-neutral-400 transition-colors"
          >
            <Settings size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <section>
            <label className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold mb-3 block">
              Model Backend
            </label>
            <div className="space-y-2">
              <button 
                onClick={() => setBackend('gemini')}
                className={`w-full flex items-center gap-3 p-2 rounded-md transition-colors ${backend === 'gemini' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'hover:bg-neutral-800 text-neutral-400'}`}
              >
                <Cpu size={16} />
                <span>Gemini (API)</span>
              </button>
              <button 
                onClick={() => setBackend('ollama')}
                className={`w-full flex items-center gap-3 p-2 rounded-md transition-colors ${backend === 'ollama' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'hover:bg-neutral-800 text-neutral-400'}`}
              >
                <RefreshCw size={16} />
                <span>Ollama (Local)</span>
              </button>
            </div>
          </section>

          <section>
            <label className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold mb-3 block">
              Active Agents
            </label>
            <div className="space-y-1">
              {[
                { name: 'Project Manager', icon: Settings },
                { name: 'Story Writer', icon: BookOpen },
                { name: 'Graphic Designer', icon: Palette },
                { name: 'Game Developer', icon: Code2 },
                { name: 'Sound Designer', icon: Volume2 },
                { name: 'Balancing Expert', icon: Scale },
                { name: 'Documentation Agent', icon: FileText },
                { name: 'Test Agent', icon: Bug },
              ].map(agent => (
                <div key={agent.name} className="flex items-center gap-3 p-2 text-neutral-400">
                  <agent.icon size={14} />
                  <span className="text-xs">{agent.name}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-neutral-800 bg-neutral-900/50">
          <div className="flex items-center justify-between text-[10px] text-neutral-500">
            <span>Status</span>
            <span className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Online
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative">
        {/* Header Tabs */}
        <header className="h-12 border-b border-neutral-800 flex items-center px-4 justify-between bg-neutral-900/30">
          <div className="flex gap-4">
            {[
              { id: 'editor', label: 'Creator', icon: Gamepad2 },
              { id: 'preview', label: 'Live Preview', icon: Play },
              { id: 'logs', label: 'Agent Logs', icon: Terminal },
              { id: 'docs', label: 'Reports & Docs', icon: FileText },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3 py-1 rounded-md transition-all ${activeTab === tab.id ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-neutral-300'}`}
              >
                <tab.icon size={14} />
                <span className="font-medium text-xs">{tab.label}</span>
              </button>
            ))}
          </div>
          
          {project && (
            <div className="flex gap-2">
              {activeTab === 'preview' && (
                <button 
                  onClick={handleRestartPreview}
                  className="text-[10px] flex items-center gap-1.5 px-3 py-1 bg-neutral-800 text-neutral-300 font-bold rounded uppercase tracking-wider hover:bg-neutral-700 transition-colors"
                >
                  <RefreshCw size={12} />
                  Restart
                </button>
              )}
              <button 
                onClick={handleDownloadZip}
                className="text-[10px] flex items-center gap-1.5 px-3 py-1 bg-emerald-500 text-black font-bold rounded uppercase tracking-wider hover:bg-emerald-400 transition-colors"
              >
                <Save size={12} />
                Download ZIP
              </button>
            </div>
          )}
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            {activeTab === 'editor' && (
              <motion.div 
                key="editor"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="h-full flex flex-col items-center justify-center p-8"
              >
                <div className="max-w-2xl w-full space-y-8">
                  <div className="text-center space-y-2">
                    <h2 className="text-3xl font-bold tracking-tight">What game shall we build?</h2>
                    <p className="text-neutral-500">Describe your vision, and our agents will handle the rest.</p>
                  </div>

                  <div className="relative group">
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g. A retro pixel-art space shooter where you collect crystals to upgrade your ship..."
                      className="w-full h-40 bg-neutral-900 border border-neutral-800 rounded-xl p-4 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none placeholder:text-neutral-700"
                    />
                    <button
                      onClick={handleGenerate}
                      disabled={isGenerating || !prompt.trim()}
                      className="absolute bottom-4 right-4 bg-emerald-500 text-black px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-500/20"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="animate-spin" size={18} />
                          Forging...
                        </>
                      ) : (
                        <>
                          Generate Game
                          <ChevronRight size={18} />
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    {[
                      "Cyberpunk Platformer",
                      "Medieval Dungeon Crawler",
                      "Zen Garden Simulator"
                    ].map(suggestion => (
                      <button
                        key={suggestion}
                        onClick={() => setPrompt(suggestion)}
                        className="p-3 rounded-lg border border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900 text-neutral-500 text-xs transition-all text-left"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'preview' && (
              <motion.div 
                key="preview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full w-full bg-black flex flex-col"
              >
                {project?.previewUrl ? (
                  <iframe 
                    key={previewKey}
                    src={project.previewUrl} 
                    className="flex-1 w-full border-none"
                    title="Game Preview"
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-neutral-600 space-y-4">
                    <Gamepad2 size={48} strokeWidth={1} />
                    <p>No game generated yet. Head to the Creator tab to start.</p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'logs' && (
              <motion.div 
                key="logs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col bg-neutral-950 p-4 font-mono text-xs overflow-y-auto"
              >
                <div className="space-y-2">
                  {logs.map(log => (
                    <div key={log.id} className="flex gap-4 group">
                      <span className="text-neutral-700 shrink-0">
                        [{log.timestamp.toLocaleTimeString([], { hour12: false })}]
                      </span>
                      <span className={`font-bold shrink-0 w-32 ${
                        log.agent === 'Project Manager' ? 'text-blue-400' :
                        log.agent === 'Story Writer' ? 'text-purple-400' :
                        log.agent === 'Graphic Designer' ? 'text-pink-400' :
                        log.agent === 'Game Developer' ? 'text-emerald-400' :
                        log.agent === 'Sound Designer' ? 'text-yellow-400' :
                        log.agent === 'Balancing Expert' ? 'text-orange-400' :
                        log.agent === 'Documentation Agent' ? 'text-cyan-400' :
                        log.agent === 'Test Agent' ? 'text-red-400' :
                        'text-neutral-500'
                      }`}>
                        {log.agent}
                      </span>
                      <span className={`
                        ${log.type === 'error' ? 'text-red-400' : 
                          log.type === 'success' ? 'text-emerald-400' : 
                          'text-neutral-300'}
                      `}>
                        {log.message}
                      </span>
                    </div>
                  ))}
                  {isGenerating && (
                    <div className="flex gap-4 animate-pulse">
                      <span className="text-neutral-700">[...]</span>
                      <span className="text-neutral-500">System</span>
                      <span className="text-neutral-500 italic">Processing next step...</span>
                    </div>
                  )}
                  <div ref={logEndRef} />
                </div>
              </motion.div>
            )}

            {activeTab === 'docs' && (
              <motion.div 
                key="docs"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col bg-neutral-900 p-8 overflow-y-auto"
              >
                {project ? (
                  <div className="max-w-4xl mx-auto space-y-12 pb-20">
                    <section className="space-y-4">
                      <h3 className="text-xl font-bold flex items-center gap-2 text-purple-400">
                        <BookOpen size={20} /> Game Lore & Concept
                      </h3>
                      <div className="p-6 bg-neutral-950 rounded-xl border border-neutral-800 prose prose-invert max-w-none">
                        <pre className="whitespace-pre-wrap font-sans text-neutral-300">{project.story}</pre>
                      </div>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-xl font-bold flex items-center gap-2 text-yellow-400">
                        <Volume2 size={20} /> Sound Design
                      </h3>
                      <div className="p-6 bg-neutral-950 rounded-xl border border-neutral-800 prose prose-invert max-w-none">
                        <pre className="whitespace-pre-wrap font-sans text-neutral-300">{project.soundDesign}</pre>
                      </div>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-xl font-bold flex items-center gap-2 text-orange-400">
                        <Scale size={20} /> Balancing Report
                      </h3>
                      <div className="p-6 bg-neutral-950 rounded-xl border border-neutral-800 prose prose-invert max-w-none">
                        <pre className="whitespace-pre-wrap font-sans text-neutral-300">{project.balancingReport}</pre>
                      </div>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-xl font-bold flex items-center gap-2 text-cyan-400">
                        <FileText size={20} /> Documentation
                      </h3>
                      <div className="p-6 bg-neutral-950 rounded-xl border border-neutral-800 prose prose-invert max-w-none">
                        <pre className="whitespace-pre-wrap font-sans text-neutral-300">{project.documentation}</pre>
                      </div>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-xl font-bold flex items-center gap-2 text-red-400">
                        <Bug size={20} /> QA & Test Report
                      </h3>
                      <div className="p-6 bg-neutral-950 rounded-xl border border-neutral-800 prose prose-invert max-w-none">
                        <pre className="whitespace-pre-wrap font-sans text-neutral-300">{project.testReport}</pre>
                      </div>
                    </section>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-neutral-600 space-y-4">
                    <FileText size={48} strokeWidth={1} />
                    <p>No reports available yet. Generate a game first.</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-4xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-neutral-800 rounded-lg">
                    <Settings className="text-emerald-500" size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Configuration</h2>
                    <p className="text-xs text-neutral-500">Manage agents and backend settings.</p>
                  </div>
                </div>
                <div className="flex gap-2 mr-8">
                  <button 
                    onClick={() => setSettingsTab('agents')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${settingsTab === 'agents' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-neutral-300'}`}
                  >
                    Agents
                  </button>
                  <button 
                    onClick={() => setSettingsTab('ollama')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${settingsTab === 'ollama' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-neutral-300'}`}
                  >
                    Ollama
                  </button>
                </div>
                <button 
                  onClick={() => setShowSettings(false)}
                  className="p-2 hover:bg-neutral-800 rounded-full text-neutral-400 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {settingsTab === 'agents' ? (
                  <div className="grid grid-cols-2 gap-6">
                    {[
                      { id: 'storyWriter', label: 'Story Writer', icon: BookOpen, color: 'text-purple-400' },
                      { id: 'gameDeveloper', label: 'Game Developer', icon: Code2, color: 'text-emerald-400' },
                      { id: 'soundDesigner', label: 'Sound Designer', icon: Volume2, color: 'text-yellow-400' },
                      { id: 'balancingExpert', label: 'Balancing Expert', icon: Scale, color: 'text-orange-400' },
                      { id: 'documentationAgent', label: 'Documentation Agent', icon: FileText, color: 'text-cyan-400' },
                      { id: 'testAgent', label: 'Test Agent', icon: Bug, color: 'text-red-400' },
                    ].map(agent => (
                      <div key={agent.id} className="space-y-3">
                        <div className="flex items-center gap-2">
                          <agent.icon className={agent.color} size={16} />
                          <label className="font-bold text-neutral-300">{agent.label}</label>
                        </div>
                        <textarea
                          value={instructions[agent.id as keyof AgentInstructions]}
                          onChange={(e) => updateInstruction(agent.id as keyof AgentInstructions, e.target.value)}
                          placeholder={AGENT_EXAMPLES[agent.id]}
                          className="w-full h-32 bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all resize-none"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="max-w-md mx-auto space-y-8 py-4">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-emerald-500">
                        <RefreshCw size={20} />
                        <h3 className="font-bold text-lg">Ollama Connection</h3>
                      </div>
                      <p className="text-xs text-neutral-500">
                        Configure your local Ollama instance. Ensure you have enabled CORS by setting 
                        <code className="bg-neutral-950 px-1 rounded mx-1 text-emerald-400">OLLAMA_ORIGINS="*"</code> 
                        in your environment.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold">Server URL</label>
                        <input 
                          type="text"
                          value={ollamaConfig.url}
                          onChange={(e) => setOllamaConfig(prev => ({ ...prev, url: e.target.value }))}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold">Model Name</label>
                        <select 
                          value={ollamaConfig.model}
                          onChange={(e) => setOllamaConfig(prev => ({ ...prev, model: e.target.value }))}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                        >
                          <option value="qwen2.5-coder">qwen2.5-coder</option>
                          <option value="llama3">llama3</option>
                          <option value="mistral">mistral</option>
                          <option value="codellama">codellama</option>
                        </select>
                      </div>

                      <div className="pt-4 flex items-center gap-4">
                        <button 
                          onClick={checkOllamaConnection}
                          className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-white font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <Zap size={16} />
                          Check Connection
                        </button>
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${
                            ollamaConfig.status === 'connected' ? 'bg-emerald-500' :
                            ollamaConfig.status === 'error' ? 'bg-red-500' :
                            'bg-neutral-700'
                          }`} />
                          <span className="text-xs text-neutral-400 capitalize">{ollamaConfig.status}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-emerald-500">
                        <Info size={14} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Pro Tip</span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-relaxed">
                        Local models are great for privacy and cost. For best results with GameForge, we recommend 
                        <span className="text-emerald-500 font-bold mx-1">qwen2.5-coder</span> 
                        as it excels at both creative writing and complex JavaScript logic.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-neutral-800 bg-neutral-900/50 flex justify-end">
                <button 
                  onClick={() => setShowSettings(false)}
                  className="px-6 py-2 bg-emerald-500 text-black font-bold rounded-lg hover:bg-emerald-400 transition-colors"
                >
                  Save Configuration
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
