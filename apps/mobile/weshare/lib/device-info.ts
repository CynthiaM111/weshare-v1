import * as Device from 'expo-device';

import { classifyDeviceTier, type DeviceTier } from './device-tier';

export type DeviceContext = {
  os: string | null;
  os_version: string | null;
  brand: string | null;
  model: string | null;
  tier: DeviceTier;
};

let cached: DeviceContext | null = null;

export function getDeviceContext(): DeviceContext {
  if (cached) return cached;
  const os = Device.osName ?? null;
  const osVersion = Device.osVersion ?? null;
  const brand = Device.brand ?? null;
  const model = Device.modelName ?? null;
  const tier = classifyDeviceTier({
    os,
    osVersion,
    brand,
    model,
    totalMemoryBytes: Device.totalMemory ?? null,
    deviceYearClass: Device.deviceYearClass ?? null,
  });
  cached = { os, os_version: osVersion, brand, model, tier };
  return cached;
}
