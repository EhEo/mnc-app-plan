// 투자 계획 vs 실적 월별 비교 페이지
import { AmountComparison } from './AmountComparison';

export function InvestmentComparison() {
  return <AmountComparison title="투자 계획 vs 실적" endpoint="/actuals/comparison/investment" />;
}
