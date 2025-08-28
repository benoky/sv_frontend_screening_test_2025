import { ROAD_WIDTH } from '@/consts/road-observer.const';
import { NextRequest } from 'next/server';

// API Route를 dynamic으로 설정
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CENTER_LINE_RANGE = [ROAD_WIDTH - 4, ROAD_WIDTH + 4];
const INITIAL_VEHICLE_COUNT = 100;
const FRAME_RATE = 30; // 10 ~ 120 FPS
const ANIMATION_SPEED = (30 / FRAME_RATE) * 0.1;
const FOV = 178;
export const revalidate = 0;

/**퓨
 * 두 사각형이 겹치는지 확인하는 함수
 * @param rect1 - 첫 번째 사각형의 위치와 크기 정보
 * @param rect2 - 두 번째 사각형의 위치와 크기 정보
 * @returns 두 사각형이 겹치면 true, 그렇지 않으면 false
 */
function doRectanglesOverlap(
  rect1: { x: number; y: number; width: number; length: number },
  rect2: { x: number; y: number; width: number; length: number }
): boolean {
  const margin = 10; // 차량 간 최소 간격 (더 크게 설정)

  return !(
    rect1.x + rect1.length / 2 + margin < rect2.x - rect2.length / 2 ||
    rect1.x - rect1.length / 2 - margin > rect2.x + rect2.length / 2 ||
    rect1.y + rect1.width / 2 + margin < rect2.y - rect2.width / 2 ||
    rect1.y - rect1.width / 2 - margin > rect2.y + rect2.width / 2
  );
}

/**
 * 차량 위치가 유효한지 확인하는 함수
 * @param newVehicle - 새로 배치할 차량의 위치와 크기 정보
 * @param existingVehicles - 기존 차량들의 위치와 크기 정보 배열
 * @param roadWidth - 도로의 폭
 * @param roadLength - 도로의 길이
 * @returns 차량 위치가 유효하면 true, 그렇지 않으면 false
 */
function isValidVehiclePosition(
  newVehicle: { x: number; y: number; width: number; length: number },
  existingVehicles: Array<{
    x: number;
    y: number;
    width: number;
    length: number;
  }>,
  roadWidth: number,
  roadLength: number
): boolean {
  // 도로 경계 확인 (세로 배치에 맞게 수정)
  if (
    newVehicle.x - newVehicle.width / 2 < 0 ||
    newVehicle.x + newVehicle.width / 2 > roadWidth ||
    newVehicle.y - newVehicle.length / 2 < 0 ||
    newVehicle.y + newVehicle.length / 2 > roadLength
  ) {
    return false;
  }

  // 기존 차량과의 겹침 확인
  for (const existingVehicle of existingVehicles) {
    if (doRectanglesOverlap(newVehicle, existingVehicle)) {
      return false;
    }
  }

  return true;
}

// 차량 상태를 저장할 전역 변수
let globalVehicles: any[] = [];
let globalObserver: any = null;
let lastUpdateTime = Date.now();

/**
 * 모의 도로 데이터를 생성하고 차량 이동을 처리하는 함수
 * @returns 도로, 차량, 감시 차량 정보가 포함된 객체
 */
function generateMockRoadData() {
  const roadWidth = 160; // 80 * 2 for better visibility
  const roadLength = 1600; // 800 * 2 for better visibility
  const currentTime = Date.now();
  const deltaTime = currentTime - lastUpdateTime;
  lastUpdateTime = currentTime;

  // 4차선 도로 설정 (각 차선 40px)
  const laneWidth = 40; // 160 / 4 = 40px
  const lane1Y = laneWidth / 2; // 1차선 (가장 위쪽)
  const lane2Y = laneWidth + laneWidth / 2; // 2차선
  const lane3Y = 2 * laneWidth + laneWidth / 2; // 3차선
  const lane4Y = 3 * laneWidth + laneWidth / 2; // 4차선 (가장 아래쪽)

  // 기존 차량들 이동
  if (globalVehicles.length > 0) {
    globalVehicles.forEach((vehicle, index) => {
      // 속도에 따라 x 좌표 업데이트 (가로 이동)
      const moveDistance = vehicle.speed * (deltaTime / 16.67); // 60fps 기준 정규화
      const newX = vehicle.position.x + vehicle.direction * moveDistance;

      // 새로운 위치에서 다른 차량과 겹치는지 확인
      const newPosition = {
        x: newX,
        y: vehicle.position.y,
        width: vehicle.width,
        length: vehicle.length,
      };

      // 다른 차량들과 겹치지 않는지 확인
      const otherVehicles = globalVehicles
        .filter((_, i) => i !== index)
        .map((v) => ({
          x: v.position.x,
          y: v.position.y,
          width: v.width,
          length: v.length,
        }));

      let canMove = true;
      for (const other of otherVehicles) {
        if (doRectanglesOverlap(newPosition, other)) {
          canMove = false;
          break;
        }
      }

      if (canMove) {
        vehicle.position.x = newX;
      }

      // 도로 경계를 벗어나면 반대편에서 다시 등장
      if (
        vehicle.direction === -1 &&
        vehicle.position.x + vehicle.length / 2 < 0
      ) {
        // 왼쪽으로 이동하는 차량이 왼쪽 경계를 벗어나면 오른쪽에서 다시 등장
        vehicle.position.x = roadLength + vehicle.length;

        // 새 위치에서 겹침이 있는지 확인하고 필요하면 조정
        let newPositionValid = false;
        let attempts = 0;
        const maxAttempts = 10;

        while (!newPositionValid && attempts < maxAttempts) {
          attempts++;
          let hasOverlap = false;

          for (const otherVehicle of globalVehicles) {
            if (
              otherVehicle !== vehicle &&
              doRectanglesOverlap(vehicle, otherVehicle)
            ) {
              hasOverlap = true;
              break;
            }
          }

          if (!hasOverlap) {
            newPositionValid = true;
          } else {
            // 겹침이 있으면 약간 더 오른쪽으로 이동
            vehicle.position.x += vehicle.length;
          }
        }
      } else if (
        vehicle.direction === 1 &&
        vehicle.position.x - vehicle.length / 2 > roadLength
      ) {
        // 오른쪽으로 이동하는 차량이 오른쪽 경계를 벗어나면 왼쪽에서 다시 등장
        vehicle.position.x = -vehicle.length;

        // 새 위치에서 겹침이 있는지 확인하고 필요하면 조정
        let newPositionValid = false;
        let attempts = 0;
        const maxAttempts = 10;

        while (!newPositionValid && attempts < maxAttempts) {
          attempts++;
          let hasOverlap = false;

          for (const otherVehicle of globalVehicles) {
            if (
              otherVehicle !== vehicle &&
              doRectanglesOverlap(vehicle, otherVehicle)
            ) {
              hasOverlap = true;
              break;
            }
          }

          if (!hasOverlap) {
            newPositionValid = true;
          } else {
            // 겹침이 있으면 약간 더 왼쪽으로 이동
            vehicle.position.x -= vehicle.length;
          }
        }
      }
    });
  }

  // 감시차량 이동 (2차선에서 좌에서 우로만)
  if (globalObserver) {
    const moveDistance = globalObserver.speed * (deltaTime / 16.67); // 60fps 기준 정규화
    globalObserver.position.x += globalObserver.direction * moveDistance;

    // 감시차량이 도로 경계를 벗어나면 다시 좌측에서 시작
    if (globalObserver.position.x - globalObserver.length / 2 > roadLength) {
      globalObserver.position.x = -globalObserver.length;

      // 새 위치에서 일반 차량과 겹치지 않도록 조정
      let newPositionValid = false;
      let attempts = 0;
      const maxAttempts = 10;

      while (!newPositionValid && attempts < maxAttempts) {
        attempts++;
        let hasOverlap = false;

        for (const vehicle of globalVehicles) {
          if (doRectanglesOverlap(globalObserver, vehicle)) {
            hasOverlap = true;
            break;
          }
        }

        if (!hasOverlap) {
          newPositionValid = true;
        } else {
          // 겹침이 있으면 약간 더 왼쪽으로 이동
          globalObserver.position.x -= globalObserver.length;
        }
      }
    }
  }

  // 최대 시도 횟수 정의
  const maxAttempts = 200; // 무한 루프 방지 (더 많은 시도)

  // 초기 차량 생성 (첫 번째 호출 시에만)
  if (globalVehicles.length === 0) {
    const numVehicles = Math.floor(Math.random() * 3) + 5; // 5-7대의 차량 (데이터 크기 최적화)

    for (let i = 0; i < numVehicles; i++) {
      let attempts = 0;
      let validPosition = false;

      while (!validPosition && attempts < maxAttempts) {
        attempts++;

        // 랜덤하게 차선 선택 (1-4차선)
        const randomLane = Math.floor(Math.random() * 4) + 1;
        let laneY;
        switch (randomLane) {
          case 1:
            laneY = lane1Y;
            break;
          case 2:
            laneY = lane2Y;
            break;
          case 3:
            laneY = lane3Y;
            break;
          case 4:
            laneY = lane4Y;
            break;
          default:
            laneY = lane1Y;
        }

        const vehicleData = {
          width: Math.floor(Math.random() * 8) + 15, // 15-23px (차선 폭 40px의 절반 정도)
          length: Math.floor(Math.random() * 15) + 25, // 25-40px (차선 폭에 맞게 조정)
          position: {
            x: Math.floor(Math.random() * roadLength), // x가 도로 길이 방향 (가로 이동)
            y: laneY + (Math.random() - 0.5) * (laneWidth * 0.3), // y가 차선 위치
          },
          speed: Math.random() * 0.7 + 0.5, // 0.5-1.2 px/frame (적절한 속도로 조정)
          direction: randomLane <= 2 ? 1 : -1, // 1-2차선은 좌에서 우로(1), 3-4차선은 우에서 좌로(-1)
        };

        // 평면화된 좌표를 사용하여 위치 유효성 확인
        const checkPosition = {
          x: vehicleData.position.x,
          y: vehicleData.position.y,
          width: vehicleData.width,
          length: vehicleData.length,
        };

        // 겹침 확인을 위해 기존 차량을 평면 형식으로 변환
        const flatExistingVehicles = globalVehicles.map((v) => ({
          x: v.position.x,
          y: v.position.y,
          width: v.width,
          length: v.length,
        }));

        if (
          isValidVehiclePosition(
            checkPosition,
            flatExistingVehicles,
            roadWidth,
            roadLength
          )
        ) {
          validPosition = true;
          globalVehicles.push(vehicleData);
        }
      }

      // 최대 시도 후에도 유효한 위치를 찾지 못한 경우 이 차량 건너뛰기
      if (!validPosition) {
        continue;
      }
    }
  }

  // Observer (감시차량) - 2차선에 배치 (첫 번째 호출 시에만)
  if (!globalObserver) {
    let observerAttempts = 0;
    let validObserverPosition = false;
    let observer;

    while (!validObserverPosition && observerAttempts < maxAttempts) {
      observerAttempts++;

      // 2차선에 감시차량 배치
      const randomX = Math.floor(Math.random() * roadLength);
      const observerLaneY = lane2Y; // 2차선 (y 좌표가 차선 위치)

      // Observer 크기 (감시차량은 일반 차량보다 약간 크게)
      const observerWidth = 20; // 40px 차선에 맞게 조정
      const observerLength = 40; // 40px 차선에 맞게 조정

      // 앞쪽 중앙을 랜덤 위치에 두는 실제 중앙 위치 계산
      // Observer는 2차선에서 좌에서 우로만 이동
      const observerDirection = 1; // 항상 좌에서 우로
      const frontCenterX = randomX;
      const frontCenterY = observerLaneY; // 2차선 고정

      // 앞쪽 중앙을 기준으로 실제 중앙 위치 계산
      const centerX = frontCenterX - (observerLength / 2) * observerDirection;
      const centerY = frontCenterY;

      observer = {
        width: observerWidth,
        length: observerLength,
        position: {
          x: centerX,
          y: centerY,
        },
        speed: 0.8, // 감시차량도 적절한 속도로 움직임
        direction: observerDirection,
        fov: 178,
      };

      // 중앙 좌표를 사용하여 감시차량 위치 유효성 확인
      const observerCheckPosition = {
        x: centerX,
        y: centerY,
        width: observerWidth,
        length: observerLength,
      };

      // 겹침 확인을 위해 모든 차량을 평면 형식으로 변환
      const allVehiclesFlat = globalVehicles.map((v) => ({
        x: v.position.x,
        y: v.position.y,
        width: v.width,
        length: v.length,
      }));

      if (
        isValidVehiclePosition(
          observerCheckPosition,
          allVehiclesFlat,
          roadWidth,
          roadLength
        )
      ) {
        validObserverPosition = true;
        globalObserver = observer;
      }
    }

    // 유효한 감시차량 위치를 찾지 못한 경우 2차선의 안전한 모서리에 배치
    if (!validObserverPosition) {
      // 앞쪽 중앙 위치 지정으로 2차선의 안전한 모서리에 배치
      const safeX = 50; // x 방향으로 50px 위치
      const safeY = lane2Y; // 2차선 y 좌표 (고정)
      const observerWidth = 20;
      const observerLength = 40;
      const observerDirection = 1; // 좌에서 우로만

      // 앞쪽 중앙에서 중앙 위치 계산
      const centerX = safeX - (observerLength / 2) * observerDirection;
      const centerY = safeY;

      globalObserver = {
        width: observerWidth,
        length: observerLength,
        position: {
          x: centerX,
          y: centerY,
        },
        speed: 0.8, // 감시차량도 적절한 속도로 움직임
        direction: observerDirection,
        fov: 178,
      };
    }
  }

  // 데이터 크기 최적화: 짧은 속성명과 필수 데이터만 전송
  const optimizedVehicles = globalVehicles.map((vehicle) => ({
    p: {
      // position
      x: Math.round(vehicle.position.x),
      y: Math.round(vehicle.position.y),
    },
    w: vehicle.width, // width
    l: vehicle.length, // length
    s: Math.round(vehicle.speed * 100) / 100, // speed
    d: vehicle.direction, // direction
  }));

  const optimizedObserver = globalObserver
    ? {
        p: {
          // position
          x: Math.round(globalObserver.position.x),
          y: Math.round(globalObserver.position.y),
        },
        w: globalObserver.width, // width
        l: globalObserver.length, // length
        s: Math.round(globalObserver.speed * 100) / 100, // speed
        d: globalObserver.direction, // direction
        f: globalObserver.fov, // fov
      }
    : null;

  return {
    v: optimizedVehicles, // vehicles
    o: optimizedObserver, // observer
    w: roadWidth, // width
    l: roadLength, // length
  };
}

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const sendData = () => {
        const roadData = generateMockRoadData();
        const data = JSON.stringify(roadData);

        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      };

      // 초기 데이터 전송
      sendData();

      // 200ms마다 데이터 전송 (성능 최적화)
      const interval = setInterval(sendData, 200);

      // 종료 시 정리
      request.signal.addEventListener('abort', () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
