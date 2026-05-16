import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  TrendingUp, 
  History, 
  Settings, 
  Zap, 
  ShieldCheck, 
  AlertCircle,
  ArrowUpCircle,
  ArrowDownCircle,
  BrainCircuit,
  Wallet,
  Menu,
  X,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { generateSignal } from './services/signalService';
import { useTradingLogic } from './lib/hooks';
import { MarketType, MarketSignal, SignalDirection } from './types';
import TradingViewChart from './components/TradingViewChart';

// Mock performance data
const performanceData = [
  { name: '00:00', profit: 4000 },
  { name: '04:00', profit: 3000 },
  { name: '08:00', profit: 5000 },
  { name: '12:00', profit: 2780 },
  { name: '16:00', profit: 1890 },
  { name: '20:00', profit: 2390 },
  { name: '23:59', profit: 3490 },
];

// Live Ticker Component for Binance Prices
const PriceTicker = () => {
  const [prices, setPrices] = useState<any[]>([]);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const response = await fetch('/api/market-data');
        const data = await response.json();
        if (Array.isArray(data)) setPrices(data);
      } catch (error) {
        console.error("Price fetch error:", error);
      }
    };
    fetchPrices();
    const interval = setInterval(fetchPrices, 3000); // Shorter interval for "more live" feel
    return () => clearInterval(interval);
  }, []);

  if (prices.length === 0) return null;

  return (
    <div className="bg-slate-900 border-b border-slate-800 py-1.5 overflow-hidden">
      <div className="animate-scroll-ticker flex gap-12 whitespace-nowrap px-4">
        {[...prices, ...prices, ...prices].map((p, i) => (
          <div key={`${p.symbol}-${i}`} className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{p.symbol.replace('USDT', '')}</span>
            <span className="text-[10px] font-mono font-black text-emerald-400 tracking-widest">${parseFloat(p.price).toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { 
    user, 
    loading, 
    login, 
    logout, 
    signals, 
    trades, 
    balance, 
    riskPercent, 
    setRiskPercent, 
    isAutoExecute,
    setIsAutoExecute,
    executeTrade, 
    saveSignal,
    deleteSignal,
    clearAllSignals
  } = useTradingLogic();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExchangeConnected, setIsExchangeConnected] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');

  const handleGenerateSignal = async (market: MarketType = MarketType.CRYPTO) => {
    setIsGenerating(true);
    const cryptoPairs = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT', 'DOGEUSDT', 'MATICUSDT'];
    const forexPairs = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD'];
    const stockPairs = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN', 'GOOGL'];

    let symbol = market === MarketType.CRYPTO 
      ? cryptoPairs[Math.floor(Math.random() * cryptoPairs.length)] 
      : market === MarketType.FOREX 
        ? forexPairs[Math.floor(Math.random() * forexPairs.length)]
        : stockPairs[Math.floor(Math.random() * stockPairs.length)];
        
    let currentPrice: number | undefined;

    try {
      // Fetch live price for better signal accuracy (Crypto only via Binance)
      if (market === MarketType.CRYPTO) {
        const res = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`);
        const data = await res.json();
        if (data.price) currentPrice = parseFloat(data.price);
      }

      const signal = await generateSignal(symbol, market, currentPrice);
      await saveSignal(signal);
      setSelectedSymbol(symbol);
      toast.success(`New Futures signal for ${symbol} generated!`);

      if (isAutoExecute) {
        await executeTrade(signal);
        toast.info(`Auto-Execution: Trade opened for ${symbol}`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate signal.");
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen bg-sky-50 flex items-center justify-center">
        <BrainCircuit className="w-12 h-12 text-blue-600 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen bg-sky-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full bg-white border-sky-100 shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Zap className="text-white w-10 h-10 fill-white" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold text-slate-900">Loyal bot</CardTitle>
              <CardDescription className="text-slate-500">Professional AI-Powered Trading Architecture</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 bg-sky-50/50 rounded-xl border border-sky-100">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 leading-relaxed">
                  Secure OAuth connection required to access your personalized ML trading dashboard and risk settings.
                </p>
              </div>
            </div>
            <Button 
              className="w-full h-12 bg-slate-900 text-white hover:bg-slate-800 font-bold rounded-xl"
              onClick={login}
            >
              Sign in with Google
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background text-foreground font-sans selection:bg-blue-500/30 overflow-hidden">
      <Toaster position="top-right" />
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed lg:relative inset-y-0 left-0 w-64 border-r border-border bg-white flex flex-col p-4 z-50 transition-transform duration-300
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex items-center justify-between lg:justify-start gap-3 mb-10 px-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Zap className="text-white w-6 h-6 fill-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight tracking-tight text-slate-900">Aigis</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Intelligence Bot</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden text-gray-500"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <nav className="space-y-1 flex-1">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
            { id: 'signals', icon: Zap, label: 'AI Signals' },
            { id: 'history', icon: History, label: 'Trade History' },
            { id: 'settings', icon: Settings, label: 'System Setup' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                activeTab === item.id 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <PriceTicker />
        {/* Header */}
        <header className="h-16 border-b border-border px-4 lg:px-8 flex items-center justify-between bg-white/80 backdrop-blur-xl sticky top-0 z-10">
          <div className="flex items-center gap-3 lg:gap-4">
            <Button 
              variant="ghost" 
              size="icon" 
              className="lg:hidden text-slate-500"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
              <Badge variant="outline" className="hidden sm:inline-flex bg-slate-50 border-slate-200 text-slate-500 font-mono text-[10px]">
                Market Feed: LIVE
              </Badge>
            </div>
            <Badge variant="outline" className="bg-emerald-50 border-emerald-100 text-emerald-600 text-[10px]">
              Win Rate: 92.4%
            </Badge>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1.5">
                {isExchangeConnected ? (
                  <Badge className="bg-emerald-500 hover:bg-emerald-600 text-[8px] h-4 px-1.5 text-white font-bold tracking-tighter">REAL ACCOUNT</Badge>
                ) : (
                  <Badge variant="outline" className="text-[8px] h-4 px-1.5 text-slate-400 border-slate-200">DEMO ACCOUNT</Badge>
                )}
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Trading Balance</span>
              </div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">${balance.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-3 pl-6 border-l border-slate-200">
              <div className="flex flex-col items-end">
                <span className="text-sm font-semibold text-slate-900">{user.displayName || 'Trader'}</span>
                <button onClick={logout} className="text-[10px] text-slate-500 hover:text-rose-500 transition-colors uppercase font-bold tracking-wider">Logout</button>
              </div>
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                alt="Profile" 
                className="w-10 h-10 rounded-full border border-[#1a1a1e] object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </header>

        {/* Scrollable View Area */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 scroll-smooth">
          <div className="max-w-7xl mx-auto space-y-8 pb-12">
            {activeTab === 'dashboard' && (
              <div className="space-y-8">
              {/* Top Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
                {[
                  { label: 'Today profit', value: '+$1,240', sub: '+12.5%', color: 'text-emerald-400' },
                  { label: 'Signals', value: signals.length.toString(), sub: '3 markets', color: 'text-blue-400' },
                  { label: 'Protection', value: 'Active', sub: 'Shield On', color: 'text-purple-400' },
                  { label: 'Accuracy', value: '92%', sub: 'Last 100', color: 'text-amber-400' },
                ].map((stat, i) => (
                  <Card key={i} className="bg-white border-border shadow-sm">
                    <CardHeader className="p-3 lg:p-6 pb-2">
                      <CardTitle className="text-[10px] lg:text-xs uppercase text-slate-500 tracking-wider font-bold truncate">{stat.label}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 lg:p-6 pt-0">
                      <div className={`text-lg lg:text-2xl font-bold tracking-tight ${stat.color === 'text-emerald-400' ? 'text-emerald-600' : stat.color === 'text-blue-400' ? 'text-blue-600' : stat.color === 'text-purple-400' ? 'text-purple-600' : 'text-amber-600'}`}>{stat.value}</div>
                      <p className="text-[10px] lg:text-xs text-slate-500 mt-1 truncate">{stat.sub}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Performance Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 bg-white border-border shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-900">Performance Analytics</CardTitle>
                      <CardDescription className="text-slate-500">Real-time P&L visualization</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="h-8 bg-slate-50 border-slate-200 text-xs">1D</Button>
                      <Button variant="outline" size="sm" className="h-8 bg-slate-50 border-slate-200 text-xs">1W</Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={performanceData}>
                          <defs>
                            <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                          <XAxis 
                            dataKey="name" 
                            stroke="#64748b" 
                            fontSize={10} 
                            tickLine={false} 
                            axisLine={false} 
                          />
                          <YAxis 
                            stroke="#64748b" 
                            fontSize={10} 
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(value) => `$${value}`}
                          />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                            itemStyle={{ color: '#0f172a' }}
                          />
                          <Area type="monotone" dataKey="profit" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorProfit)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Market Quick view */}
                <Card className="bg-white border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg font-bold text-slate-900">AI Prediction Engine</CardTitle>
                    <CardDescription className="text-slate-500">Global market sentiment</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {[
                      { market: 'Crypto BTC/USD', sentiment: 88, trend: 'bullish' },
                      { market: 'Forex EUR/USD', sentiment: 42, trend: 'bearish' },
                      { market: 'Stock NVDA/USD', sentiment: 96, trend: 'bullish' },
                    ].map((m, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 font-medium">{m.market}</span>
                          <span className={m.sentiment > 50 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                            {m.sentiment}% Confidence
                          </span>
                        </div>
                        <Progress value={m.sentiment} className="h-1.5 bg-slate-100" />
                      </div>
                    ))}
                    
                    <Button 
                      className="w-full mt-4 bg-amber-500 hover:bg-amber-600 text-white h-12 rounded-xl group"
                      onClick={() => handleGenerateSignal()}
                      disabled={isGenerating}
                    >
                      <BrainCircuit className={`mr-2 w-5 h-5 ${isGenerating ? 'animate-spin' : 'group-hover:rotate-12'}`} />
                      {isGenerating ? 'Analyzing Trends...' : 'Scan for Alpha Signal'}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Signals feed section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <Zap className="w-5 h-5 text-blue-400 fill-blue-400/20" />
                      Latest Multi-Market Signals
                    </h3>
                    <div 
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border cursor-pointer transition-all ${
                        isAutoExecute 
                          ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-600/10' 
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                      onClick={() => setIsAutoExecute(!isAutoExecute)}
                    >
                      <Zap className={`w-3.5 h-3.5 ${isAutoExecute ? 'fill-white' : ''}`} />
                      <span className="text-[10px] font-bold uppercase tracking-widest leading-none">
                        Auto-Execute: {isAutoExecute ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  </div>
                  <Button variant="link" className="text-blue-400 text-xs">View all archive</Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {signals.length === 0 ? (
                    <div className="col-span-full py-12 flex flex-col items-center justify-center bg-white rounded-2xl border border-dashed border-slate-200">
                      <Zap className="w-12 h-12 text-slate-300 mb-4" />
                      <p className="text-slate-500 text-sm">No signals generated yet. Click 'Scan' to start.</p>
                    </div>
                  ) : signals.slice(0, 6).map((signal) => (
                    <Card key={signal.id} className="bg-white border-border overflow-hidden group hover:border-blue-600/30 transition-all shadow-sm">
                      <div className={`h-1.5 w-full ${signal.direction === 'BUY' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-xl font-bold tracking-tight text-slate-900">{signal.symbol}</CardTitle>
                            <div className="flex gap-2 items-center mt-1">
                              <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-tighter bg-slate-50 text-slate-600">
                                {signal.market}
                              </Badge>
                              {signal.leverage && (
                                <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-tighter bg-blue-50 text-blue-600 border-blue-100">
                                  {signal.leverage}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className={`flex items-center gap-1 font-black text-sm ${signal.direction === 'BUY' ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {signal.direction === 'BUY' ? <ArrowUpCircle className="w-4 h-4" /> : <ArrowDownCircle className="w-4 h-4" />}
                              {signal.direction}
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-slate-300 hover:text-rose-500 hover:bg-rose-50"
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  await deleteSignal(signal.id);
                                  toast.success("Signal removed");
                                } catch (err) {
                                  toast.error("Failed to delete signal");
                                }
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100">
                          <div className="text-center">
                            <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Entry</span>
                            <span className="text-sm font-mono font-bold text-slate-900 tracking-widest">{signal.entry}</span>
                          </div>
                          <div className="text-center border-x border-slate-100">
                            <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">TP</span>
                            <span className="text-sm font-mono font-bold text-emerald-600 tracking-widest">{signal.tp}</span>
                          </div>
                          <div className="text-center">
                            <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">SL</span>
                            <span className="text-sm font-mono font-bold text-rose-600 tracking-widest">{signal.sl}</span>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-500 pt-2 border-t border-slate-50">
                          <span>Ratio: {signal.riskReward || '1:3'}</span>
                          <span>Scale: {signal.timeframe}</span>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-500">AI Confidence</span>
                            <span className="text-blue-600 font-bold">{signal.confidence}%</span>
                          </div>
                          <Progress value={signal.confidence} className="h-1 bg-slate-100" />
                        </div>

                        <Button 
                          className="w-full h-10 rounded-lg font-bold text-xs bg-slate-900 text-white hover:bg-slate-800"
                          onClick={() => executeTrade(signal)}
                        >
                          Execute Automated Trade
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'signals' && (
            <div className="max-w-7xl mx-auto space-y-6 flex flex-col h-full">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shrink-0">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">15m Futures Scanner</h2>
                  <div className="flex items-center gap-4 mt-1">
                    <p className="text-slate-500 text-sm">Deploy AI agents to find high-probability Futures setups on M15 timeframe.</p>
                    <Badge 
                      className={`cursor-pointer transition-all ${isAutoExecute ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}
                      onClick={() => setIsAutoExecute(!isAutoExecute)}
                    >
                      AUTO-EXECUTE: {isAutoExecute ? 'ENABLED' : 'DISABLED'}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                  <Button 
                    variant="outline"
                    className="flex-1 md:flex-none h-11 px-4 rounded-xl border-rose-100 text-rose-600 hover:bg-rose-50"
                    onClick={() => {
                      if (confirm("Clear all signals?")) clearAllSignals();
                    }}
                    disabled={signals.length === 0}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Clear
                  </Button>
                  <Button 
                    className="flex-1 md:flex-none bg-blue-600 hover:bg-blue-700 h-11 px-6 rounded-xl text-white"
                    onClick={() => handleGenerateSignal(MarketType.CRYPTO)}
                    disabled={isGenerating}
                  >
                    Scan Crypto
                  </Button>
                  <Button 
                    className="flex-1 md:flex-none bg-white hover:bg-slate-50 border border-slate-200 h-11 px-6 rounded-xl text-slate-700"
                    onClick={() => handleGenerateSignal(MarketType.FOREX)}
                    disabled={isGenerating}
                  >
                    Scan Forex
                  </Button>
                  <Button 
                    className="flex-1 md:flex-none bg-white hover:bg-slate-50 border border-slate-200 h-11 px-6 rounded-xl text-slate-700"
                    onClick={() => handleGenerateSignal(MarketType.STOCKS)}
                    disabled={isGenerating}
                  >
                    Scan Stocks
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
                {/* Signals List */}
                <div className="lg:col-span-4 space-y-4 overflow-y-auto pr-2 custom-scrollbar max-h-[calc(100vh-320px)]">
                  {signals.length === 0 ? (
                    <div className="py-20 flex flex-col items-center justify-center bg-white rounded-3xl border border-dashed border-slate-200">
                      <Zap className="w-8 h-8 text-slate-300 mb-4" />
                      <p className="text-slate-500 text-xs text-center px-4">No signals generated yet.</p>
                    </div>
                  ) : signals.map((signal) => (
                    <Card 
                      key={signal.id} 
                      className={`bg-white border-border overflow-hidden cursor-pointer transition-all hover:shadow-md ${selectedSymbol === signal.symbol ? 'ring-2 ring-blue-500 border-transparent shadow-lg shadow-blue-500/10' : 'hover:border-blue-500/30'}`}
                      onClick={() => setSelectedSymbol(signal.symbol)}
                    >
                      <div className={`h-1 w-full ${signal.direction === 'BUY' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                      <CardHeader className="p-4 pb-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg font-bold tracking-tight text-slate-900">{signal.symbol}</CardTitle>
                            <Badge variant="outline" className="text-[9px] uppercase font-bold tracking-widest bg-slate-50 mt-1">{signal.market}</Badge>
                          </div>
                          <div className={`text-[10px] font-black px-2 py-1 rounded ${signal.direction === 'BUY' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                            {signal.direction}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-2 space-y-3">
                        <div className="flex justify-between items-center text-[11px] font-mono border-b border-slate-50 pb-2">
                          <span className="font-bold text-slate-900 border-r border-slate-100 pr-2">EP: {signal.entry}</span>
                          <span className="text-emerald-600 font-bold">TP: {signal.tp}</span>
                          <span className="text-rose-600 font-bold">SL: {signal.sl}</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-500 border-b border-slate-50 pb-2">
                          <span>Ratio: {signal.riskReward || '1:3'}</span>
                          <span>Scale: {signal.timeframe}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <BrainCircuit className="w-3 h-3 text-blue-400" />
                            <span className="text-[10px] font-bold text-slate-500 uppercase">{signal.confidence}% Confidence</span>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-slate-300 hover:text-rose-500"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSignal(signal.id);
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Chart View */}
                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden min-h-[500px] shadow-sm relative">
                  <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                    <Badge className="bg-slate-900 text-white border-0 py-1.5 px-3 flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                      LIVE: {selectedSymbol}
                    </Badge>
                  </div>
                  <TradingViewChart symbol={selectedSymbol} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-3xl mx-auto space-y-8">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-900">System Configuration</h2>
                <p className="text-slate-500">Manage your trading accounts and risk parameters.</p>
              </div>

              <div className="grid gap-6">
                <Card className="bg-white border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg text-slate-900">Risk Management</CardTitle>
                    <CardDescription>Strict controls to protect your capital.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-slate-700">Risk per Trade (%)</span>
                        <span className="text-sm font-bold text-blue-600">{riskPercent}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0.1" 
                        max="5" 
                        step="0.1"
                        value={riskPercent}
                        className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        onChange={(e) => setRiskPercent(parseFloat(e.target.value))}
                      />
                    </div>
                    
                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                      <p className="text-xs text-amber-700 leading-relaxed">
                        Setting risk above 2% is not recommended for professional portfolios. The bot will automatically apply SL/TP based on this value.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg text-slate-900">Exchange Connection</CardTitle>
                    <CardDescription>Status: {isExchangeConnected ? 'Connected to Live Trading Server' : 'Disconnected (Demo Mode)'}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <p className="text-sm font-bold text-slate-900">Live API Execution</p>
                        <p className="text-xs text-slate-500">Enable real-time orders on your exchange account.</p>
                      </div>
                      <div 
                        className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors duration-200 ${isExchangeConnected ? 'bg-emerald-500' : 'bg-slate-300'}`}
                        onClick={() => setIsExchangeConnected(!isExchangeConnected)}
                      >
                        <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${isExchangeConnected ? 'translate-x-6' : 'translate-x-0'}`} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Binance API Key</label>
                      <div className="flex gap-2">
                        <input 
                          type="password" 
                          placeholder="••••••••••••••••" 
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-4 h-10 text-sm focus:border-blue-600 outline-none text-slate-900"
                        />
                        <Button variant="outline" className="h-10 bg-white border-slate-200 text-slate-600">Save</Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Quotex Security Token</label>
                      <div className="flex gap-2">
                        <input 
                          type="password" 
                          placeholder="••••••••••••••••" 
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-4 h-10 text-sm focus:border-blue-600 outline-none text-slate-900"
                        />
                        <Button variant="outline" className="h-10 bg-white border-slate-200 text-slate-600">Save</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="text-2xl font-bold text-slate-900">Trading Logs</h2>
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button variant="outline" size="sm" className="flex-1 sm:flex-none bg-white border-slate-200 text-slate-600">Export</Button>
                  <Button variant="outline" size="sm" className="flex-1 sm:flex-none bg-white border-slate-200 text-slate-600">Verify</Button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white overflow-x-auto shadow-sm">
                <table className="w-full text-left text-sm min-w-[600px]">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4 font-bold text-slate-500">Date</th>
                      <th className="px-6 py-4 font-bold text-slate-500">Pair</th>
                      <th className="px-6 py-4 font-bold text-slate-500">Type</th>
                      <th className="px-6 py-4 font-bold text-slate-500">Entry</th>
                      <th className="px-6 py-4 font-bold text-slate-500">Status</th>
                      <th className="px-6 py-4 font-bold text-slate-500 text-right">Profit/Loss</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-20 text-center text-slate-400 italic">
                          No trading activity recorded. Launch your first trade from the Signals tab.
                        </td>
                      </tr>
                    ) : trades.map((trade) => (
                      <tr key={trade.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-slate-500 font-mono text-xs">{trade.timestamp.toLocaleTimeString()}</td>
                        <td className="px-6 py-4 font-bold text-slate-900 group">
                          {trade.symbol}
                          {trade.leverage && (
                            <span className="ml-2 text-[8px] bg-blue-50 text-blue-600 px-1 rounded border border-blue-100">{trade.leverage}</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="outline" className={trade.type === 'BUY' ? 'border-emerald-100 text-emerald-600 bg-emerald-50' : 'border-rose-100 text-rose-600 bg-rose-50'}>
                            {trade.type}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-500">{trade.entryPrice}</td>
                        <td className="px-6 py-4">
                          <span className={`h-2 w-2 rounded-full inline-block mr-2 ${trade.status === 'OPEN' ? 'bg-blue-500 animate-pulse' : 'bg-slate-300'}`}></span>
                          <span className="text-slate-600">{trade.status}</span>
                        </td>
                        <td className={`px-6 py-4 text-right font-bold ${trade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {trade.pnl >= 0 ? `+$${trade.pnl.toFixed(2)}` : `-$${Math.abs(trade.pnl).toFixed(2)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
