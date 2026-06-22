// 설비 관리 목록 페이지 - 보유/임대 설비 등록 및 수정
import { MasterList } from './MasterList';
import type { MasterListColumn, FormFieldConfig } from './MasterList';

const columns: MasterListColumn[] = [
  { title: '코드', dataIndex: 'code', width: 120 },
  { title: '명칭', dataIndex: 'name', width: 200 },
  { title: '유형', dataIndex: 'type', width: 100 },
  { title: '보유수량', dataIndex: 'owned_qty', width: 90, align: 'right' },
  { title: '임대수량', dataIndex: 'leased_qty', width: 90, align: 'right' },
  { title: '내용연수(년)', dataIndex: 'useful_life_years', width: 110, align: 'right' },
];

const formFields: FormFieldConfig[] = [
  { name: 'code', label: '코드', type: 'text', required: true },
  { name: 'name', label: '명칭', type: 'text', required: true },
  { name: 'type', label: '유형', type: 'text', required: true },
  { name: 'owned_qty', label: '보유수량', type: 'digit' },
  { name: 'leased_qty', label: '임대수량', type: 'digit' },
  { name: 'capa_per_day', label: '일일생산능력', type: 'digit' },
  { name: 'acquisition_cost', label: '취득원가(USD)', type: 'digit' },
  { name: 'useful_life_years', label: '내용연수(년)', type: 'digit' },
];

export function EquipmentList() {
  return <MasterList title="설비 관리" columns={columns} apiUrl="/master/equipment" formFields={formFields} />;
}
