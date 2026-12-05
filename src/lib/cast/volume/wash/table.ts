/**
 * @file `WASH_STYLE`, the wash painter's table: one row of paint style per
 * element row of the volume.
 */

import { aeroform } from './rows/aeroform.js';
import { crystal } from './rows/crystal.js';
import { earth } from './rows/earth.js';
import { fire } from './rows/fire.js';
import { inert } from './rows/inert.js';
import { light } from './rows/light.js';
import { water } from './rows/water.js';
import { wind } from './rows/wind.js';
import type { VolumeElement } from '../elements.js';
import type { WashStyle } from './style.js';

export const WASH_STYLE: Record<VolumeElement, WashStyle> = {
	fire,
	water,
	wind,
	earth,
	light,
	crystal,
	aeroform,
	inert
};
