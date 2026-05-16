import React, { useEffect, useRef, memo } from 'react';

interface TradingViewChartProps {
  symbol: string;
  theme?: 'light' | 'dark';
  autosize?: boolean;
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({ 
  symbol, 
  theme = 'light',
  autosize = true 
}) => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    
    // Clean symbol for TradingView (e.g., BTCUSDT -> BINANCE:BTCUSDT)
    let tvSymbol = symbol;
    if (symbol.includes('USDT') || symbol.includes('BTC') || symbol.includes('ETH')) {
      tvSymbol = `BINANCE:${symbol}`;
    } else if (symbol.length === 6 && !symbol.includes('/')) {
      // Forex pairs usually like EURUSD
      tvSymbol = `FX_IDC:${symbol}`;
    } else if (symbol.length <= 5) {
      // Stocks
      tvSymbol = `NASDAQ:${symbol}`;
    }

    script.innerHTML = JSON.stringify({
      "autosize": autosize,
      "symbol": tvSymbol,
      "interval": "15",
      "timezone": "Etc/UTC",
      "theme": theme,
      "style": "1",
      "locale": "en",
      "enable_publishing": false,
      "allow_symbol_change": true,
      "calendar": false,
      "support_host": "https://www.tradingview.com",
      "hide_side_toolbar": false,
      "details": true,
      "hotlist": true,
      "studies": [
        "RSI@tv-basicstudies",
        "MACD@tv-basicstudies",
        "StochasticRSI@tv-basicstudies"
      ]
    });

    if (container.current) {
      container.current.innerHTML = "";
      container.current.appendChild(script);
    }

    return () => {
      if (container.current) {
        container.current.innerHTML = "";
      }
    };
  }, [symbol, theme, autosize]);

  return (
    <div className="tradingview-widget-container" ref={container} style={{ height: "100%", width: "100%" }}>
      <div className="tradingview-widget-container__widget" style={{ height: "calc(100% - 32px)", width: "100%" }}></div>
    </div>
  );
};

export default memo(TradingViewChart);
