'use client';

import { Card, Badge } from 'voyage-design-system';
import { FOVData } from '@/hooks/useFov.hook';
import { Vehicle } from '@/types/road-observer.type';

interface VehicleDetailListProps {
  fovData: FOVData | null;
  onVehicleClick: (vehicle: Vehicle, intersectionRatio?: number) => void;
}

/**
 * 차량 상세 목록을 2열 그리드로 표시하는 컴포넌트
 * @param fovData - FOV 데이터 객체
 * @param onVehicleClick - 차량 클릭 시 호출될 콜백 함수
 * @returns 차량 상세 목록 컴포넌트
 */
export const VehicleDetailList = ({
  fovData,
  onVehicleClick,
}: VehicleDetailListProps) => {
  /**
   * 차량 항목 클릭을 처리하는 핸들러
   * @param classification - 차량 분류 정보
   */
  const handleVehicleClick = (classification: any) => {
    if (classification.status === 'partial') {
      onVehicleClick(classification.vehicle, classification.intersectionRatio);
    }
  };

  if (!fovData) {
    return (
      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            차량 상세 목록
          </h3>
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
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          차량 상세 목록
        </h3>

        <div className="flex-1">
          <div
            className="overflow-y-auto border border-gray-100"
            style={{
              height: '370px', // 3행 * 110px + gap 여백을 충분히 고려
              maxHeight: '370px',
              overflowY: 'auto', // 강제로 스크롤 적용
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              {/* 차량 목록 표시 */}
              {fovData.vehicleClassifications.length > 0 ? (
                fovData.vehicleClassifications.map((classification, index) => (
                  <div
                    key={index}
                    className={`p-4 border border-gray-200 rounded-lg text-sm transition-colors duration-200 shadow-sm h-[110px] ${
                      classification.status === 'partial'
                        ? 'cursor-pointer hover:bg-blue-50 hover:border-blue-300'
                        : ''
                    }`}
                    onClick={() => handleVehicleClick(classification)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-gray-800 text-xs">
                        차량 {index + 1}
                      </span>
                      <Badge
                        variant={
                          classification.status === 'in'
                            ? 'success'
                            : classification.status === 'out'
                            ? 'error'
                            : 'info'
                        }
                      >
                        {classification.status === 'in'
                          ? '내부'
                          : classification.status === 'out'
                          ? '외부'
                          : '부분'}
                      </Badge>
                    </div>
                    <div className="text-gray-600 text-xs mb-1">
                      위치: ({classification.vehicle.position.x.toFixed(1)},{' '}
                      {classification.vehicle.position.y.toFixed(1)})
                    </div>
                    <div className="text-gray-600 text-xs">
                      방향: {classification.vehicle.direction === 1 ? '→' : '←'}
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center text-gray-500 h-[370px] flex items-center justify-center">
                  <p>차량 데이터가 없습니다.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
