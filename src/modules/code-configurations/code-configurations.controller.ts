import type { Request, Response } from "express";
import { parseBody } from "../../shared/validation/validate";
import { created, fail, ok } from "../../shared/http/response";
import {
  bulkCodeConfigSchema,
  codeConfigBodySchema,
  codeModuleSchema,
  setSequenceSchema,
} from "./code-configurations.schema";
import * as service from "./code-configurations.service";

function parseModuleParam(req: Request, res: Response) {
  const parsed = codeModuleSchema.safeParse(req.params.module);
  if (!parsed.success) {
    fail(res, 400, "Invalid module name");
    return null;
  }
  return parsed.data;
}

export async function list(_req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = await service.listCodeConfigurations(companyId);
  ok(res, data);
}

export async function getByModule(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const mod = parseModuleParam(req, res);
  if (!mod) return;

  const data = await service.getCodeConfigurationByModule(companyId, mod);
  ok(res, data);
}

export async function preview(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(codeConfigBodySchema, req.body, res);
  if (!data) return;

  const sampleOutput = await service.previewCodeConfiguration(companyId, data);
  ok(res, { sampleOutput });
}

export async function upsert(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const mod = parseModuleParam(req, res);
  if (!mod) return;

  const data = parseBody(codeConfigBodySchema, req.body, res);
  if (!data) return;

  const result = await service.upsertCodeConfiguration(companyId, mod, data);
  if (result.created) {
    created(res, result.record);
  } else {
    ok(res, result.record);
  }
}

export async function bulkUpsert(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const data = parseBody(bulkCodeConfigSchema, req.body, res);
  if (!data) return;

  const records = await service.bulkUpsertCodeConfigurations(companyId, data);
  ok(res, records);
}

export async function resetToDefault(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const mod = parseModuleParam(req, res);
  if (!mod) return;

  const data = await service.resetCodeConfiguration(companyId, mod);
  ok(res, data);
}

export async function setSequence(req: Request, res: Response) {
  const companyId = res.locals.companyId as string;
  const mod = parseModuleParam(req, res);
  if (!mod) return;

  const data = parseBody(setSequenceSchema, req.body, res);
  if (!data) return;

  const seq = await service.setModuleSequence(companyId, mod, data.lastNumber);
  ok(res, seq);
}
