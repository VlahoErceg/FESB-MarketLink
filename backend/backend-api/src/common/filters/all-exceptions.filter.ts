import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

type ErrorResponse = {
  statusCode: number;
  timestamp: string;
  path: string;
  message: string | string[];
  error?: string;
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    
    if (response.headersSent) return;
    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const error = exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(
        `${request.method} ${request.url} failed: ${error.message}`,
        error.stack,
      );
    }

    const payload = this.getPayload(exception, statusCode);
    const body: ErrorResponse = {
      statusCode,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: payload.message,
      ...(payload.error ? { error: payload.error } : {}),
    };

    response.status(statusCode).json(body);
  }

  private getPayload(
    exception: unknown,
    statusCode: number,
  ): { message: string | string[]; error?: string } {
    if (!(exception instanceof HttpException)) {
      return { message: 'Internal server error' };
    }

    const exceptionResponse = exception.getResponse();
    if (typeof exceptionResponse === 'string') {
      return { message: exceptionResponse };
    }

    const response = exceptionResponse as Record<string, unknown>;
    const message = response.message;

    return {
      message:
        typeof message === 'string' ||
        (Array.isArray(message) && message.every((item) => typeof item === 'string'))
          ? message
          : exception.message,
      error:
        typeof response.error === 'string'
          ? response.error
          : this.getStatusName(statusCode),
    };
  }

  private getStatusName(statusCode: number): string | undefined {
    const name = HttpStatus[statusCode];
    return typeof name === 'string' ? name : undefined;
  }
}
