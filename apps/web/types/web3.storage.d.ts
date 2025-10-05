// apps/web/types/web3.storage.d.ts
declare module 'web3.storage' {
  export class Web3Storage {
    constructor(opts: { token: string });
    put(
      files: any[],
      opts?: { wrapWithDirectory?: boolean; name?: string }
    ): Promise<string>;
  }
  // ไม่จำเป็นต้องดึง File จากแพ็กเกจ — ใช้ File ของ browser/Node ได้
  // export class File extends globalThis.File {}
}
