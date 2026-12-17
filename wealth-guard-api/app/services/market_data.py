"""Market data service for fetching real-time prices and analysis."""

import asyncio
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional, Dict, Any, List
import yfinance as yf
import aiohttp

from app.core.config import settings


class MarketDataService:
    """Service for fetching market data and analysis."""

    def __init__(self):
        self.session: Optional[aiohttp.ClientSession] = None

    async def get_session(self) -> aiohttp.ClientSession:
        if self.session is None or self.session.closed:
            self.session = aiohttp.ClientSession()
        return self.session

    async def close(self):
        if self.session and not self.session.closed:
            await self.session.close()

    async def get_stock_quote(self, symbol: str) -> Optional[Dict[str, Any]]:
        """Get real-time stock quote from Yahoo Finance."""
        try:
            # Try Yahoo Finance first
            ticker = yf.Ticker(symbol)
            info = ticker.info

            if not info or info.get('symbol') != symbol:
                return None

            return {
                'symbol': symbol,
                'name': info.get('longName', symbol),
                'current_price': Decimal(str(info.get('currentPrice', 0))),
                'change': Decimal(str(info.get('change', 0))),
                'change_pct': Decimal(str(info.get('percentChange', 0))),
                'day_range': (
                    Decimal(str(info.get('dayLow', 0))),
                    Decimal(str(info.get('dayHigh', 0)))
                ),
                '52_week_range': (
                    Decimal(str(info.get('fiftyTwoWeekLow', 0))),
                    Decimal(str(info.get('fiftyTwoWeekHigh', 0)))
                ),
                'volume': Decimal(str(info.get('volume', 0))),
                'avg_volume': Decimal(str(info.get('averageVolume', 0))),
                'market_cap': Decimal(str(info.get('marketCap', 0))) if info.get('marketCap') else None,
                'pe_ratio': Decimal(str(info.get('trailingPE', 0))) if info.get('trailingPE') else None,
                'pb_ratio': Decimal(str(info.get('priceToBook', 0))) if info.get('priceToBook') else None,
                'dividend_yield': Decimal(str(info.get('dividendYield', 0))) * 100 if info.get('dividendYield') else None,
                'beta': Decimal(str(info.get('beta', 0))) if info.get('beta') else None,
                'last_updated': datetime.now(timezone.utc).isoformat(),
                'source': 'yahoo_finance'
            }
        except Exception as e:
            # Fallback to mock data or return None
            print(f"Error fetching quote for {symbol}: {e}")
            return None

    async def get_market_overview(self) -> Optional[Dict[str, Any]]:
        """Get overall market overview."""
        try:
            # Fetch key indices
            indices = {
                'NIFTY50': '^NSEI',
                'BANK_NIFTY': '^NSEBANK',
                'SENSEX': '^BSESN',
            }

            results = {}
            session = await self.get_session()

            async def fetch_index(symbol: str, name: str) -> Optional[Dict]:
                ticker = yf.Ticker(symbol)
                info = ticker.info
                if not info or not info.get('regularMarketPrice'):
                    return None
                return {
                    'name': name,
                    'price': Decimal(str(info.get('regularMarketPrice', 0))),
                    'change': Decimal(str(info.get('regularMarketChange', 0))),
                    'change_pct': Decimal(str(info.get('regularMarketChangePercent', 0))),
                    'volume': Decimal(str(info.get('volume', 0))),
                }

            tasks = [fetch_index(sym, name) for sym, name in indices.items()]
            results_list = await asyncio.gather(*tasks)

            for result in results_list:
                if result:
                    results[result['name']] = result

            if not results:
                return None

            # Calculate overall sentiment
            avg_change_pct = sum(
                r['change_pct'] for r in results.values()
            ) / len(results) if results else 0

            return {
                'regime': 'bull' if avg_change_pct > 1 else 'bear' if avg_change_pct < -1 else 'sideways',
                'indices': results,
                'avg_change_pct': avg_change_pct,
                'vix': Decimal('18.5'),  # Would fetch from API
                'fii_flow': Decimal('0'),  # Would fetch from API
                'dii_flow': Decimal('0'),  # Would fetch from API
                'last_updated': datetime.now(timezone.utc).isoformat(),
            }
        except Exception as e:
            print(f"Error fetching market overview: {e}")
            return None

    async def get_sector_performance(self) -> Optional[Dict[str, Any]]:
        """Get sector performance data."""
        try:
            # Major sectors in Indian market
            sectors = {
                'Financial': 'FINNIFTY',
                'IT': 'NiftyIT',
                'Energy': 'NiftyEnergy',
                'FMCG': 'NiftyFMCG',
                'Auto': 'NiftyAuto',
                'Pharma': 'NiftyPharma',
            }

            results = {}
            session = await self.get_session()

            async def fetch_sector(symbol: str, name: str) -> Optional[Dict]:
                ticker = yf.Ticker(symbol)
                info = ticker.info
                if not info or not info.get('regularMarketPrice'):
                    return None
                return {
                    'name': name,
                    'price': Decimal(str(info.get('regularMarketPrice', 0))),
                    'change_pct': Decimal(str(info.get('regularMarketChangePercent', 0))),
                }

            tasks = [fetch_sector(sym, name) for sym, name in sectors.items()]
            results_list = await asyncio.gather(*tasks)

            for result in results_list:
                if result:
                    results[result['name']] = result

            if not results:
                return None

            # Sort by performance
            sorted_sectors = sorted(results.items(), key=lambda x: x[1]['change_pct'], reverse=True)

            return {
                'sectors': {name: data for name, data in sorted_sectors},
                'last_updated': datetime.now(timezone.utc).isoformat(),
            }
        except Exception as e:
            print(f"Error fetching sector performance: {e}")
            return None

    async def get_crypto_price(self, symbol: str) -> Optional[Dict[str, Any]]:
        """Get cryptocurrency price."""
        try:
            # CoinGecko integration would go here
            # For now, use yfinance crypto tickers
            ticker = yf.Ticker(f"{symbol}-USD")
            info = ticker.info

            if not info:
                return None

            return {
                'symbol': symbol,
                'name': info.get('longName', symbol),
                'current_price': Decimal(str(info.get('currentPrice', 0))),
                'change': Decimal(str(info.get('change', 0))),
                'change_pct': Decimal(str(info.get('percentChange', 0))),
                'market_cap': Decimal(str(info.get('marketCap', 0))) if info.get('marketCap') else None,
                'volume': Decimal(str(info.get('volume', 0))) if info.get('volume') else None,
                'last_updated': datetime.now(timezone.utc).isoformat(),
                'source': 'yahoo_finance',
            }
        except Exception as e:
            print(f"Error fetching crypto price for {symbol}: {e}")
            return None

    async def get_fixed_deposit_rates(self) -> Optional[Dict[str, Any]]:
        """Get FD rates from various banks."""
        try:
            # In production, this would scrape or API-integrate with bank websites
            # For now, return structured mock data
            return {
                'banks': [
                    {
                        'name': 'HDFC Bank',
                        'tenures': [
                            {'tenure': '1 year', 'rate': 7.00},
                            {'tenure': '2 year', 'rate': 7.25},
                            {'tenure': '3 year', 'rate': 7.40},
                            {'tenure': '5 year', 'rate': 7.50},
                        ],
                        'senior_citizen_extra': 0.50,
                    },
                    {
                        'name': 'ICICI Bank',
                        'tenures': [
                            {'tenure': '1 year', 'rate': 6.75},
                            {'tenure': '2 year', 'rate': 7.00},
                            {'tenure': '3 year', 'rate': 7.15},
                            {'tenure': '5 year', 'rate': 7.25},
                        ],
                        'senior_citizen_extra': 0.40,
                    },
                    {
                        'name': 'State Bank of India',
                        'tenures': [
                            {'tenure': '1 year', 'rate': 6.50},
                            {'tenure': '2 year', 'rate': 6.75},
                            {'tenure': '3 year', 'rate': 6.90},
                            {'tenure': '5 year', 'rate': 7.00},
                        ],
                        'senior_citizen_extra': 0.30,
                    },
                    {
                        'name': 'Axis Bank',
                        'tenures': [
                            {'tenure': '1 year', 'rate': 6.80},
                            {'tenure': '2 year', 'rate': 7.05},
                            {'tenure': '3 year', 'rate': 7.20},
                            {'tenure': '5 year', 'rate': 7.35},
                        ],
                        'senior_citizen_extra': 0.45,
                    },
                ],
                'last_updated': datetime.now(timezone.utc).isoformat(),
                'source': 'bank_aggregator',
            }
        except Exception as e:
            print(f"Error fetching FD rates: {e}")
            return None


# Global instance
market_data_service = MarketDataService()


async def get_market_data_service() -> MarketDataService:
    """Get market data service instance."""
    return market_data_service