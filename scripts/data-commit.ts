#!/usr/bin/env bun
/// <reference types="bun" />
/// <reference types="node" />
/**
 * data-commit - checks this data repo, then commits and pushes its data: `bun scripts/data-commit.ts api` (options --no-push,
 * --skip-ci, --final; no change -> no commit; a row of 10 or more data commits is squashed). Works from any folder. Entry only:
 * the check and the commit are the pinned core (data-repo-core/commit). The same file in every data repo, never edited
 */
import { join } from 'node:path';
import { commitMain } from 'data-repo-core/commit';
import { ITEM } from './item';

if (require.main === module) commitMain(join(__dirname, '..'), ITEM);
