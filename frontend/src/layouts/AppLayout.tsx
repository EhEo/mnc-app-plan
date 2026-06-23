// 앱 레이아웃 - ProLayout 사이드바, 한국어 메뉴, 사용자 아바타
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { ProLayout } from '@ant-design/pro-components';
import {
  DashboardOutlined,
  DatabaseOutlined,
  ScheduleOutlined,
  AccountBookOutlined,
  BranchesOutlined,
  UserOutlined,
  LogoutOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { Dropdown, message } from 'antd';
import type { MenuDataItem } from '@ant-design/pro-components';
import { useAuth } from '@/contexts/AuthContext';

const menuData: MenuDataItem[] = [
  { path: '/', name: '대시보드', icon: <DashboardOutlined /> },
  {
    path: '/plan',
    name: '사업계획',
    icon: <ScheduleOutlined />,
    children: [
      { path: '/plan/sales', name: '매출계획' },
      { path: '/plan/production', name: '생산계획' },
      { path: '/plan/material', name: '자재계획' },
      { path: '/plan/labor', name: '인원계획' },
      { path: '/plan/outsourcing', name: '외주계획' },
      { path: '/plan/expense', name: '비용계획' },
      { path: '/plan/investment', name: '투자계획' },
      { path: '/plan/fa-loan', name: 'FA 대출' },
    ],
  },
  {
    path: '/financial',
    name: '재무제표',
    icon: <AccountBookOutlined />,
    children: [
      { path: '/financial/is', name: '손익계산서' },
      { path: '/financial/cf', name: '현금흐름표' },
    ],
  },
  {
    path: '/master',
    name: '기준정보',
    icon: <DatabaseOutlined />,
    children: [
      { path: '/master/customers', name: '고객관리' },
      { path: '/master/items', name: '품목관리' },
      { path: '/master/processes', name: '공정관리' },
      { path: '/master/workstations', name: '작업장관리' },
      { path: '/master/materials', name: '자재관리' },
      { path: '/master/labor-rates', name: '인력단가' },
      { path: '/master/equipment', name: '설비관리' },
      { path: '/master/fx-rates', name: '환율관리' },
      { path: '/master/ws-uph', name: 'UPH 관리' },
      { path: '/master/item-routing', name: '품목라우팅' },
      { path: '/master/item-prices', name: '품목단가' },
    ],
  },
  {
    path: '/actual',
    name: '실적관리',
    icon: <BarChartOutlined />,
    children: [
      { path: '/actual/upload', name: '실적 업로드' },
      { path: '/actual/sales', name: '매출 비교' },
      { path: '/actual/production', name: '생산 비교' },
      { path: '/actual/expense', name: '원가 비교' },
      { path: '/actual/investment', name: '투자 비교' },
      { path: '/actual/cashflow', name: '자금 비교' },
    ],
  },
  { path: '/versions', name: '버전관리', icon: <BranchesOutlined /> },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    message.info('로그아웃 되었습니다.');
    navigate('/login', { replace: true });
  };

  return (
    <ProLayout
      title="BMS"
      logo={false}
      layout="mix"
      fixSiderbar
      fixedHeader
      location={{ pathname: location.pathname }}
      menuDataRender={() => menuData}
      menuItemRender={(item, dom) => (
        <div onClick={() => item.path && navigate(item.path)}>{dom}</div>
      )}
      avatarProps={{
        title: user?.name ?? '',
        icon: <UserOutlined />,
        size: 'small',
        render: (_, dom) => (
          <Dropdown
            menu={{
              items: [
                {
                  key: 'logout',
                  icon: <LogoutOutlined />,
                  label: '로그아웃',
                  onClick: handleLogout,
                },
              ],
            }}
          >
            {dom}
          </Dropdown>
        ),
      }}
    >
      <Outlet />
    </ProLayout>
  );
}
