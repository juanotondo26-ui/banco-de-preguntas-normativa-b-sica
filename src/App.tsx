import { useState, useEffect, useRef } from "react";
import { modulesData } from "./modulesData";
import { Flashcard, ProgressState } from "./types";
import { 
  BookOpen, 
  HelpCircle, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2, 
  CheckCircle, 
  ArrowLeft, 
  ArrowRight, 
  RotateCw, 
  ListRestart, 
  ExternalLink,
  Search,
  Eye,
  Settings,
  X,
  Sparkles,
  Bookmark,
  BookmarkCheck,
  TrendingUp,
  Sliders,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Navigation & UI States
  const [activeTab, setActiveTab] = useState<number>(1); // Active module ID (1 to 6)
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterType, setFilterType] = useState<"all" | "learned" | "unlearned">("all");
  
  // Audio & speech synthesis states
  const [speechEnabled, setSpeechEnabled] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Load progress state from local storage
  const [progress, setProgress] = useState<ProgressState>(() => {
    const saved = localStorage.getItem("guiadocente_progress_v1");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error parsing progress:", e);
      }
    }
    return {
      learned: {},
      currentCardIndex: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
      viewed: {}
    };
  });

  // Save progress changes to local storage
  useEffect(() => {
    localStorage.setItem("guiadocente_progress_v1", JSON.stringify(progress));
  }, [progress]);

  // Speech synthesis setup
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      stopSpeaking();
    };
  }, []);

  // Stop speaking when moving between tabs or cards
  const stopSpeaking = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  };

  // Speaks the current card text (Question or Answer)
  const speakText = (text: string) => {
    if (!synthRef.current || !speechEnabled) return;
    
    stopSpeaking();

    // Clean up text of markdown markers or quotes
    const cleanedText = text
      .replace(/["'“”]/g, "")
      .replace(/\$N^{\\circ}\$/g, "Número");

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.lang = "es-ES";
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setIsSpeaking(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    utteranceRef.current = utterance;
    setIsSpeaking(true);
    synthRef.current.speak(utterance);
  };

  // Get active module
  const currentModule = modulesData.find((m) => m.id === activeTab) || modulesData[0];
  const allCardsInModule = currentModule.questions;

  // Apply filters and searches to find the subset of cards
  const filteredCards = allCardsInModule.filter((card) => {
    const matchesSearch = 
      card.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
      card.answer.toLowerCase().includes(searchQuery.toLowerCase());
    
    const isLearned = progress.learned[card.id] || false;
    
    if (filterType === "learned") {
      return matchesSearch && isLearned;
    }
    if (filterType === "unlearned") {
      return matchesSearch && !isLearned;
    }
    return matchesSearch;
  });

  // Get active card index in filtered list or fallback
  const savedIndexForModule = progress.currentCardIndex[activeTab] || 0;
  // Ensure the index fits within the current filtered range
  const activeCardIndex = filteredCards.length > 0 
    ? Math.min(savedIndexForModule, filteredCards.length - 1)
    : 0;

  // Active Flashcard item
  const currentCard: Flashcard | undefined = filteredCards[activeCardIndex];

  // Flip state for the 3D card
  const [isFlipped, setIsFlipped] = useState<boolean>(false);

  // Set card viewed whenever card changes
  useEffect(() => {
    if (currentCard) {
      setIsFlipped(false);
      stopSpeaking();
      
      if (!progress.viewed[currentCard.id]) {
        setProgress(prev => ({
          ...prev,
          viewed: { ...prev.viewed, [currentCard.id]: true }
        }));
      }
    }
  }, [activeCardIndex, activeTab, currentCard?.id]);

  // Handle navigation
  const nextCard = () => {
    if (filteredCards.length <= 1) return;
    const nextIdx = (activeCardIndex + 1) % filteredCards.length;
    setProgress(prev => ({
      ...prev,
      currentCardIndex: { ...prev.currentCardIndex, [activeTab]: nextIdx }
    }));
  };

  const prevCard = () => {
    if (filteredCards.length <= 1) return;
    const prevIdx = (activeCardIndex - 1 + filteredCards.length) % filteredCards.length;
    setProgress(prev => ({
      ...prev,
      currentCardIndex: { ...prev.currentCardIndex, [activeTab]: prevIdx }
    }));
  };

  // Toggle card learned state
  const toggleLearned = (cardId: string) => {
    setProgress(prev => ({
      ...prev,
      learned: { ...prev.learned, [cardId]: !prev.learned[cardId] }
    }));
  };

  // Reset entire progress for current module
  const resetModuleProgress = () => {
    if (window.confirm(`¿Estás seguro de que deseas reiniciar tu progreso en el módulo "${currentModule.title}"?`)) {
      const updatedLearned = { ...progress.learned };
      const updatedViewed = { ...progress.viewed };
      
      allCardsInModule.forEach((card) => {
        delete updatedLearned[card.id];
        delete updatedViewed[card.id];
      });

      setProgress(prev => ({
        ...prev,
        learned: updatedLearned,
        viewed: updatedViewed,
        currentCardIndex: { ...prev.currentCardIndex, [activeTab]: 0 }
      }));
      setIsFlipped(false);
    }
  };

  // Global metrics
  const totalCardsAll = modulesData.reduce((acc, m) => acc + m.questions.length, 0);
  const totalLearnedAll = Object.keys(progress.learned).filter(id => progress.learned[id]).length;
  const totalViewedAll = Object.keys(progress.viewed).filter(id => progress.viewed[id]).length;
  const globalProgressPercent = totalCardsAll > 0 ? Math.round((totalLearnedAll / totalCardsAll) * 100) : 0;

  // Module specific metrics
  const totalCardsModule = allCardsInModule.length;
  const learnedInModule = allCardsInModule.filter(c => progress.learned[c.id]).length;
  const viewedInModule = allCardsInModule.filter(c => progress.viewed[c.id]).length;
  const moduleProgressPercent = totalCardsModule > 0 ? Math.round((learnedInModule / totalCardsModule) * 100) : 0;

  // Fallback logo paths and state to load LOGO 1.png from various potential paths
  const logoPaths = [
    "/logotipo/LOGO 1.png",
    "/LOGO 1.png",
    "/assets/LOGO 1.png",
    "LOGO 1.png",
    "/LOGO_1.png",
    "LOGO_1.png"
  ];
  const [logoPathIndex, setLogoPathIndex] = useState<number>(0);
  const [logoError, setLogoError] = useState<boolean>(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col transition-all duration-300">
      
      {/* INSTITUTIONAL HEADER */}
      <header className="bg-gradient-to-r from-[#0a2540] to-[#1976d2] text-white py-4 px-4 sm:px-8 shadow-md border-b border-blue-900 relative overflow-hidden">
        {/* Subtle background abstract shapes */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 opacity-10 rounded-full filter blur-xl transform translate-x-20 -translate-y-10"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-amber-500 opacity-5 rounded-full filter blur-lg transform -translate-x-10 translate-y-10"></div>
        
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 relative z-10">
          
          {/* Logo & Title branding */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 shadow-inner overflow-hidden">
              {!logoError ? (
                <img 
                  src={logoPaths[logoPathIndex]} 
                  alt="GUIA DOCENTE LOGO" 
                  className="w-full h-full object-contain p-1"
                  onError={() => {
                    if (logoPathIndex < logoPaths.length - 1) {
                      setLogoPathIndex(prev => prev + 1);
                    } else {
                      setLogoError(true);
                    }
                  }}
                />
              ) : (
                // Perfect high-fidelity vectorized SVG of the original logo (Circle, Open Book, Arrow Up)
                <svg viewBox="0 0 100 100" className="w-11 h-11 text-white fill-none" xmlns="http://www.w3.org/2000/svg">
                  {/* Outer circle matching the logo's thick circular border */}
                  <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="7.5" fill="none" />
                  
                  {/* Open Book - Left Page Outline */}
                  <path 
                    d="M 50 48 C 41 48 30 41 21 31 L 21 65 C 30 75 41 79 50 83" 
                    stroke="currentColor" 
                    strokeWidth="7.5" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                  />
                  {/* Open Book - Right Page Outline */}
                  <path 
                    d="M 50 48 C 59 48 70 41 79 31 L 79 65 C 70 75 59 79 50 83" 
                    stroke="currentColor" 
                    strokeWidth="7.5" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                  />
                  
                  {/* Arrow Shaft (Spine of the Book) */}
                  <line 
                    x1="50" 
                    y1="83" 
                    x2="50" 
                    y2="29" 
                    stroke="currentColor" 
                    strokeWidth="7.5" 
                    strokeLinecap="round" 
                  />
                  
                  {/* Arrow Head (pointing straight up) */}
                  <polygon 
                    points="50,10 35,29 65,29" 
                    fill="currentColor" 
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-amber-500 text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded tracking-widest uppercase">Oficial 2026</span>
                <span className="text-xs text-blue-200">Bolivia</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2 drop-shadow-sm">
                GUIA DOCENTE
              </h1>
              <p className="text-xs sm:text-sm font-medium text-blue-100/90 tracking-wide">
                Banco de preguntas • Normativa básica 2026
              </p>
            </div>
          </div>

          {/* Global Study Progress Dashboard */}
          <div className="bg-slate-900/40 backdrop-blur-md rounded-xl p-3.5 border border-white/10 w-full md:w-auto min-w-[280px]">
            <div className="flex justify-between items-center text-xs text-blue-200 mb-1.5 font-medium">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                Avance General de Estudio
              </span>
              <span className="font-bold text-amber-400 text-sm">{globalProgressPercent}%</span>
            </div>
            
            {/* Elegant Glow progress bar */}
            <div className="w-full bg-slate-900/60 rounded-full h-2.5 overflow-hidden border border-white/5 relative">
              <div 
                className="bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 h-full rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(245,158,11,0.5)]"
                style={{ width: `${globalProgressPercent}%` }}
              ></div>
            </div>

            <div className="flex justify-between text-[11px] text-slate-300 mt-2 font-mono">
              <span>Aprendidas: <strong className="text-white">{totalLearnedAll}</strong>/{totalCardsAll}</span>
              <span>Revisadas: <strong className="text-white">{totalViewedAll}</strong>/{totalCardsAll}</span>
            </div>
          </div>

        </div>
      </header>

      {/* DRIVER LINK ACCESS info line */}
      <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs sm:text-sm font-medium">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <span className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
            Fuentes oficiales contrastadas directamente de los archivos de la carpeta ministerial.
          </span>
          <a 
            href="https://drive.google.com/drive/folders/153ZRRtJsywZ5YtHq6tH_AxTqYLpW1Wdh?usp=drive_link" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[#1976d2] hover:text-blue-800 font-semibold flex items-center gap-1 group transition-colors"
          >
            Acceder al Drive de Fuentes Normativas
            <ExternalLink className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </a>
        </div>
      </div>

      {/* MODULE TAB NAVIGATION */}
      <nav className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 overflow-x-auto scrollbar-none">
          <div className="flex space-x-1.5 py-3 min-w-max">
            {modulesData.map((mod) => {
              const isActive = activeTab === mod.id;
              const completedInMod = mod.questions.filter(c => progress.learned[c.id]).length;
              const totalInMod = mod.questions.length;
              const pct = totalInMod > 0 ? Math.round((completedInMod / totalInMod) * 100) : 0;

              return (
                <button
                  key={mod.id}
                  onClick={() => {
                    setActiveTab(mod.id);
                    setSearchQuery("");
                    setFilterType("all");
                    setIsFlipped(false);
                  }}
                  className={`flex flex-col items-start p-3 rounded-lg text-left transition-all duration-200 border cursor-pointer w-48 sm:w-56 ${
                    isActive
                      ? "bg-[#1976d2] text-white border-blue-600 shadow-md shadow-blue-200 scale-[1.02]"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex justify-between items-center w-full mb-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wide ${
                      isActive ? "bg-blue-800 text-blue-100" : "bg-slate-200 text-slate-700"
                    }`}>
                      MÓDULO {mod.id}
                    </span>
                    <span className={`text-[10px] font-mono font-semibold ${
                      isActive ? "text-amber-300" : "text-slate-500"
                    }`}>
                      {pct}%
                    </span>
                  </div>
                  
                  <span className="font-bold text-xs sm:text-sm line-clamp-1 leading-tight mb-1">
                    {mod.title}
                  </span>

                  {/* Tiny inline progress indicators */}
                  <div className="w-full bg-slate-200/50 rounded-full h-1 mt-auto overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        isActive ? "bg-amber-400" : "bg-blue-600"
                      }`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ACTIVE WORKSPACE AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: ACTIVE WORKSPACE HEADER & FLASHCARD INTERACTION */}
        <section className="lg:col-span-8 flex flex-col gap-6 w-full">
          
          {/* Workspace Title & Info Card */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-lg border border-slate-800 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#1976d2] opacity-20 rounded-full filter blur-2xl"></div>
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
              <div>
                <span className="text-amber-400 font-bold text-xs uppercase tracking-wider block mb-1">
                  Módulo de Aprendizaje Activo {currentModule.id}
                </span>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-1.5">
                  {currentModule.title}
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
                  {currentModule.description}
                </p>
              </div>

              {/* Module Progress Circle or simple metric */}
              <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3 shrink-0">
                <div className="text-right">
                  <div className="text-xs text-slate-400 font-medium">Progreso Módulo</div>
                  <div className="text-lg font-bold text-amber-400 font-mono">
                    {learnedInModule} <span className="text-xs text-slate-300">/ {totalCardsModule}</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full border-4 border-slate-700 flex items-center justify-center relative overflow-hidden">
                  <div 
                    className="absolute bottom-0 left-0 right-0 bg-amber-400 transition-all duration-500" 
                    style={{ height: `${moduleProgressPercent}%`, opacity: 0.8 }}
                  ></div>
                  <span className="text-[10px] font-bold text-white relative z-10">{moduleProgressPercent}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* INTERACTIVE FLASHCARD CONTROLLER CONTAINER */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200">
            
            {/* Controls panel: Search, filters and preferences */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between mb-6 pb-5 border-b border-slate-100">
              
              {/* Filter Tabs */}
              <div className="flex bg-slate-100 p-1 rounded-lg w-full sm:w-auto">
                <button
                  onClick={() => { setFilterType("all"); setIsFlipped(false); }}
                  className={`flex-1 sm:flex-none text-xs font-semibold px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                    filterType === "all" ? "bg-white text-[#1976d2] shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Todas ({allCardsInModule.length})
                </button>
                <button
                  onClick={() => { setFilterType("learned"); setIsFlipped(false); }}
                  className={`flex-1 sm:flex-none text-xs font-semibold px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                    filterType === "learned" ? "bg-[#1976d2] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Aprendidas ({learnedInModule})
                </button>
                <button
                  onClick={() => { setFilterType("unlearned"); setIsFlipped(false); }}
                  className={`flex-1 sm:flex-none text-xs font-semibold px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                    filterType === "unlearned" ? "bg-[#1976d2] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Por Estudiar ({totalCardsModule - learnedInModule})
                </button>
              </div>

              {/* Text Search */}
              <div className="relative w-full sm:w-64">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Buscar en preguntas..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsFlipped(false);
                  }}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
                {searchQuery && (
                  <button 
                    onClick={() => { setSearchQuery(""); setIsFlipped(false); }}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

            </div>

            {/* PREFERENCES PANEL (TTS) ON DEEP DARK BACKGROUND WITH GLOW EFFECT */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-[#0a2540] to-slate-950 p-4 rounded-xl mb-6 border border-blue-500/30 text-xs shadow-[0_4px_20px_rgba(10,37,64,0.15)] relative overflow-hidden">
              {/* Highlight background elements */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full filter blur-xl"></div>
              <div className="absolute -left-10 -bottom-10 w-24 h-24 bg-amber-500/5 rounded-full filter blur-lg"></div>

              <div className="flex items-center gap-3 relative z-10">
                <button
                  onClick={() => {
                    setSpeechEnabled(!speechEnabled);
                    if (speechEnabled) stopSpeaking();
                  }}
                  className={`p-2.5 rounded-lg border transition-all cursor-pointer shadow-md ${
                    speechEnabled 
                      ? "bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400 font-bold shadow-[0_0_10px_rgba(245,158,11,0.3)]" 
                      : "bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-750"
                  }`}
                  title={speechEnabled ? "Desactivar Lector de voz" : "Activar Lector de voz"}
                >
                  {speechEnabled ? <Volume2 className="w-4 h-4 animate-pulse" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-white tracking-wider">LECTURA POR VOZ (SINTETIZADOR DE VOZ)</span>
                    <span className={`h-2 w-2 rounded-full ${speechEnabled ? "bg-emerald-400 animate-ping" : "bg-red-400"}`}></span>
                  </div>
                  <span className="text-[11px] text-slate-300 block">
                    {speechEnabled ? "Activo • Haz clic en el ícono de megáfono 🔊 para escuchar cada tarjeta." : "Desactivado • Haz clic para activar."}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 relative z-10">
                {/* Full screen indicator button on dark background */}
                <button
                  onClick={() => setIsFullScreen(!isFullScreen)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-all shadow-md ${
                    isFullScreen
                      ? "bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.3)]"
                      : "bg-slate-800 text-slate-100 hover:bg-slate-700 border-slate-700 hover:border-slate-600"
                  }`}
                >
                  {isFullScreen ? (
                    <>
                      <Minimize2 className="w-4 h-4" />
                      VISTA NORMAL
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4 text-amber-400" />
                      PANTALLA COMPLETA
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ERROR OR NO RESULTS SCREEN */}
            {filteredCards.length === 0 ? (
              <div className="text-center py-16 px-4 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-bold text-slate-700 mb-1">No se encontraron tarjetas</h3>
                <p className="text-slate-500 text-xs max-w-sm mx-auto leading-relaxed">
                  No hay preguntas en este módulo que coincidan con la búsqueda o el filtro seleccionado. Prueba otra combinación.
                </p>
                <button
                  onClick={() => { setSearchQuery(""); setFilterType("all"); }}
                  className="mt-4 px-4 py-2 bg-[#1976d2] hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors shadow-sm"
                >
                  Restablecer filtros
                </button>
              </div>
            ) : (
              
              /* CARD CONTAINER WITH FULLSCREEN OPTION */
              <div className={`relative flex flex-col gap-6 ${
                isFullScreen 
                  ? "fixed inset-0 z-50 bg-slate-900 p-6 flex flex-col justify-center items-center text-white transition-all overflow-y-auto" 
                  : ""
              }`}>
                
                {/* Close fullscreen button */}
                {isFullScreen && (
                  <button
                    onClick={() => { setIsFullScreen(false); setIsFlipped(false); }}
                    className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full border border-white/20 text-white transition-all cursor-pointer z-50"
                  >
                    <X className="w-6 h-6" />
                  </button>
                )}

                {/* Sub-header inside Fullscreen Mode */}
                {isFullScreen && (
                  <div className="text-center max-w-xl mx-auto mb-4 relative z-10">
                    <span className="text-amber-400 font-bold text-xs uppercase tracking-widest block mb-1">
                      MÓDULO {currentModule.id} • Tarjeta {activeCardIndex + 1} de {filteredCards.length}
                    </span>
                    <h3 className="text-lg font-bold line-clamp-1">{currentModule.title}</h3>
                  </div>
                )}

                {/* FLASH CARD ACTIVE COMPONENT WITH 3D ROTATION */}
                <div className="w-full flex justify-center py-2 relative z-10">
                  <div 
                    className="w-full max-w-2xl aspect-[16/10] min-h-[300px] cursor-pointer group"
                    onClick={() => {
                      setIsFlipped(!isFlipped);
                      stopSpeaking();
                    }}
                    style={{ perspective: "1500px" }}
                  >
                    {/* Inner wrapper with transformation logic */}
                    <div 
                      className="w-full h-full relative transition-transform duration-500 ease-out"
                      style={{ 
                        transformStyle: "preserve-3d",
                        transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)"
                      }}
                    >
                      
                      {/* FRONT CARD (QUESTION) */}
                      <div 
                        className={`absolute inset-0 w-full h-full rounded-2xl p-6 sm:p-8 flex flex-col justify-between border-2 shadow-lg transition-all ${
                          isFullScreen
                            ? "bg-[#0a2540] text-white border-blue-500/40"
                            : "bg-gradient-to-br from-[#0a2540] to-slate-900 text-white border-slate-800"
                        }`}
                        style={{ backfaceVisibility: "hidden" }}
                      >
                        {/* Top banner */}
                        <div className="flex justify-between items-center text-[10px] text-blue-300 font-bold uppercase tracking-widest border-b border-blue-800/40 pb-3">
                          <span className="flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            PREGUNTA {activeCardIndex + 1} DE {filteredCards.length}
                          </span>
                          
                          {/* Indicator label */}
                          {progress.learned[currentCard!.id] && (
                            <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" /> Aprendida
                            </span>
                          )}
                        </div>

                        {/* Mid Question Text */}
                        <div className="my-auto py-4 text-center">
                          <blockquote className="text-lg sm:text-xl md:text-2xl font-bold leading-normal tracking-tight text-white/95">
                            "{currentCard?.question}"
                          </blockquote>
                        </div>

                        {/* Bottom interactions */}
                        <div className="flex justify-between items-center border-t border-blue-800/40 pt-4 text-xs text-blue-300 font-medium">
                          {/* Audio TTS triggers */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation(); // Avoid card flipping
                              speakText(currentCard?.question || "");
                            }}
                            className="bg-blue-900/60 hover:bg-blue-800 border border-blue-800/80 text-blue-100 rounded-lg p-2.5 flex items-center gap-1.5 transition-colors cursor-pointer z-20"
                            title="Escuchar Pregunta"
                          >
                            <Volume2 className="w-4 h-4" />
                            <span className="hidden sm:inline">Escuchar Pregunta</span>
                          </button>

                          <span className="text-amber-400 text-[10px] font-bold tracking-widest uppercase animate-pulse">
                            Haz clic para Revelar Respuesta
                          </span>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLearned(currentCard!.id);
                            }}
                            className={`p-2 rounded-lg border transition-all cursor-pointer ${
                              progress.learned[currentCard!.id]
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                            }`}
                            title="Marcar como aprendida"
                          >
                            {progress.learned[currentCard!.id] ? <BookmarkCheck className="w-5 h-5 text-emerald-400" /> : <Bookmark className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>

                      {/* BACK CARD (ANSWER) */}
                      <div 
                        className={`absolute inset-0 w-full h-full rounded-2xl p-6 sm:p-8 flex flex-col justify-between border-2 shadow-lg transition-all ${
                          isFullScreen
                            ? "bg-[#1976d2] text-white border-blue-400/50"
                            : "bg-gradient-to-br from-[#1976d2] to-blue-900 text-white border-blue-700"
                        }`}
                        style={{ 
                          backfaceVisibility: "hidden",
                          transform: "rotateY(180deg)"
                        }}
                      >
                        {/* Top banner */}
                        <div className="flex justify-between items-center text-[10px] text-blue-200 font-bold uppercase tracking-widest border-b border-white/10 pb-3">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle className="w-3.5 h-3.5 text-amber-300" />
                            RESPUESTA OFICIAL
                          </span>
                          
                          <span className="bg-white/15 px-2 py-0.5 rounded text-[10px] text-white">
                            Transcribida literalmente
                          </span>
                        </div>

                        {/* Mid Answer Text */}
                        <div className="my-auto py-4 text-center overflow-y-auto max-h-40 scrollbar-none">
                          <p className="text-base sm:text-lg md:text-xl font-bold leading-relaxed text-white">
                            {currentCard?.answer}
                          </p>
                        </div>

                        {/* Bottom interactions */}
                        <div className="flex justify-between items-center border-t border-white/10 pt-4 text-xs text-blue-100 font-medium">
                          {/* Audio TTS triggers */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation(); // Avoid card flipping
                              speakText(currentCard?.answer || "");
                            }}
                            className="bg-blue-850 hover:bg-blue-800 border border-blue-700/80 text-blue-100 rounded-lg p-2.5 flex items-center gap-1.5 transition-colors cursor-pointer z-20"
                            title="Escuchar Respuesta"
                          >
                            <Volume2 className="w-4 h-4 text-amber-300" />
                            <span className="hidden sm:inline">Escuchar Respuesta</span>
                          </button>

                          <span className="text-amber-300 text-[10px] font-bold tracking-widest uppercase">
                            Haz clic para volver a la pregunta
                          </span>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLearned(currentCard!.id);
                            }}
                            className={`p-2 rounded-lg border transition-all cursor-pointer ${
                              progress.learned[currentCard!.id]
                                ? "bg-emerald-500/30 text-emerald-200 border-emerald-400/50"
                                : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                            }`}
                            title="Marcar como aprendida"
                          >
                            {progress.learned[currentCard!.id] ? <BookmarkCheck className="w-5 h-5 text-amber-300" /> : <Bookmark className="w-5 h-5" />}
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>

                {/* BOTTOM TOOL ACTIONS: PREV/NEXT NAVIGATION AND STATUS ACTIONS */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 w-full max-w-2xl mx-auto relative z-10">
                  
                  {/* Left / Right Card Navigation Buttons */}
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-center">
                    <button
                      onClick={prevCard}
                      className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border font-bold text-sm transition-all cursor-pointer ${
                        isFullScreen
                          ? "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-750"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Anterior
                    </button>
                    
                    <span className={`text-xs font-mono font-bold px-3 py-1.5 rounded-lg ${
                      isFullScreen ? "bg-slate-800 text-amber-400" : "bg-slate-100 text-slate-600"
                    }`}>
                      {activeCardIndex + 1} / {filteredCards.length}
                    </span>

                    <button
                      onClick={nextCard}
                      className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border font-bold text-sm transition-all cursor-pointer ${
                        isFullScreen
                          ? "bg-amber-400 text-slate-900 border-amber-300 hover:bg-amber-300"
                          : "bg-[#1976d2] text-white border-blue-600 hover:bg-blue-700 shadow-md shadow-blue-200"
                      }`}
                    >
                      Siguiente
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Actions: Mark as Learned or Flip manually */}
                  <div className="flex items-center gap-3 w-full sm:w-auto justify-center">
                    <button
                      onClick={() => setIsFlipped(!isFlipped)}
                      className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                        isFullScreen
                          ? "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"
                          : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      <RotateCw className="w-4 h-4 text-blue-500" />
                      Voltear Tarjeta
                    </button>

                    <button
                      onClick={() => toggleLearned(currentCard!.id)}
                      className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg border text-xs font-bold transition-all cursor-pointer shadow-sm ${
                        progress.learned[currentCard!.id]
                          ? "bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600"
                          : isFullScreen
                            ? "bg-slate-800 text-emerald-400 border-emerald-500/20 hover:bg-emerald-950/20"
                            : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      <CheckCircle className="w-4 h-4" />
                      {progress.learned[currentCard!.id] ? "¡Aprendida!" : "¿La sabes? Marcar"}
                    </button>
                  </div>

                </div>

              </div>
            )}

          </div>

          {/* QUICK HELP / EDUCATIONAL DOCENT TIPS ON DEEP DARK BACKGROUND */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 shadow-lg relative overflow-hidden">
            {/* Accent gold top border */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600"></div>
            {/* Glowing circle in background */}
            <div className="absolute -right-16 -bottom-16 w-32 h-32 bg-amber-500/5 rounded-full filter blur-xl"></div>

            <h4 className="font-extrabold text-amber-400 text-sm mb-3.5 flex items-center gap-2 relative z-10 tracking-wide">
              <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
              CONSEJOS DEL EXPERTO DE CAPACITACIÓN DOCENTE
            </h4>
            
            <ul className="text-xs text-slate-300 space-y-3 relative z-10 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="text-amber-400 font-bold text-base mt-[-2px]">•</span>
                <span>
                  <strong className="text-white font-semibold">Recuperación Activa (Active Recall):</strong> Intenta formular la respuesta en tu mente o en voz alta antes de voltear la tarjeta. Este esfuerzo cognitivo multiplica por tres la retención a largo plazo.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-amber-400 font-bold text-base mt-[-2px]">•</span>
                <span>
                  <strong className="text-white font-semibold">Repetición Espaciada:</strong> Prioriza y repasa las tarjetas marcadas en rojo como "Por Estudiar" al inicio de cada jornada. La constancia diaria fija la normativa de manera permanente.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-amber-400 font-bold text-base mt-[-2px]">•</span>
                <span>
                  <strong className="text-white font-semibold">Optimización en Celulares:</strong> Activa el modo de <span className="text-amber-400 font-semibold underline decoration-amber-400/30">Pantalla Completa</span> y coloca el dispositivo en posición horizontal para facilitar la lectura fluida de artículos normativos extensos.
                </span>
              </li>
            </ul>
          </div>

        </section>

        {/* RIGHT COLUMN: MODULE METRICS, RESET BUTTONS & INDEX SEARCH BAR */}
        <section className="lg:col-span-4 flex flex-col gap-6 w-full">
          
          {/* STUDY STATS CARD ON PREMIUM DARK-NAVY THEME */}
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl p-5 shadow-lg border border-slate-800 text-slate-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#1976d2]/10 rounded-full filter blur-xl"></div>
            
            <h3 className="font-bold text-white text-sm mb-4 flex items-center gap-1.5 border-b border-slate-800 pb-3 relative z-10 tracking-wide uppercase">
              <TrendingUp className="w-4 h-4 text-amber-400" />
              Resumen de Avance por Módulo
            </h3>

            <div className="space-y-4 relative z-10">
              {modulesData.map((mod) => {
                const total = mod.questions.length;
                const learned = mod.questions.filter(c => progress.learned[c.id]).length;
                const viewed = mod.questions.filter(c => progress.viewed[c.id]).length;
                const pct = total > 0 ? Math.round((learned / total) * 100) : 0;
                const isCurrent = activeTab === mod.id;

                return (
                  <div key={mod.id} className={`text-xs p-2 rounded-lg transition-colors ${isCurrent ? 'bg-blue-950/40 border border-blue-500/20' : 'hover:bg-slate-850/50'}`}>
                    <div className="flex justify-between items-center mb-1">
                      <span className={`font-bold text-[11px] truncate max-w-[200px] ${isCurrent ? 'text-amber-400' : 'text-slate-200'}`}>
                        {mod.id}. {mod.title}
                      </span>
                      <span className={`font-mono font-bold ${pct === 100 ? 'text-emerald-400' : isCurrent ? 'text-amber-400' : 'text-slate-300'}`}>{pct}%</span>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden mb-1.5 border border-slate-750">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct === 100 
                            ? "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.3)]" 
                            : isCurrent 
                              ? "bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_8px_rgba(245,158,11,0.3)]"
                              : "bg-gradient-to-r from-blue-600 to-indigo-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>

                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>{learned} de {total} aprendidas</span>
                      <span>{viewed} vistas</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total global scorecard block in dark theme */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 mt-5 flex justify-between items-center relative z-10 shadow-inner">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Estudiado</span>
                <span className="text-2xl font-black text-white font-mono">
                  {totalLearnedAll} <span className="text-xs text-slate-500 font-normal">/ {totalCardsAll}</span>
                </span>
              </div>
              <div className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1.5 rounded-lg text-xs font-extrabold font-mono text-center shadow-sm">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider">Faltan</div>
                <div className="text-sm font-black mt-0.5">{totalCardsAll - totalLearnedAll}</div>
              </div>
            </div>

          </div>

          {/* ADVANCED STUDY CONFIGURATIONS */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 text-sm mb-3.5 flex items-center gap-1.5 border-b border-slate-100 pb-3">
              <Sliders className="w-4 h-4 text-[#1976d2]" />
              Acciones de Control de Estudio
            </h3>

            <div className="flex flex-col gap-3.5">
              
              {/* Reset module triggers */}
              <div>
                <span className="text-[11px] text-slate-400 font-bold uppercase block mb-1">Reiniciar Progreso</span>
                <button
                  onClick={resetModuleProgress}
                  className="w-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 hover:border-red-300 rounded-xl py-2 px-3 text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                >
                  <ListRestart className="w-3.5 h-3.5" />
                  Reiniciar Módulo Activo
                </button>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                  Esto borrará el registro de tarjetas "Aprendidas" y "Revisadas" únicamente para el módulo seleccionado.
                </p>
              </div>

              {/* Reset ALL triggers */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  onClick={() => {
                    if (window.confirm("¿Estás completamente seguro de reiniciar TODO el progreso general y de estudio en el Banco de Preguntas? Esta acción no se puede deshacer.")) {
                      setProgress({
                        learned: {},
                        currentCardIndex: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
                        viewed: {}
                      });
                      setIsFlipped(false);
                    }
                  }}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 hover:border-slate-300 rounded-xl py-2 px-3 text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                >
                  <ListRestart className="w-3.5 h-3.5" />
                  Reiniciar Todo el Progreso
                </button>
              </div>

            </div>
          </div>

          {/* QUICK DIRECT INDEX OF QUESTIONS */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 max-h-[380px] flex flex-col">
            <h3 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-1.5 border-b border-slate-100 pb-2.5 shrink-0">
              <Eye className="w-4 h-4 text-[#1976d2]" />
              Lista de Preguntas en Módulo
            </h3>
            
            <p className="text-[10px] text-slate-400 mb-2.5 shrink-0 leading-normal">
              Haz clic directamente en cualquier pregunta para abrirla en el visualizador.
            </p>

            <div className="overflow-y-auto flex-1 pr-1 space-y-1.5 scrollbar-thin">
              {filteredCards.map((card, idx) => {
                const isCurrent = activeCardIndex === idx;
                const isLearned = progress.learned[card.id];

                return (
                  <button
                    key={card.id}
                    onClick={() => {
                      setProgress(prev => ({
                        ...prev,
                        currentCardIndex: { ...prev.currentCardIndex, [activeTab]: idx }
                      }));
                      setIsFlipped(false);
                    }}
                    className={`w-full text-left p-2 rounded-lg text-xs transition-all border cursor-pointer flex items-start gap-2 ${
                      isCurrent 
                        ? "bg-blue-50 text-blue-900 border-blue-200 font-bold" 
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-150 hover:border-slate-250"
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-md flex items-center justify-center font-mono font-bold text-[10px] shrink-0 ${
                      isCurrent 
                        ? "bg-blue-600 text-white" 
                        : isLearned 
                          ? "bg-emerald-100 text-emerald-800" 
                          : "bg-slate-200 text-slate-600"
                    }`}>
                      {idx + 1}
                    </span>
                    <span className="line-clamp-2 leading-tight">
                      {card.question}
                    </span>
                    {isLearned && (
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 ml-auto self-center" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

        </section>

      </main>

      {/* FOOTER SYSTEM CREDITS */}
      <footer className="bg-slate-900 text-slate-400 text-center py-6 border-t border-slate-800 text-xs mt-12 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <p className="font-bold text-slate-300">GUIA DOCENTE — Banco de Preguntas, Normativa Básica 2026</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Desarrollado de conformidad con los lineamientos del Subsistema de Educación Regular de Bolivia.
            </p>
          </div>
          <p className="text-[11px] text-slate-500 font-mono">
            Versión 1.2.0 • 2026
          </p>
        </div>
      </footer>

    </div>
  );
}
