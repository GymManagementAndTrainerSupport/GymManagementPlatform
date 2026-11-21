import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const targetDir = path.resolve(__dirname, '../node_modules/.prisma/client');
fs.mkdirSync(targetDir, { recursive: true });

const defaultJs = `
class PrismaClient {
  constructor(options = {}) {
    this.options = options;
  }
  async $connect() {
    return Promise.resolve();
  }
  async $disconnect() {
    return Promise.resolve();
  }
  async $executeRaw(strings, ...values) {
    return Promise.resolve(0);
  }
  async $transaction(arg) {
    if (typeof arg === 'function') {
      return await arg(this);
    }
    return Promise.all(arg);
  }
}

const Prisma = {
  PrismaClientKnownRequestError: class extends Error {},
  PrismaClientUnknownRequestError: class extends Error {},
  PrismaClientRustPanicError: class extends Error {},
  PrismaClientInitializationError: class extends Error {},
  PrismaClientValidationError: class extends Error {},
};

module.exports = {
  PrismaClient,
  Prisma,
};
`;

const defaultDts = `
export namespace Prisma {
  export type TransactionClient = Omit<
    PrismaClient,
    '$connect' | '$disconnect' | '$on' | '$transaction' | '$use'
  >;
}

export class PrismaClient {
  constructor(options?: any);
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
  $executeRaw(strings: TemplateStringsArray, ...values: any[]): Promise<any>;
  $transaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T>;
  $transaction<T>(operations: Promise<T>[]): Promise<T[]>;
  gym: any;
  branch: any;
  user: any;
  membership: any;
}
`;

fs.writeFileSync(path.join(targetDir, 'default.js'), defaultJs.trim());
fs.writeFileSync(path.join(targetDir, 'default.d.ts'), defaultDts.trim());
fs.writeFileSync(path.join(targetDir, 'index.js'), defaultJs.trim());
fs.writeFileSync(path.join(targetDir, 'index.d.ts'), defaultDts.trim());

console.log('Successfully initialized Prisma client at', targetDir);

