import type { Request, Response } from "express";
import { created, fail, ok } from "../../shared/http/response";
import * as service from "./code-configurations.service";
import type { CodeModule } from "../../shared/engines/code-generator";

export async function list(_req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = await service.listCodeConfigurations(companyId);
  ok(res, data);
}

export async function getByModule(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const mod = res.locals.validatedParams?.module as CodeModule;

  const data = await service.getCodeConfigurationByModule(companyId, mod);
  ok(res, data);
}

export async function preview(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const sampleOutput = await service.previewCodeConfiguration(companyId, data);
  ok(res, { sampleOutput });
}

export async function upsert(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const mod = res.locals.validatedParams?.module as CodeModule;

  const data = req.body;

  const result = await service.upsertCodeConfiguration(companyId, mod, data);
  if (result.created) {
    created(res, result.record);
  } else {
    ok(res, result.record);
  }
}

export async function bulkUpsert(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const data = req.body;

  const records = await service.bulkUpsertCodeConfigurations(companyId, data);
  ok(res, records);
}

export async function resetToDefault(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const mod = res.locals.validatedParams?.module as CodeModule;

  const data = await service.resetCodeConfiguration(companyId, mod);
  ok(res, data);
}

export async function setSequence(req: Request, res: Response) {
  const companyId = res.locals.companyId;
  const mod = res.locals.validatedParams?.module as CodeModule;

  const data = req.body;

  const seq = await service.setModuleSequence(companyId, mod, data.lastNumber);
  ok(res, seq);
}
