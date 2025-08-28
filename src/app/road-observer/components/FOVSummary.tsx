'use client';

import { Card } from 'voyage-design-system';
import { FOVData } from '@/hooks/useFov.hook';

interface FOVSummaryProps {
  fovData: FOVData | null;
}

/**
 * FOV 요약 정보를 카드 형태로 표시하는 컴포넌트
 * @param fovData - FOV 데이터 객체
 * @returns FOV 요약 컴포넌트
 */
export const FOVSummary = ({ fovData }: FOVSummaryProps) => {
  // 데이터 로딩 중 상태 표시
  if (!fovData) {
    return (
      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">FOV 요약</h3>
          <div className="text-center text-gray-500 py-8">
            데이터를 불러오는 중...
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <div className="p-6 flex flex-col h-full min-h-[420px]">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">FOV 요약</h3>

        {/* 요약 통계 */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="overflow-hidden">
            <div className="text-center p-2 bg-gray-50">
              <div className="text-4xl font-bold text-gray-800">
                {fovData.totalVehicles}
              </div>
              <div className="text-sm text-gray-600 mt-2 font-medium">전체</div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="text-center p-2 bg-green-50">
              <div className="text-4xl font-bold text-green-600">
                {fovData.inCount}
              </div>
              <div className="text-sm text-green-600 mt-2 font-medium">
                내부
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="text-center p-2 bg-red-50">
              <div className="text-4xl font-bold text-red-600">
                {fovData.outCount}
              </div>
              <div className="text-sm text-red-600 mt-2 font-medium">외부</div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="text-center p-2 bg-blue-50">
              <div className="text-4xl font-bold text-blue-600">
                {fovData.partialCount}
              </div>
              <div className="text-sm text-blue-600 mt-2 font-medium">부분</div>
            </div>
          </Card>
        </div>
      </div>
    </Card>
  );
};
