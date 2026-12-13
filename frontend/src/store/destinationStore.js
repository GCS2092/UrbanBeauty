import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Destination choisie par le client (valeur de utils/destinations.js, ex. 'SENEGAL').
// Partagee entre le panier et le checkout.
const useDestinationStore = create(
  persist(
    (set) => ({
      destination: null,
      setDestination: (destination) => set({ destination }),
      clearDestination: () => set({ destination: null }),
    }),
    { name: 'urban-destination' }
  )
);

export default useDestinationStore;