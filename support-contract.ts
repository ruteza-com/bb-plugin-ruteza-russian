import {z} from 'zod';
const state=z.object({nextAt:z.number(),opened:z.boolean(),selfConfirmedAt:z.number()});
export const supportContract={
 supportState:{input:z.object({}),output:state},
 supportSnooze:{input:z.object({days:z.union([z.literal(1),z.literal(30)])}),output:state},
 supportOpened:{input:z.object({}),output:state},
 supportConfirm:{input:z.object({}),output:state},
};
export type SupportState=z.infer<typeof state>;
