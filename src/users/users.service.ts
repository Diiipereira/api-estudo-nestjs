import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { HashingServiceProtocol } from 'src/auth/hash/hashing.service';
import { PayloadTokenDto } from 'src/auth/dto/payload-token.dto';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private readonly hashingService: HashingServiceProtocol
  ) { }

  async findOne(id: number) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        Task: true
      }
    })

    if (user) return user;

    throw new HttpException('Usuário não encontrado', HttpStatus.BAD_REQUEST)
  }

  async create(createUserDto: CreateUserDto) {
    try {

      const passwordHash = await this.hashingService.hash(createUserDto.password)
      const user = await this.prisma.user.create({
        data: {
          name: createUserDto.name,
          email: createUserDto.email,
          passwordHash: passwordHash
        },
        select: {
          id: true,
          name: true,
          email: true,
        }
      })

      return user;

    } catch (err) {
      console.log(err)
      throw new HttpException('Falha ao cadastrar o usuário', HttpStatus.BAD_REQUEST)
    }
  }

  async update(id: number, updateUserDto: UpdateUserDto, tokenPayload: PayloadTokenDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: id
      }
    })
    if (!user) {
      throw new HttpException("Usuário não existe", HttpStatus.NOT_FOUND)
    }

    if (user.id !== tokenPayload.sub) {
      throw new HttpException("Acesso Negado", HttpStatus.NOT_FOUND)
    }

    const dataUser: { name?: string, passwordHash?: string } = {
      name: updateUserDto.name ? updateUserDto.name : user.name,
    }

    if (updateUserDto?.password) {
      const passwordHash = await this.hashingService.hash(updateUserDto?.password)
      dataUser['passwordHash'] = passwordHash
    }

    try {
      const updateUser = await this.prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          name: dataUser.name,
          passwordHash: dataUser?.passwordHash ? dataUser?.passwordHash : user.passwordHash
        },
        select: {
          id: true,
          name: true,
          email: true,
        }
      })
      return updateUser;
    } catch (err) {
      throw new HttpException("Falha ao atualizar usuário", HttpStatus.BAD_REQUEST)
    }
  }

  async delete(id: number, tokenPayload: PayloadTokenDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: id,
      }
    })
    if (!user) {
      throw new HttpException("Usuário não existe", HttpStatus.NOT_FOUND)
    }

    if (user.id !== tokenPayload.sub) {
      throw new HttpException("Acesso negado.", HttpStatus.NOT_FOUND)
    }

    try {
      await this.prisma.user.delete({
        where: {
          id: user.id
        }
      })

      return {
        message: "Usuário foi deletado com sucesso!"
      }

    } catch (err) {
      throw new HttpException("Falha ao deletar usuário", HttpStatus.BAD_REQUEST)
    }
  }

  async uploadAvatarImage(tokenPayload: PayloadTokenDto, file: Express.Multer.File) {
    try {
      // const mimeType = file.mimetype;
      const fileExtension = path.extname(file.originalname).toLowerCase().substring(1)
      const fileName = `${tokenPayload.sub}.${fileExtension}`
      const fileLocale = path.resolve(process.cwd(), 'files', fileName)

      await fs.writeFile(fileLocale, file.buffer)

      const user = await this.prisma.user.findFirst({
        where: {
          id: tokenPayload.sub
        }
      })

      if (!user) {
        throw new BadRequestException('Falha ao atualizar o avatar do usuário');
      }

      const updatedUser = await this.prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          avatar: fileName
        },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true
        }
      })

      return updatedUser;
    } catch (err) {
      console.log(err)
      throw new BadRequestException('Falha ao atualizar o avatar do usuário')
    }
  }
}
