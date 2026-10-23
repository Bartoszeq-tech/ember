export abstract class DomainError extends Error {
  abstract readonly kind: "not_found" | "conflict" | "invalid" | "unauthorized" | "forbidden";

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  readonly kind = "not_found";

  constructor(resource: string) {
    super(`${resource} not found`);
  }
}

export class ConflictError extends DomainError {
  readonly kind = "conflict";
}

export class InvalidOperationError extends DomainError {
  readonly kind = "invalid";
}

export class UnauthorizedError extends DomainError {
  readonly kind = "unauthorized";

  constructor(message = "Not signed in") {
    super(message);
  }
}

export class ForbiddenError extends DomainError {
  readonly kind = "forbidden";
}
