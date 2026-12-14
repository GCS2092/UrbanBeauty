import { useParams } from 'react-router-dom';
import Track from '../shop/Track';
import RequestTracking from './RequestTracking';

// /suivi/:orderNumber → demande (DEM-...) ou commande classique
export default function TrackSwitch() {
  const { orderNumber } = useParams();
  if (/^DEM-/i.test(orderNumber || '')) return <RequestTracking />;
  return <Track />;
}