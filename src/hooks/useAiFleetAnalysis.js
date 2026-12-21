import { useEffect, useState } from 'react';
import { getAiFleetAnalysis } from '../services/aiService';
import { fleetAnalysisSummary } from '../utils/analysisSourceCopy';

const initialAnalysis = {
  provider: 'pending',
  model: 'pending',
  generatedAt: null,
  summary: 'OwnerFleet is preparing an operating assessment from local fleet rules.',
  alerts: [],
  recommendations: [],
};

export default function useAiFleetAnalysis({ fleet, realSyncStatus, enabled = true }) {
  const [analysis, setAnalysis] = useState(initialAnalysis);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (!enabled) return;
      if (!fleet || fleet.length === 0) return;

      setIsAnalyzing(true);

      try {
        const nextAnalysis = await getAiFleetAnalysis({
          fleet,
          context: {
            realSyncStatus,
            realVehicleCount: fleet.filter((vehicle) => vehicle.isReal).length,
            simulationVehicleCount: fleet.filter((vehicle) => !vehicle.isReal).length,
          },
        });

        setAnalysis({
          ...nextAnalysis,
          summary: fleetAnalysisSummary(
            nextAnalysis?.summary,
            'OwnerFleet is preparing an operating assessment from local fleet rules.',
          ),
        });
      } catch (error) {
        setAnalysis((current) => ({
          ...current,
          provider: 'unavailable',
          summary: fleetAnalysisSummary(error.message, 'Fleet analysis is unavailable.'),
        }));
      } finally {
        setIsAnalyzing(false);
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [enabled, fleet, realSyncStatus]);

  return {
    analysis,
    isAnalyzing,
  };
}
