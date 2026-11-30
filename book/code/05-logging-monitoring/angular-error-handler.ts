// angular-error-handler.ts (Angular). Not run in the book sandbox. Replace the default ErrorHandler, and add an HTTP interceptor.
import { ErrorHandler, Injectable, inject } from '@angular/core';
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { LoggerService } from './logger.service';              // the batched logger from this chapter, as an injectable service

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private logger = inject(LoggerService);
  handleError(error: unknown): void {                             // called for uncaught errors in templates, zone tasks and unhandled rejections
    const err = error instanceof Error ? error : new Error(String(error));
    this.logger.error(err.message, { stack: err.stack, route: location.pathname });
    console.error(error);                                         // keep the default console output while developing
  }
}

export const errorReportingInterceptor: HttpInterceptorFn = (req, next) => {
  const logger = inject(LoggerService);
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 0 || e.status >= 500) logger.error('http failure', { url: req.url, status: e.status, requestId: e.headers?.get('x-request-id') });   // 4xx is normal flow
    return throwError(() => e);                                   // report, then let the caller handle it
  }));
};

// In app.config.ts:
//   providers: [{ provide: ErrorHandler, useClass: GlobalErrorHandler }, provideHttpClient(withInterceptors([errorReportingInterceptor]))]
