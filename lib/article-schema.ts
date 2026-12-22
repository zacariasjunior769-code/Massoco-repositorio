import {z} from 'zod';
import {topics,covers} from './model.ts';
export const photoName=/^[a-f0-9-]{36}\.webp$/;
const clean=(max:number)=>z.string().trim().max(max);
export const schema=z.object({
  id:z.string().regex(/^(?:exemplo-[1-7]|[a-f0-9-]{36})$/),
  revision:z.number().int().nonnegative(),
  title:clean(190).min(1),author:clean(110),country:clean(90),topic:z.enum(topics),
  date:z.string().date(),
  summary:clean(500),body:clean(250000),demo:z.boolean(),featured:z.boolean(),
  cover:z.string().refine(c=>Object.hasOwn(covers,c)||photoName.test(c)),
  status:z.enum(["published","draft","deleted"])
}).refine(a=>a.demo===a.id.startsWith('exemplo-'))
  .refine(a=>a.status!=='published'||(a.author&&a.summary&&a.body))
