import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma/prisma.service';
import jwtConfig from './config/jwt.config';
import { SignInDto } from './dto/signin.dto';
import { HashingServiceProtocol } from './hash/hashing.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private readonly hashingService: HashingServiceProtocol,

    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
    private readonly jwtService: JwtService
  ) { }

  async authenticate(signInDto: SignInDto) {

    const user = await this.prisma.user.findFirst({
      where: {
        email: signInDto.email,
        active: true
      }
    })

    if (!user) {
      throw new UnauthorizedException('Falha ao autenticar usuário')
    }

    // Validar a senha
    const passwordIsValid = await this.hashingService.compare(signInDto.password, user.passwordHash)

    if (!passwordIsValid) {
      throw new UnauthorizedException('Senha e/ou Usuário incorretos');
    }

    const token = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
      },
      {
        secret: this.jwtConfiguration.secret,
        expiresIn: this.jwtConfiguration.jwtTtl,
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer
      }
    )

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      token: token
    }
  }
}
