"""AI-powered investment advisor service."""

import json
import logging
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional, List, Dict, Any, Union

from app.core.config import settings
from app.services.market_data import get_market_data_service, MarketDataService

logger = logging.getLogger(__name__)


class InvestmentAdvisor:
    """AI-powered investment advisor providing FD, SIP, and stock recommendations."""

    def __init__(self):
        self.market_service: MarketDataService = get_market_data_service()

    async def get_fd_recommendations(
        self,
        invest_amount: Decimal,
        tenure_years: Optional[Decimal] = None,
        risk_profile: str = "moderate",
        tax_bracket: str = "30",
    ) -> List[Dict[str, Any]]:
        """Get FD recommendations based on amount, tenure, and risk profile."""
        try:
            fd_data = await self.market_service.get_fixed_deposit_rates()
            if not fd_data:
                return self._get_mock_fd_recommendations(invest_amount, tenure_years, risk_profile, tax_bracket)

            recommendations = []
            for bank in fd_data['banks']:
                for tenure in bank['tenures']:
                    rate = Decimal(str(tenure['rate']))
                    tenure_years_decimal = Decimal(str(tenure['tenure'].split()[0]))

                    # Calculate maturity amount
                    # Simple interest calculation for FD
                    principal = invest_amount
                    years = float(tenure_years_decimal)
                    maturity_amount = principal * (1 + (rate / 100) * years)

                    # Post-tax yield
                    tax_rate = Decimal(tax_bracket) / 100
                    post_tax_yield = maturity_amount * (1 - tax_rate)

                    # Effective annual yield
                    effective_annual_yield = ((maturity_amount / principal) ** (1 / years) - 1) * 100

                    recommendations.append({
                        'bank_name': bank['name'],
                        'tenure': tenure['tenure'],
                        'interest_rate': float(rate),
                        'effective_annual_yield': round(float(effective_annual_yield), 2),
                        'post_tax_yield_30': round(float(post_tax_yield), 2),
                        'pre_tax_yield': float(rate),
                        'senior_citizen_benefit': bank.get('senior_citizen_extra', 0),
                        'source': 'bank_aggregator',
                    })

            # Sort by effective annual yield (descending)
            recommendations.sort(key=lambda x: x['effective_annual_yield'], reverse=True)

            return recommendations[:10]  # Top 10

        except Exception as e:
            logger.error(f"Error getting FD recommendations: {e}")
            return self._get_mock_fd_recommendations(invest_amount, tenure_years, risk_profile, tax_bracket)

    async def get_sip_recommendations(
        self,
        invest_amount: Decimal,
        risk_profile: str = "moderate",
        goal_horizon: str = "5y",
    ) -> List[Dict[str, Any]]:
        """Get SIP recommendations based on amount and risk profile."""
        try:
            # In production, this would use AMFI data and historical performance
            # For now, return structured recommendations
            recommendations = []

            # Mock recommendations based on risk profile
            if risk_profile == "conservative":
                funds = [
                    {
                        'fund_name': 'HDFC Top 100 Fund',
                        'category': 'Large Cap',
                        'aum': 50000,
                        'return_1y': 12.5,
                        'return_3y': 14.2,
                        'return_5y': 15.8,
                        'expense_ratio': 0.25,
                        'ai_score': 85,
                        'risk_level': 'Low',
                    },
                    {
                        'fund_name': 'ICICI Prudential Bluechip Fund',
                        'category': 'Large Cap',
                        'aum': 45000,
                        'return_1y': 11.8,
                        'return_3y': 13.5,
                        'return_5y': 14.9,
                        'expense_ratio': 0.28,
                        'ai_score': 82,
                        'risk_level': 'Low',
                    },
                ]
            elif risk_profile == "aggressive":
                funds = [
                    {
                        'fund_name': 'SBI Small Cap Fund',
                        'category': 'Small Cap',
                        'aum': 15000,
                        'return_1y': 18.5,
                        'return_3y': 22.3,
                        'return_5y': 24.1,
                        'expense_ratio': 0.35,
                        'ai_score': 92,
                        'risk_level': 'High',
                    },
                    {
                        'fund_name': 'Nippon India Growth Fund',
                        'category': 'Mid Cap',
                        'aum': 25000,
                        'return_1y': 16.2,
                        'return_3y': 20.1,
                        'return_5y': 22.8,
                        'expense_ratio': 0.32,
                        'ai_score': 88,
                        'risk_level': 'Medium-High',
                    },
                ]
            else:  # moderate
                funds = [
                    {
                        'fund_name': 'ICICI Prudential Focused Fund',
                        'category': 'Large & Mid Cap',
                        'aum': 35000,
                        'return_1y': 14.2,
                        'return_3y': 16.8,
                        'return_5y': 18.5,
                        'expense_ratio': 0.27,
                        'ai_score': 87,
                        'risk_level': 'Medium',
                    },
                    {
                        'fund_name': 'HDFC Mid-Cap Opportunities Fund',
                        'category': 'Mid Cap',
                        'aum': 28000,
                        'return_1y': 17.5,
                        'return_3y': 21.3,
                        'return_5y': 23.7,
                        'expense_ratio': 0.30,
                        'ai_score': 90,
                        'risk_level': 'Medium-High',
                    },
                ]

            for fund in funds:
                # Calculate suggested SIP amount based on invest_amount and goal
                suggested_amount = min(invest_amount, 50000)  # Cap at 50k per month

                recommendations.append({
                    'fund_name': fund['fund_name'],
                    'fund_category': fund['category'],
                    'aum': fund['aum'],
                    'suggested_sip_amount': suggested_amount,
                    'expected_return_1y': fund['return_1y'],
                    'expected_return_3y': fund['return_3y'],
                    'expected_return_5y': fund['return_5y'],
                    'expense_ratio': fund['expense_ratio'],
                    'ai_score': fund['ai_score'],
                    'risk_level': fund['risk_level'],
                    'source': 'amfi_data',
                })

            # Sort by AI score (descending)
            recommendations.sort(key=lambda x: x['ai_score'], reverse=True)

            return recommendations

        except Exception as e:
            logger.error(f"Error getting SIP recommendations: {e}")
            return []

    async def get_stock_recommendations(
        self,
        risk_profile: str = "moderate",
        sector: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Get stock recommendations based on risk profile and sector."""
        try:
            # In production, this would use fundamental + technical analysis
            # For now, return structured recommendations
            recommendations = []

            # Mock stock recommendations
            stocks = [
                {
                    'symbol': 'RELIANCE',
                    'name': 'Reliance Industries Ltd',
                    'sector': 'Energy',
                    'current_price': 2550,
                    'target_price': 2850,
                    'upside_potential': 11.8,
                    'stop_loss': 2350,
                    'recommended_action': 'buy',
                    'pe_ratio': 24.5,
                    'pb_ratio': 3.2,
                    'roe': 18.5,
                    'roce': 21.2,
                    'debt_to_equity': 0.15,
                    'market_cap': 1800000,
                    'market_cap_category': 'Large',
                    'rsi': 58.5,
                    'macd_signal': 'bullish',
                    'ai_score': 85,
                    'ai_reasoning': 'Strong fundamentals, consistent dividend history, retail sector expansion',
                    'key_strengths': [' diversified business', 'strong balance sheet', 'consistent dividends'],
                    'key_risks': ['High valuation', 'Regulatory changes in telecom'],
                },
                {
                    'symbol': 'TCS',
                    'name': 'Tata Consultancy Services',
                    'sector': 'IT',
                    'current_price': 3850,
                    'target_price': 4200,
                    'upside_potential': 9.1,
                    'stop_loss': 3550,
                    'recommended_action': 'buy',
                    'pe_ratio': 28.5,
                    'pb_ratio': 14.2,
                    'roe': 42.1,
                    'roce': 45.8,
                    'debt_to_equity': 0.05,
                    'market_cap': 1450000,
                    'market_cap_category': 'Large',
                    'rsi': 62.3,
                    'macd_signal': 'bullish',
                    'ai_score': 82,
                    'ai_reasoning': 'Dominant market position, strong FCF, digital transformation benefits',
                    'key_strengths': ['Market leader', 'High margins', 'Consistent growth'],
                    'key_risks': ['High valuation', 'Currency headwinds'],
                },
                {
                    'symbol': 'HDFCBANK',
                    'name': 'HDFC Bank Ltd',
                    'sector': 'Financial',
                    'current_price': 1650,
                    'target_price': 1850,
                    'upside_potential': 12.1,
                    'stop_loss': 1520,
                    'recommended_action': 'buy',
                    'pe_ratio': 19.8,
                    'pb_ratio': 2.8,
                    'roe': 17.3,
                    'roce': 20.1,
                    'debt_to_equity': 0.08,
                    'market_cap': 920000,
                    'market_cap_category': 'Large',
                    'rsi': 55.2,
                    'macd_signal': 'bullish',
                    'ai_score': 80,
                    'ai_reasoning': 'Best-in-class asset quality, robust digital banking, retail credit growth',
                    'key_strengths': ['Asset quality', 'Digital leadership', 'Retail focus'],
                    'key_risks': ['Valuation concerns', 'Interest rate sensitivity'],
                },
            ]

            for stock in stocks:
                # Filter by sector if specified
                if sector and stock['sector'].lower() != sector.lower():
                    continue

                recommendations.append({
                    'symbol': stock['symbol'],
                    'name': stock['name'],
                    'sector': stock['sector'],
                    'current_price': stock['current_price'],
                    'target_price': stock['target_price'],
                    'upside_potential': stock['upside_potential'],
                    'stop_loss': stock['stop_loss'],
                    'recommended_action': stock['recommended_action'],
                    'pe_ratio': stock['pe_ratio'],
                    'pb_ratio': stock['pb_ratio'],
                    'roe': stock['roe'],
                    'rsi': stock['rsi'],
                    'macd_signal': stock['macd_signal'],
                    'ai_score': stock['ai_score'],
                    'ai_reasoning': stock['ai_reasoning'],
                    'key_strengths': stock['key_strengths'],
                    'key_risks': stock['key_risks'],
                    'market_cap': stock['market_cap'],
                    'market_cap_category': stock['market_cap_category'],
                    'source': 'fundamental_technical_analysis',
                })

            # Sort by AI score (descending)
            recommendations.sort(key=lambda x: x['ai_score'], reverse=True)

            return recommendations

        except Exception as e:
            logger.error(f"Error getting stock recommendations: {e}")
            return []

    async def analyze_market_conditions(self) -> Dict[str, Any]:
        """Analyze current market conditions."""
        try:
            market_data = await self.market_service.get_market_overview()
            sector_data = await self.market_service.get_sector_performance()

            analysis = {
                'regime': market_data['regime'] if market_data else 'sideways',
                'outlook': self._determine_outlook(market_data),
                'key_risks': self._identify_risks(market_data, sector_data),
                'opportunities': self._identify_opportunities(market_data, sector_data),
                'recommended_actions': self._get_recommended_actions(market_data, sector_data),
                'timestamp': datetime.now(timezone.utc).isoformat(),
            }

            return analysis

        except Exception as e:
            logger.error(f"Error analyzing market conditions: {e}")
            return self._get_mock_market_analysis()

    def _determine_outlook(self, market_data: Optional[Dict]) -> str:
        """Determine market outlook."""
        if not market_data:
            return 'neutral'

        avg_change = market_data.get('avg_change_pct', 0)
        if avg_change > 2:
            return 'positive'
        elif avg_change < -2:
            return 'negative'
        else:
            return 'neutral'

    def _identify_risks(
        self,
        market_data: Optional[Dict],
        sector_data: Optional[Dict],
    ) -> List[str]:
        """Identify key market risks."""
        risks = []

        if market_data:
            if market_data.get('avg_change_pct', 0) < -2:
                risks.append('Bearish momentum')
            if market_data.get('vix', 0) > 25:
                risks.append('High volatility')
            if market_data.get('fii_flow', 0) < 0:
                risks.append('FII outflow')

        if sector_data:
            worst_sectors = list(sector_data.get('sectors', {}).keys())[:3]
            risks.append(f'Sector rotation away from {", ".join(worst_sectors)}')

        return risks

    def _identify_opportunities(
        self,
        market_data: Optional[Dict],
        sector_data: Optional[Dict],
    ) -> List[str]:
        """Identify key market opportunities."""
        opportunities = []

        if market_data:
            if market_data.get('avg_change_pct', 0) > 2:
                opportunities.append('Bullish momentum')
            if market_data.get('dii_flow', 0) > 0:
                opportunities.append('DII inflow supporting markets')

        if sector_data:
            best_sectors = list(sector_data.get('sectors', {}).keys())[:3]
            opportunities.append(f'Focus on top performers: {", ".join(best_sectors)}')

        return opportunities

    def _get_recommended_actions(
        self,
        market_data: Optional[Dict],
        sector_data: Optional[Dict],
    ) -> List[str]:
        """Get recommended actions based on analysis."""
        actions = []

        if market_data:
            regime = market_data.get('regime', 'sideways')
            if regime == 'bull':
                actions.append('Increase equity exposure')
            elif regime == 'bear':
                actions.append('Shift to defensive assets')
            elif regime == 'sideways':
                actions.append('Focus on quality dividends')

        if sector_data:
            # Add opportunities based on best performers
            opportunities = self._identify_opportunities(market_data, sector_data)
            actions.extend(opportunities[:2])

        if not actions:
            actions.append('Maintain diversified portfolio')

        return actions

    def _get_mock_fd_recommendations(
        self,
        invest_amount: Decimal,
        tenure_years: Optional[Decimal],
        risk_profile: str,
        tax_bracket: str,
    ) -> List[Dict[str, Any]]:
        """Mock FD recommendations for fallback."""
        return [
            {
                'bank_name': 'HDFC Bank',
                'tenure': '5 year',
                'interest_rate': 7.50,
                'effective_annual_yield': 7.50,
                'post_tax_yield_30': 5.25,
                'pre_tax_yield': 7.50,
                'source': 'mock_data',
            },
            {
                'bank_name': 'ICICI Bank',
                'tenure': '5 year',
                'interest_rate': 7.25,
                'effective_annual_yield': 7.25,
                'post_tax_yield_30': 5.06,
                'pre_tax_yield': 7.25,
                'source': 'mock_data',
            },
            {
                'bank_name': 'State Bank of India',
                'tenure': '5 year',
                'interest_rate': 7.00,
                'effective_annual_yield': 7.00,
                'post_tax_yield_30': 4.90,
                'pre_tax_yield': 7.00,
                'source': 'mock_data',
            },
        ]

    def _get_mock_market_analysis(self) -> Dict[str, Any]:
        """Mock market analysis for fallback."""
        return {
            'regime': 'sideways',
            'outlook': 'neutral',
            'key_risks': ['Market uncertainty', 'Interest rate volatility'],
            'opportunities': ['Quality dividend stocks', 'Debt funds'],
            'recommended_actions': ['Maintain diversified portfolio', 'Dollar-cost averaging'],
            'timestamp': datetime.now(timezone.utc).isoformat(),
        }


# Global instance
investment_advisor = InvestmentAdvisor()


async def get_investment_advisor() -> InvestmentAdvisor:
    """Get investment advisor instance."""
    return investment_advisor