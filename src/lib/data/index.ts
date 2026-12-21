import "server-only";
import { dbRepository } from "./db-repository";
import { mockRepository } from "./mock-repository";
import type { Repository } from "./repository";

/** DATA_SOURCE=postgres switches every page to the database. Default: mock. */
export const repo: Repository = process.env.DATA_SOURCE === "postgres" ? dbRepository : mockRepository;
