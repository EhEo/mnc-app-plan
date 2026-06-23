// 자금 계획 vs 실적 월별 비교 페이지
import { AmountComparison } from './AmountComparison';

export function CashflowComparison() {
  return <AmountComparison title="자금 계획 vs 실적" endpoint="/actuals/comparison/cashflow" />;
}
