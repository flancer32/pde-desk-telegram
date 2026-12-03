import Authorization from '../../web/app/authorization.mjs';
import Connect from '../../web/app/connect.mjs';
import * as CodeDelivery from '../../web/app/CodeDelivery.mjs';
import * as diagnostics from '../../web/app/diagnostics.mjs';
import {TelegramClient} from '@mtcute/web';

export const authorize = Authorization({
    isSupportedDeliveryType: CodeDelivery.isSupportedDeliveryType,
    safeErrorSummary: diagnostics.safeErrorSummary,
});
export const connect = Connect({
    authorize,
    createAttemptId: diagnostics.createAttemptId,
    createDiagnostic: diagnostics.createDiagnostic,
    safeCode: diagnostics.safeCode,
    safeErrorSummary: diagnostics.safeErrorSummary,
    telegramClientProvider:{resolve:async()=>TelegramClient},
});
