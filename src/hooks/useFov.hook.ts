import { useMemo } from 'react';
import { Road, Vehicle } from '@/types/road-observer.type';
import {
  createFOVPolygon,
  createVehiclePolygon,
  calculateIntersectionRatio,
  Polygon,
} from '@/utils/geometry';
import { ROAD_WIDTH, ROAD_LENGTH } from '@/consts/road-observer.const';

export interface VehicleClassification {
  vehicle: Vehicle;
  status: 'in' | 'out' | 'partial';
  intersectionRatio: number;
}

export interface FOVData {
  fovPolygon: Polygon;
  vehicleClassifications: VehicleClassification[];
  totalVehicles: number;
  inCount: number;
  outCount: number;
  partialCount: number;
}

export function useFov(road: Road | null): FOVData | null {
  return useMemo(() => {
    if (!road) return null;

    const { observer, vehicles } = road;

    // FOV 폴리곤 계산
    let fovPolygon: Polygon = { points: [] };
    if (observer) {
      const fovAngle = observer.fov;
      const fovRange = 200; // FOV 범위

      // 감시차량이 좌에서 우로 이동하므로 FOV는 오른쪽을 향함
      // 방향이 1이므로 우측 방향으로 FOV 생성
      const startAngle = 0 - fovAngle / 2; // 우측 방향에서 시작 (0도 = 우쪽)
      const endAngle = 0 + fovAngle / 2; // 우측 방향에서 끝

      // 감시차량의 진행방향 최전방(차량의 가장 앞쪽 끝)을 FOV 중심으로 설정
      // observer.position은 차량의 중심이므로, 길이의 절반만큼 앞쪽으로 이동
      // 방향이 1(우쪽)이므로 x 좌표에 길이의 절반을 더해야 함
      const fovCenterX = observer.position.x + observer.length / 2;
      const fovCenterY = observer.position.y;

      const points: Array<{ x: number; y: number }> = [];
      const angleStep = 5; // 각도 단위

      // FOV 시작점 (감시차량의 진행방향 최전방)
      points.push({ x: fovCenterX, y: fovCenterY });

      // FOV 호의 점들 생성
      for (let angle = startAngle; angle <= endAngle; angle += angleStep) {
        const radian = (angle * Math.PI) / 180;
        const x = fovCenterX + fovRange * Math.cos(radian);
        const y = fovCenterY + fovRange * Math.sin(radian);
        points.push({ x, y });
      }

      fovPolygon = { points };
    }

    // 감시 차량을 제외하고 화면 내에 있는 일반 차량만 필터링
    const regularVehicles = vehicles.filter((vehicle) => {
      // 감시 차량 제외
      if ((vehicle as any).fov) return false;

      // 화면 내에 있는 차량만 포함 (차량이 일부라도 화면에 보이는 경우)
      const isVisible =
        vehicle.position.x + vehicle.length / 2 >= 0 &&
        vehicle.position.x - vehicle.length / 2 <= ROAD_LENGTH &&
        vehicle.position.y + vehicle.width / 2 >= 0 &&
        vehicle.position.y - vehicle.width / 2 <= ROAD_WIDTH;

      return isVisible;
    });

    const vehicleClassifications: VehicleClassification[] = regularVehicles.map(
      (vehicle) => {
        const vehiclePolygon = createVehiclePolygon(vehicle);
        const intersectionRatio = calculateIntersectionRatio(
          fovPolygon,
          vehiclePolygon
        );

        let status: 'in' | 'out' | 'partial';
        const epsilon = 0.001;

        if (intersectionRatio >= 1 - epsilon) {
          status = 'in';
        } else if (intersectionRatio <= epsilon) {
          status = 'out';
        } else {
          status = 'partial';
        }

        return {
          vehicle,
          status,
          intersectionRatio,
        };
      }
    );

    const inCount = vehicleClassifications.filter(
      (v) => v.status === 'in'
    ).length;
    const outCount = vehicleClassifications.filter(
      (v) => v.status === 'out'
    ).length;
    const partialCount = vehicleClassifications.filter(
      (v) => v.status === 'partial'
    ).length;

    return {
      fovPolygon,
      vehicleClassifications,
      totalVehicles: regularVehicles.length,
      inCount,
      outCount,
      partialCount,
    };
  }, [road]);
}
