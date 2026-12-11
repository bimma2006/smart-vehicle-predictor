import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const getCurrentUserId = () => {
  const userId = auth.currentUser?.uid;
  if (!userId) {
    throw new Error('You must be signed in to access vehicle logs.');
  }
  return userId;
};

export async function addVehicle(vehicleData) {
  const payload = {
    userId: vehicleData.userId,
    make: vehicleData.make.trim(),
    model: vehicleData.model.trim(),
    year: Number(vehicleData.year),
    currentMileage: Number(vehicleData.currentMileage),
    fuelType: vehicleData.fuelType || 'Petrol',
    oilChangeInterval: Number(vehicleData.oilChangeInterval) || 5000,
    tireRotationInterval: Number(vehicleData.tireRotationInterval) || 10000,
    photoUrl: (vehicleData.photoUrl || '').trim(),
    createdAt: new Date().toISOString(),
  };

  const docRef = await addDoc(collection(db, 'vehicles'), payload);
  return { id: docRef.id, ...payload };
}

export async function getUserVehicles(userId) {
  const q = query(collection(db, 'vehicles'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function updateVehicleMileage(vehicleId, newMileage) {
  const vehicleRef = doc(db, 'vehicles', vehicleId);
  await updateDoc(vehicleRef, {
    currentMileage: Number(newMileage),
  });
}

export async function addFuelLog(logData, currentVehicleMileage = 0) {
  const odometer = Number(logData.odometerReading);
  const payload = {
    vehicleId: logData.vehicleId,
    userId: logData.userId,
    date: logData.date || new Date().toISOString().split('T')[0],
    odometerReading: odometer,
    liters: Number(logData.liters),
    cost: Number(logData.cost),
    createdAt: new Date().toISOString(),
  };

  const docRef = await addDoc(collection(db, 'fuelLogs'), payload);

  if (odometer > Number(currentVehicleMileage || 0)) {
    await updateVehicleMileage(logData.vehicleId, odometer);
  }

  return { id: docRef.id, ...payload };
}

export async function getVehicleFuelLogs(vehicleId) {
  const q = query(
    collection(db, 'fuelLogs'),
    where('vehicleId', '==', vehicleId),
    where('userId', '==', getCurrentUserId())
  );
  const snapshot = await getDocs(q);
  const logs = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  return logs.sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function addMaintenanceLog(logData, currentVehicleMileage = 0) {
  const odometer = Number(logData.odometerReading);
  const payload = {
    vehicleId: logData.vehicleId,
    userId: logData.userId,
    date: logData.date || new Date().toISOString().split('T')[0],
    serviceType: logData.serviceType.trim(),
    odometerReading: odometer,
    cost: Number(logData.cost),
    notes: (logData.notes || '').trim(),
    createdAt: new Date().toISOString(),
  };

  const docRef = await addDoc(collection(db, 'maintenanceLogs'), payload);

  if (odometer > Number(currentVehicleMileage || 0)) {
    await updateVehicleMileage(logData.vehicleId, odometer);
  }

  return { id: docRef.id, ...payload };
}

export async function getVehicleMaintenanceLogs(vehicleId) {
  const q = query(
    collection(db, 'maintenanceLogs'),
    where('vehicleId', '==', vehicleId),
    where('userId', '==', getCurrentUserId())
  );
  const snapshot = await getDocs(q);
  const logs = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  return logs.sort((a, b) => new Date(b.date) - new Date(a.date));
}
