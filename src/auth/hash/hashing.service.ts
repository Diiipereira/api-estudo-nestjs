// Uma classe abastrata para servir apenas como um TIPO

export abstract class HashingServiceProtocol {
  abstract hash(password: string): Promise<string>;

  abstract compare(password: string, passwordHash: string): Promise<boolean>
}