import { z } from 'zod';

export const mergeCardSchema = z.object({ intoId: z.uuid() });
export type MergeCard = z.infer<typeof mergeCardSchema>;
