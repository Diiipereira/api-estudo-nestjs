import { HttpException, HttpStatus, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { PayloadTokenDto } from 'src/auth/dto/payload-token.dto';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) { }

  async findAll(paginationDto: PaginationDto) {
    const { limit = 10, offset = 0 } = paginationDto;

    const allTasks = await this.prisma.task.findMany({
      take: limit,
      skip: offset,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return allTasks;
  }

  async findOne(id: number) {
    const task = await this.prisma.task.findFirst({
      where: {
        id: id,
      },
    });

    if (task?.name) return task;

    throw new HttpException('Tarefa não encontrada', HttpStatus.NOT_FOUND);
  }

  async create(createTaskDto: CreateTaskDto, tokenPayload: PayloadTokenDto) {
    try {
      const newTask = await this.prisma.task.create({
        data: {
          name: createTaskDto.name,
          description: createTaskDto.description,
          completed: false,
          userId: tokenPayload.sub
        },
      });
      return newTask;
    } catch (err) {
      throw new HttpException('Falha ao cadastrar tarefa', HttpStatus.BAD_REQUEST);
    }
  }

  async update(id: number, updateTaskDto: UpdateTaskDto, tokenPayload: PayloadTokenDto) {
    const findTask = await this.prisma.task.findFirst({
      where: {
        id: id,
      },
    });

    if (!findTask) {
      throw new NotFoundException('Esta tarefa não existe.')
    }

    if (findTask.userId !== tokenPayload.sub) {
      throw new UnauthorizedException('Você não pode atualizar esta tarefa.')
    }

    try {
      const task = await this.prisma.task.update({
        where: {
          id: findTask.id,
        },
        data: {
          name: updateTaskDto?.name ? updateTaskDto?.name : findTask.name,
          description: updateTaskDto?.description ? updateTaskDto?.description : findTask.description,
          completed: updateTaskDto?.completed ? updateTaskDto?.completed : findTask.completed,
        }
      });
      return task;
    } catch (err) {
      console.log(err)
      throw new HttpException('Falha ao atualizar essa tarefa', HttpStatus.BAD_REQUEST);
    }
  }

  async delete(id: number, tokenPayload: PayloadTokenDto) {
    const findTask = await this.prisma.task.findFirst({
      where: {
        id: id,
      },
    });

    if (!findTask) {
      throw new NotFoundException('Esta tarefa não existe.')
    }

    if (findTask.userId !== tokenPayload.sub) {
      throw new UnauthorizedException('Você não pode excluir esta tarefa.')
    }

    try {
      await this.prisma.task.delete({
        where: {
          id: findTask.id,
        },
      });
      return {
        message: 'Tarefa deletada com sucesso!',
      };
    } catch (err) {
      throw new HttpException('falha ao deletar essa tarefa', HttpStatus.BAD_REQUEST);
    }
  }
}
