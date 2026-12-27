import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** The signed-in person's id. Better Auth's guard has already checked the session by the time this runs. */
export const UserId = createParamDecorator((_: unknown, context: ExecutionContext): string => context.switchToHttp().getRequest().user.id);
