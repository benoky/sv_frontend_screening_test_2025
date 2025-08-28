import { useEffect, useState, useCallback } from 'react';
import { Road } from '@/types/road-observer.type';

function useRoadStream(isPaused: boolean) {
  const [road, setRoad] = useState<Road | null>(null);

  const updateRoad = useCallback(
    (roadData: Road) => {
      if (!isPaused) {
        setRoad(roadData);
      }
    },
    [isPaused]
  );

  useEffect(() => {
    let eventSource: EventSource;

    const connectSSE = () => {
      eventSource = new EventSource('/api/road');
      eventSource.onmessage = (event) => {
        const compressedData = JSON.parse(event.data);

        // 압축된 데이터를 원래 형태로 변환
        const roadData: Road = {
          vehicles:
            compressedData.v?.map((v: any) => ({
              position: { x: v.p.x, y: v.p.y },
              width: v.w,
              length: v.l,
              speed: v.s,
              direction: v.d,
            })) || [],
          observer: compressedData.o
            ? {
                position: { x: compressedData.o.p.x, y: compressedData.o.p.y },
                width: compressedData.o.w,
                length: compressedData.o.l,
                speed: compressedData.o.s,
                direction: compressedData.o.d,
                fov: compressedData.o.f,
              }
            : null,
          width: compressedData.w,
          length: compressedData.l,
        };

        updateRoad(roadData);
      };

      eventSource.onerror = (error) => {
        console.error('SSE Error:', error);
        eventSource.close();
        setTimeout(connectSSE, 2000);
      };
    };

    connectSSE();

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [updateRoad]);

  return { road, setRoad };
}
export default useRoadStream;
