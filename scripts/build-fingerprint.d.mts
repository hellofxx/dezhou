export const BUILD_FINGERPRINT_FILE: string;

export interface BuildFingerprint {
  version: number;
  inputs: string;
  outputs: string;
}

export function fingerprintBuildInputs(root: string): string;
export function fingerprintBuildOutputs(dist: string): string;
export function writeBuildFingerprint(root: string, dist: string): BuildFingerprint;
export function validateBuildFingerprint(root: string, dist: string): BuildFingerprint;
