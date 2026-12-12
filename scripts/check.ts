#!/usr/bin/env bun
/// <reference types="bun" />
/// <reference types="node" />
/**
 * check - fails (exit 1) when the item under api/ breaks its contract or a budget, or when README.md is not the one complete
 * documentation of this repo: `bun scripts/check.ts`. Offline, writes nothing, works from any folder. Entry only: the check is
 * the pinned core (data-repo-core/check). The same file in every data repo, never edited
 */
import { join } from 'node:path';
import { checkMain } from 'data-repo-core/check';
import { ITEM } from './item';

if (require.main === module) checkMain(join(__dirname, '..'), ITEM);
