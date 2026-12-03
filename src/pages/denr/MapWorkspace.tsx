import { useState } from 'react';
import { MapCanvas } from '@/components/map/MapCanvas';
import { WeightsButton, WeightsDrawer } from '@/components/denr/WeightsDrawer';

export default function MapWorkspace() {
  const [weightsOpen, setWeightsOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <MapCanvas mode="denr" className="fullbleed" />
      <div className="map-hud hud-br" style={{ zIndex: 580 }}>
        <WeightsButton onOpen={() => setWeightsOpen(true)} />
      </div>
      <WeightsDrawer open={weightsOpen} onClose={() => setWeightsOpen(false)} />
    </div>
  );
}
