// 인력 단가 관리 목록 페이지 - 부서, 등급, 국적, 월급(USD), 보험료율 컬럼
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';

const columns: MasterListColumn[] = [
  { title: '부서', dataIndex: 'department', width: 120 },
  { title: '등급', dataIndex: 'grade', width: 80 },
  { title: '국적', dataIndex: 'nationality', width: 100 },
  { title: '월급(USD)', dataIndex: 'monthly_salary', width: 120 },
  { title: '보험료율', dataIndex: 'insurance_rate', width: 100 },
];

const formFields: FormFieldConfig[] = [
  { name: 'department', label: '부서', type: 'text', required: true },
  { name: 'grade', label: '등급', type: 'text', required: true },
  { name: 'nationality', label: '국적', type: 'text' },
  { name: 'monthly_salary', label: '월급(USD)', type: 'digit' },
  { name: 'insurance_rate', label: '보험료율', type: 'digit' },
];

export function LaborRateList() {
  return <MasterList title="인력 단가 관리" columns={columns} apiUrl="/master/labor-rates" formFields={formFields} />;
}
