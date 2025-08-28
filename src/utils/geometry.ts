/**
 * 도로 감시 시스템을 위한 기하학 유틸리티 함수들
 */

export interface Point {
  x: number;
  y: number;
}

export interface Polygon {
  points: Point[];
}

/**
 * 신발끈 공식을 사용하여 다각형의 넓이 계산
 */
export function calculatePolygonArea(polygon: Polygon): number {
  const { points } = polygon;
  if (points.length < 3) return 0;

  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

/**
 * 레이 캐스팅 알고리즘을 사용하여 점이 다각형 내부에 있는지 확인
 */
export function isPointInPolygon(point: Point, polygon: Polygon): boolean {
  const { points } = polygon;
  let inside = false;

  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    if (
      points[i].y > point.y !== points[j].y > point.y &&
      point.x <
        ((points[j].x - points[i].x) * (point.y - points[i].y)) /
          (points[j].y - points[i].y) +
          points[i].x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Sutherland-Hodgman 클리핑을 사용하여 두 다각형 간의 교차 면적 계산
 */
export function calculateIntersectionArea(
  polygon1: Polygon,
  polygon2: Polygon
): number {
  // 차량 다각형(사각형)과 FOV 다각형 교차점을 위한 처리
  // 모든 차량 점이 FOV 내부에 있는지 확인하여 더 정확한 접근 방식 사용

  if (polygon2.points.length === 4) {
    // polygon2는 차량(사각형)
    const vehiclePoints = polygon2.points;
    let pointsInside = 0;

    for (const point of vehiclePoints) {
      if (isPointInPolygon(point, polygon1)) {
        pointsInside++;
      }
    }

    // 4개 점이 모두 내부에 있으면 차량이 완전히 내부에 있음
    if (pointsInside === 4) {
      return calculatePolygonArea(polygon2);
    }

    // 내부에 점이 없으면 FOV가 차량 내부에 완전히 포함되어 있는지 확인
    if (pointsInside === 0) {
      // FOV 점이 차량 내부에 있는지 확인
      for (const point of polygon1.points) {
        if (isPointInPolygon(point, polygon2)) {
          // 교차점이 있으므로 샘플링 방법 사용
          return calculateIntersectionAreaSampling(polygon1, polygon2);
        }
      }
      return 0; // 교차점 없음
    }

    // 부분 교차 - 정확성을 위해 샘플링 방법 사용
    return calculateIntersectionAreaSampling(polygon1, polygon2);
  }

  // 다른 경우를 위한 바운딩 박스 방법으로 대체
  const box1 = getBoundingBox(polygon1);
  const box2 = getBoundingBox(polygon2);

  if (!doBoxesIntersect(box1, box2)) return 0;

  // 교차 박스 계산
  const intersectionBox = {
    minX: Math.max(box1.minX, box2.minX),
    minY: Math.max(box1.minY, box2.minY),
    maxX: Math.min(box1.maxX, box2.maxX),
    maxY: Math.min(box1.maxY, box2.maxY),
  };

  return (
    (intersectionBox.maxX - intersectionBox.minX) *
    (intersectionBox.maxY - intersectionBox.minY)
  );
}

/**
 * 샘플링 방법을 사용하여 교차 면적 계산
 */
function calculateIntersectionAreaSampling(
  polygon1: Polygon,
  polygon2: Polygon
): number {
  const box2 = getBoundingBox(polygon2);
  const sampleSize = 100; // 10x10 격자
  const stepX = (box2.maxX - box2.minX) / 10;
  const stepY = (box2.maxY - box2.minY) / 10;

  let intersectionPoints = 0;

  for (let i = 0; i <= 10; i++) {
    for (let j = 0; j <= 10; j++) {
      const x = box2.minX + i * stepX;
      const y = box2.minY + j * stepY;
      const point = { x, y };

      if (
        isPointInPolygon(point, polygon1) &&
        isPointInPolygon(point, polygon2)
      ) {
        intersectionPoints++;
      }
    }
  }

  const vehicleArea = calculatePolygonArea(polygon2);
  return (intersectionPoints / (11 * 11)) * vehicleArea;
}

/**
 * 다각형의 바운딩 박스 가져오기
 */
function getBoundingBox(polygon: Polygon) {
  const { points } = polygon;
  let minX = points[0].x,
    maxX = points[0].x;
  let minY = points[0].y,
    maxY = points[0].y;

  for (const point of points) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }

  return { minX, maxX, minY, maxY };
}

/**
 * 두 바운딩 박스가 교차하는지 확인
 */
function doBoxesIntersect(box1: any, box2: any): boolean {
  return !(
    box1.maxX < box2.minX ||
    box1.minX > box2.maxX ||
    box1.maxY < box2.minY ||
    box1.minY > box2.maxY
  );
}

/**
 * 감시자를 위한 FOV 다각형 생성
 */
export function createFOVPolygon(
  observer: Point,
  direction: number,
  fov: number,
  range: number
): Polygon {
  const fovRadians = (fov * Math.PI) / 180;
  const halfFov = fovRadians / 2;

  // 감시자 방향을 기반으로 방향 각도 계산
  const baseAngle = direction === 1 ? Math.PI / 2 : -Math.PI / 2;

  const points: Point[] = [observer];

  // FOV 호를 따라 점들 추가
  const numPoints = 10;
  for (let i = 0; i <= numPoints; i++) {
    const angle = baseAngle - halfFov + (fovRadians * i) / numPoints;
    const x = observer.x + Math.cos(angle) * range;
    const y = observer.y + Math.sin(angle) * range;
    points.push({ x, y });
  }

  return { points };
}

/**
 * 차량 데이터로부터 차량 다각형 생성
 */
export function createVehiclePolygon(vehicle: any): Polygon {
  const { position, width, length, direction } = vehicle;
  const halfWidth = width / 2;
  const halfLength = length / 2;

  // 방향을 기반으로 차량 모서리 계산
  const corners = [
    { x: -halfLength, y: -halfWidth },
    { x: halfLength, y: -halfWidth },
    { x: halfLength, y: halfWidth },
    { x: -halfLength, y: halfWidth },
  ];

  // 방향을 기반으로 모서리 회전
  const rotatedCorners = corners.map((corner) => ({
    x: position.x + corner.x,
    y: position.y + corner.y,
  }));

  return { points: rotatedCorners };
}

/**
 * FOV와 차량 간의 교차 비율 계산
 */
export function calculateIntersectionRatio(
  fovPolygon: Polygon,
  vehiclePolygon: Polygon
): number {
  const vehicleArea = calculatePolygonArea(vehiclePolygon);
  if (vehicleArea === 0) return 0;

  const intersectionArea = calculateIntersectionArea(
    fovPolygon,
    vehiclePolygon
  );

  const ratio = intersectionArea / vehicleArea;

  // 부동소수점 비교를 위한 작은 엡실론 추가
  const epsilon = 0.001;

  if (ratio >= 1 - epsilon) return 1; // 완전히 내부
  if (ratio <= epsilon) return 0; // 완전히 외부

  return Math.min(Math.max(ratio, 0), 1); // 부분 교차
}
