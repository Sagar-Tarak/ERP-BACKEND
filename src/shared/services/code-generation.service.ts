import {
  formatCode,
  generateBatchCodes,
  generateNextCode,
  getEffectiveCodeConfig,
  previewNextCode,
  type CodeFormatOptions,
  type CodeModule,
  type DbExecutor,
} from "../engines/code-generator";

/**
 * Shared Code Generation Service used across all Master & Purchase Create APIs.
 * All codes are strictly auto-generated based on company code configuration.
 */
export class CodeGenerationService {
  /**
   * Atomically generates the next formatted code for a module.
   * Pass `{ executor: tx }` when inside a DB transaction.
   */
  next(
    companyId: string,
    module: CodeModule,
    opts?: { date?: Date; executor?: DbExecutor },
  ) {
    return generateNextCode(companyId, module, opts);
  }

  /**
   * Atomically reserves `count` sequential codes (for bulk imports / batch creates).
   */
  nextBatch(
    companyId: string,
    module: CodeModule,
    count: number,
    opts?: { date?: Date; executor?: DbExecutor },
  ) {
    return generateBatchCodes(companyId, module, count, opts);
  }

  /**
   * Read-only preview of what the next code will look like.
   */
  preview(
    companyId: string,
    module: CodeModule,
    opts?: { date?: Date; executor?: DbExecutor },
  ) {
    return previewNextCode(companyId, module, opts);
  }

  getEffectiveConfig(
    companyId: string,
    module: CodeModule,
    executor?: DbExecutor,
  ) {
    return getEffectiveCodeConfig(companyId, module, executor);
  }

  format(opts: CodeFormatOptions) {
    return formatCode(opts);
  }
}

export const codeGenerationService = new CodeGenerationService();
