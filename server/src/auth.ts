import {
  Body, CanActivate, Controller, ExecutionContext, Get, HttpCode, HttpException, Injectable, Post, Res, SetMetadata, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IsString, MaxLength } from 'class-validator';
import type { Request, Response } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import { config } from './config.js';

const COOKIE = 'session';
const DAYS_30 = 30 * 86_400;
const COOKIE_OPTIONS = { httpOnly: true, sameSite: 'strict', secure: config.secureCookie, path: '/' } as const;

export const Public = () => SetMetadata('public', true);

/** Compares two secrets without leaking, through timing, how much of a guess was right. */
export function sameSecret(a: string, b: string) {
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** Runs on every route, so a new endpoint is private unless it is marked @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>('public', [context.getHandler(), context.getClass()])) return true;
    const request = context.switchToHttp().getRequest<Request>();
    try {
      await this.jwt.verifyAsync(request.cookies?.[COOKIE]);
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}

class LoginDto {
  @IsString() @MaxLength(200) password: string;
}

@Controller('auth')
export class AuthController {
  private failures: number[] = [];
  constructor(private jwt: JwtService) {}

  @Public() @Post('login') @HttpCode(204)
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) res: Response) {
    this.failures = this.failures.filter((t) => t > Date.now() - 15 * 60_000);
    if (this.failures.length >= 10) throw new HttpException('Too many attempts. Try again in 15 minutes.', 429);
    if (!sameSecret(body.password, config.appPassword)) {
      this.failures.push(Date.now());
      throw new UnauthorizedException('Wrong password');
    }
    res.cookie(COOKIE, await this.jwt.signAsync({ sub: 'owner' }), { ...COOKIE_OPTIONS, maxAge: DAYS_30 * 1000 });
  }

  @Public() @Post('logout') @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE, COOKIE_OPTIONS);
  }

  @Get('me')
  me() {
    return { ok: true };
  }
}
