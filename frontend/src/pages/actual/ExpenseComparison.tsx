// 원가 계획 vs 실적 월별 비교 페이지
import { AmountComparison } from './AmountComparison';

export function ExpenseComparison() {
  return <AmountComparison title="원가 계획 vs 실적" endpoint="/actuals/comparison/expense" />;
}
