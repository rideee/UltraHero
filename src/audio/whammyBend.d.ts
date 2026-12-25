export class WhammyBend {
  constructor(rate: number);
  readonly idle: boolean;
  process(input: Float32Array[], output: Float32Array[], amount: number): void;
}
