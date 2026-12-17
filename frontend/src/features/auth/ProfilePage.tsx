// Trang "Hồ sơ & cài đặt" của cặp đôi: tab Hồ sơ cá nhân (BKHNK-76) và tab Kế hoạch cưới (BKHNK-88)
import { useNavigate, useParams } from 'react-router-dom';
import { Card, PageHeader, UnderlineTabs } from '../../components/ui';
import { PATHS } from '../../routes/paths';
import { PlanSettingsTab } from '../wedding-plan/PlanSettingsTab';
import { ProfileTab } from './ProfileTab';

export default function ProfilePage() {
  const { tab } = useParams();
  const nav = useNavigate();
  const current = tab === 'ke-hoach' ? 'plan' : 'profile';
  return (
    <div>
      <PageHeader title="Thông tin của chúng mình" subtitle="Chăm chút cho tài khoản và kế hoạch của hai bạn." />
      <Card className="mb-6">
        <UnderlineTabs value={current} onChange={(v) => nav(v === 'plan' ? PATHS.planSettings : PATHS.profile)}
          items={[{ value: 'profile', label: 'Hồ sơ cá nhân' }, { value: 'plan', label: 'Kế hoạch cưới' }]} />
      </Card>
      {current === 'profile' ? <ProfileTab /> : <PlanSettingsTab />}
    </div>
  );
}
