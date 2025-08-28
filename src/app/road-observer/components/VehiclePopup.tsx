'use client';

import { Modal, Card } from 'voyage-design-system';

interface VehiclePopupProps {
  vehicle: any;
  status: string;
  ratio: number;
  onClose: () => void;
}

/**
 * 차량 상세 정보를 모달로 표시하는 팝업 컴포넌트
 * @param vehicle - 차량 객체
 * @param status - 차량 상태
 * @param ratio - 교차 비율
 * @param onClose - 팝업 닫기 핸들러
 * @returns 차량 정보 팝업 컴포넌트
 */
export const VehiclePopup = ({
  vehicle,
  status,
  ratio,
  onClose,
}: VehiclePopupProps) => {
  return (
    <Modal
      open={true}
      title="차량 상세 정보"
      description={
        <div className="p-6">
          <div className="space-y-4">
            {/* 상태 정보 */}
            <Card>
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-800">
                    상태 정보
                  </h3>
                </div>

                {status === 'partial' && (
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="text-sm text-blue-800">
                      <strong>교차 비율:</strong> {(ratio * 100).toFixed(1)}%
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* 위치 정보 */}
            <Card>
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">
                  위치 정보
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">X 좌표:</span>
                    <span className="ml-2 text-gray-600">
                      {vehicle.position.x.toFixed(1)}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Y 좌표:</span>
                    <span className="ml-2 text-gray-600">
                      {vehicle.position.y.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 차량 정보 */}
            <Card>
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">
                  차량 정보
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">폭:</span>
                    <span className="ml-2 text-gray-600">
                      {vehicle.width}px
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">길이:</span>
                    <span className="ml-2 text-gray-600">
                      {vehicle.length}px
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">속도:</span>
                    <span className="ml-2 text-gray-600">
                      {vehicle.speed} px/frame
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">방향:</span>
                    <span className="ml-2 text-gray-600">
                      {vehicle.direction === 1 ? '→ (우측)' : '← (좌측)'}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      }
      onConfirm={onClose}
      confirmText="닫기"
    />
  );
};
