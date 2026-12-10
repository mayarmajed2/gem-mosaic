import { ShieldCheck } from 'lucide-react';
import { FeatureShowcaseTour } from '@/components/feature-showcase-tour';
import { JuryDemoPanel } from '@/components/jury-demo-panel';
import { SectionTitle } from '@/components/gem-ui';
import { useI18n } from '@/lib/i18n';
import { getActiveJuryScenario } from '@/lib/returning-visitor';

export default function JuryDemoPage() {
  const { t } = useI18n();
  const active = getActiveJuryScenario();

  return (
    <div className="mx-auto max-w-6xl px-5 py-10" data-testid="page-jury-demo">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <SectionTitle
          eyebrow={t('jury.eyebrow')}
          title={t('jury.title')}
          sub={t('jury.subtitle')}
        />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-nile/12 text-nile border border-nile/30 px-3 py-1.5 text-xs font-medium">
          <ShieldCheck className="h-3.5 w-3.5" /> Live Engine · All Features
        </span>
      </div>
      <FeatureShowcaseTour />
      <JuryDemoPanel activeScenarioId={active?.scenarioId ?? null} />
    </div>
  );
}
