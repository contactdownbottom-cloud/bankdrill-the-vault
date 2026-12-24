import * as THREE from 'three';

export const SECURITY_ZONE = new THREE.Vector3(-12, -10, -40);
export const VAULT_ZONE = new THREE.Vector3(0, -10, -58);
export const SECURITY_CONSOLE = new THREE.Vector3(-12, -10, -40);
export const VAULT_TERMINAL = new THREE.Vector3(0, -10, -52);

export class SecurityObjectives {
  securitySecured = false;
  vaultSecured = false;
  securityHold = 0;
  vaultHold = 0;

  reset(): void {
    this.securitySecured = false;
    this.vaultSecured = false;
    this.securityHold = 0;
    this.vaultHold = 0;
  }

  get hqSecured(): boolean {
    return this.securitySecured && this.vaultSecured;
  }

  nearSecurity(pos: THREE.Vector3): boolean {
    return pos.distanceTo(SECURITY_CONSOLE) < 2.6 && Math.abs(pos.y + 10) < 2.2;
  }

  nearVault(pos: THREE.Vector3): boolean {
    return pos.distanceTo(VAULT_TERMINAL) < 2.8 && Math.abs(pos.y + 10) < 2.2;
  }

  inSecurityArea(pos: THREE.Vector3): boolean {
    return pos.y < -6 && pos.x < -6 && pos.z > -48 && pos.z < -32;
  }

  inVault(pos: THREE.Vector3): boolean {
    return pos.y < -6 && pos.z < -48 && pos.z > -90;
  }

  trySecureSecurity(threatsClear: boolean): boolean {
    if (this.securitySecured || !threatsClear) return false;
    this.securitySecured = true;
    return true;
  }

  trySecureVault(threatsClear: boolean): boolean {
    if (this.vaultSecured || !threatsClear) return false;
    this.vaultSecured = true;
    return true;
  }
}
