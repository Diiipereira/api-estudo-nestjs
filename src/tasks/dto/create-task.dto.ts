/*
 * DTO > Data Transfer Object (Objeto de transferência de dados)
 * Validar dados, transformar dado.
 * Se usa para representar quais dados e em que formatos uma determinada camada aceita e trabalha.
 */

import { IsNotEmpty, IsString, MinLength } from "class-validator";

export class CreateTaskDto {
  @IsString()
  @MinLength(5)
  @IsNotEmpty()
  readonly name: string;

  @IsString()
  @MinLength(5)
  @IsNotEmpty()
  readonly description: string;
}