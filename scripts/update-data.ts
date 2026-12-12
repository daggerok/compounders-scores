#!/usr/bin/env bun
/// <reference types="bun" />
/// <reference types="node" />
/**
 * update-data - builds the one heavy item of this data repo into api/ (pattern data-repo): `bun scripts/update-data.ts`,
 * DATA_INPUTS=auto|local|remote. Works from any folder: the repo is the one this file lies in. Entry only: the runner is the
 * pinned core (data-repo-core/update-data), what the item is lives in ./item. The same file in every data repo, never edited
 */
import { join } from 'node:path';
import { updateMain, type Processor } from 'data-repo-core/update-data';
import { build, ITEM } from './item';

/** The item of this repo */
export const PROCESSOR: Processor = { dataset: ITEM, build };

if (require.main === module) updateMain(PROCESSOR, join(__dirname, '..')).catch((err: unknown) => { console.error(err); process.exitCode = 1; });
