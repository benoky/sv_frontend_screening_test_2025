'use client';

/**
 * 자유낙하 시뮬레이터 페이지
 */

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Shell } from './components/layout/Shell';
import { Panel } from './components/layout/Panel';
import { ParameterPanel } from './components/ParameterPanel';
import { Readout } from './components/Readout';
import { KeyboardGuide } from './components/KeyboardGuide';
import { SimulationCanvas } from './components/SimulationCanvas';
import { useSimulation } from '@/hooks/useSimulation.hook';
import { useKeyCombo } from '@/hooks/useKeyCombo.hook';
import { useRunHistory } from '@/hooks/useRunHistory.hook';
import { DEFAULT_PARAMS } from '@/types/simulation.types';

// 차트가 포함된 이력 모달을 동적으로 import하여 번들 크기 최적화
const HistoryDialog = dynamic(
  () => import('./components/modal/HistoryDialog'),
  {
    loading: () => null, // 모달이므로 로딩 상태 없이 처리
    ssr: false,
  }
);

/**
 * 자유낙하 시뮬레이터 메인 페이지
 */
export default function BouncingBallPage() {
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);

  // 실행 이력 관리
  const history = useRunHistory();

  // 시뮬레이션 상태 관리
  const simulation = useSimulation({
    onComplete: (summary, data) => {
      // 시뮬레이션 완료 시 이력에 저장
      history.addRecord(simulation.params, summary, data);
    },
  });

  // 키보드 조합 처리
  useKeyCombo({
    onDoubleSpace: () => {
      if (simulation.state === 'idle' || simulation.state === 'finished') {
        simulation.start();
      } else if (simulation.state === 'running') {
        simulation.pause();
      } else if (simulation.state === 'paused') {
        simulation.resume();
      }
    },
    onTripleSpace: () => {
      // 시뮬레이션 정지 및 파라미터 초기화 (파라미터 패널의 초기화 버튼과 동일)
      simulation.stop();
      simulation.resetParams();
    },
  });

  return (
    <Shell
      onOpenHistoryDialog={() => setShowHistoryDialog(true)}
      simulation={{
        state: simulation.state,
        start: simulation.start,
        pause: simulation.pause,
        resume: simulation.resume,
        restart: simulation.restart,
        stop: () => {
          // 시뮬레이션 정지 및 파라미터 초기화
          simulation.stop();
          simulation.resetParams();
        },
      }}
      historyCount={history.history.length}
    >
      {/* 왼쪽 패널 */}
      <Panel title="시뮬레이션 설정" width={420}>
        <div className="space-y-6 p-4">
          {/* 파라미터 설정 */}
          <ParameterPanel
            params={simulation.params}
            onParamsChange={simulation.setParams}
            onReset={simulation.resetParams}
            simulationState={simulation.state}
          />
        </div>
      </Panel>

      {/* 오른쪽 메인 영역 */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {/* 시뮬레이션 영역 */}
        <div className="flex-1 flex p-6 gap-1 items-start">
          {/* 실시간 상태 표시 패널  */}
          <div className="flex flex-col justify-start space-y-4">
            <Readout
              simulation={simulation}
              compact
              items={['time', 'position', 'velocity', 'summary']}
              className="bg-white shadow-lg border border-gray-200"
            />
            <KeyboardGuide
              compact
              className="bg-white shadow-lg border border-gray-200"
            />
          </div>

          {/* 캔버스 영역 */}
          <div className="flex flex-col justify-start space-y-4 min-w-0 px-4">
            <SimulationCanvas
              simulation={simulation}
              width={1050}
              height={900}
              showTrail={true}
              showGrid={true}
              showAxisLabels={true}
              className="shadow-lg"
            />
          </div>
        </div>
      </div>

      {/* 모달 */}
      <HistoryDialog
        open={showHistoryDialog}
        onClose={() => setShowHistoryDialog(false)}
        history={history.history}
        onDeleteRecord={history.deleteRecord}
        onClearHistory={history.clearHistory}
      />
    </Shell>
  );
}
