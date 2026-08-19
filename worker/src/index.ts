import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { validateEnv, Env } from './env';
import { globalErrorHandler, notFoundHandler } from './utils/errors';
import healthRouter from './routes/health';
import authRouter from './routes/auth';
import schoolsRouter from './routes/schools';
import classesRouter from './routes/classes';
import attendanceRouter from './routes/attendance';
import behaviorRouter from './routes/behavior';
import filesRouter from './routes/files';
import assignmentsRouter from './routes/assignments';
import examsRouter from './routes/exams';
import messagesRouter from './routes/messages';
import reportsRouter from './routes/reports';
import aiRouter from './routes/ai';
import notificationsRouter from './routes/notifications';
import announcementsRouter from './routes/announcements';
import questionsRouter from './routes/questions';
import parentRouter from './routes/parent';
import tasksRouter from './routes/tasks';
import consentRouter from './routes/consent';
import proctoringRouter from './routes/proctoring';
import nutritionRouter from './routes/nutrition';
import catchupRouter from './routes/catchup';
import revisionRouter from './routes/revision';
import parentAiRouter from './routes/parent-ai';
import platformRouter from './routes/platform';
import leaveRequestsRouter from './routes/leave-requests';
import smsRouter from './routes/sms';
import robotRouter from './routes/robot';
import { getDb, dbQuery } from './database/db';
import { SmsService } from './sms/sms-service';
import { callGemini } from './ai/gemini';

export const app = new Hono<{ Bindings: Env }>();

// 0. Request-scoped database pool middleware for Cloudflare Workers IO safety
app.use('*', async (c, next) => {
  const requestEnv = Object.create(c.env);
  requestEnv._request_pool = null;
  c.env = requestEnv;

  try {
    await next();
  } finally {
    if (requestEnv._request_pool) {
      try {
        await requestEnv._request_pool.end();
      } catch {
        // Ignore pool close error on request end
      }
    }
  }
});

// 1. Request ID generator middleware
app.use('*', async (c, next) => {
  const requestId = c.req.header('x-request-id') || c.req.header('cf-ray') || crypto.randomUUID();
  c.set('requestId' as any, requestId);
  await next();
  c.header('x-request-id', requestId);
});

// 2. Env validation middleware
app.use('*', async (c, next) => {
  try {
    validateEnv(c.env);
  } catch (err: any) {
    return c.json({
      success: false,
      error: {
        code: 'ENV_VALIDATION_FAILED',
        message: err.message,
      }
    }, 500);
  }
  await next();
});

// 2. CORS setup for local cross-origin support (Vite local proxy fallback)
app.use('/api/*', cors({
  origin: (origin) => {
    // Allow localhost during dev
    if (origin.startsWith('http://localhost:')) {
      return origin;
    }
    return '';
  },
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
}));

// 3. Register route modules
app.route('/api/v1/health', healthRouter);
app.route('/api/v1/auth', authRouter);
app.route('/api/v1/schools', schoolsRouter);
app.route('/api/v1/classes', classesRouter);
app.route('/api/v1/attendance', attendanceRouter);
app.route('/api/v1/leave-requests', leaveRequestsRouter);
app.route('/api/v1/behavior', behaviorRouter);
app.route('/api/v1/files', filesRouter);
app.route('/api/v1/assignments', assignmentsRouter);
app.route('/api/v1/exams', examsRouter);
app.route('/api/v1/messages', messagesRouter);
app.route('/api/v1/reports', reportsRouter);
app.route('/api/v1/ai', aiRouter);
app.route('/api/v1/notifications', notificationsRouter);
app.route('/api/v1/announcements', announcementsRouter);
app.route('/api/v1/questions', questionsRouter);
app.route('/api/v1/parent', parentRouter);
app.route('/api/v1/tasks', tasksRouter);
app.route('/api/v1/consent', consentRouter);
app.route('/api/v1/proctoring', proctoringRouter);
app.route('/api/v1/nutrition', nutritionRouter);
app.route('/api/v1/catchup', catchupRouter);
app.route('/api/v1/revision', revisionRouter);
app.route('/api/v1/parent-ai', parentAiRouter);
app.route('/api/v1/platform', platformRouter);
app.route('/api/v1/sms', smsRouter);
app.route('/api/v1/robot', robotRouter);

// 4. Fallback handlers
app.onError(globalErrorHandler);
app.notFound(notFoundHandler);

// 5. Cloudflare Workers export format for fetch, cron triggers and queues
export default {
  fetch: app.fetch,

  /**
   * Cloudflare Cron Trigger handler
   */
  async scheduled(event: ScheduledEvent, env: any, ctx: ExecutionContext): Promise<void> {
    console.log(`⏰ Cron Trigger fired at ${new Date().toISOString()} for schedule: ${event.cron}`);
    
    try {
      const validatedEnv = validateEnv(env);
      
      // Cron business logic goes here:
      if (event.cron === '*/15 * * * *') {
        console.log('Running 15-minute scheduled tasks (e.g. queue check)...');
      } else if (event.cron === '0 0 * * *') {
        console.log('Running daily cleanups & reminders...');
      }
    } catch (err) {
      console.error('❌ Error executing scheduled job:', err);
    }
  },

  /**
   * Cloudflare Queue Consumer handler
   */
  async queue(batch: MessageBatch<any>, env: any, ctx: ExecutionContext): Promise<void> {
    console.log(`📥 Cloudflare Queue received batch of ${batch.messages.length} messages`);
    
    try {
      const validatedEnv = validateEnv(env);
      
      for (const message of batch.messages) {
        console.log(`Processing queue message ID: ${message.id}, Type: ${message.body?.type}`);
        const body = message.body || {};
        const pool = getDb(validatedEnv);

        if (body.type === 'SMS_SEND') {
          const smsService = new SmsService(validatedEnv);
          await smsService.sendSms(pool, body.payload);
        } else if (body.type === 'AI_JOB') {
          const { jobId, jobType, payload } = body.payload;
          try {
            // 1. Check if job was cancelled/failed before execution
            const jobRows = await dbQuery<any[]>(pool, 'SELECT status FROM ai_jobs WHERE id = ?', [jobId]);
            if (jobRows.length === 0) {
              console.log(`[Queue] Job ${jobId} not found. Skipping.`);
              message.ack();
              continue;
            }
            if (jobRows[0].status === 'failed') {
              console.log(`[Queue] Job ${jobId} was already cancelled/failed. Skipping Gemini execution.`);
              message.ack();
              continue;
            }

            // Update status to processing
            await dbQuery(pool, 'UPDATE ai_jobs SET status = "processing" WHERE id = ?', [jobId]);

            let prompt = '';
            let sysInstruction = '';
            let jsonMode = true;

            if (jobType === 'question_generation') {
              const { subject, topic, difficulty, quantity, type, fileId, notes } = payload;
              
              let fileContext = '';
              if (fileId) {
                const fileRows = await dbQuery<any[]>(pool, 'SELECT r2_key, mime_type FROM files WHERE id = ?', [fileId]);
                if (fileRows.length > 0) {
                  const { r2_key: r2Key, mime_type: mimeType } = fileRows[0];
                  try {
                    const object = await validatedEnv.PRIVATE_BUCKET.get(r2Key);
                    if (object) {
                      const arrayBuffer = await object.arrayBuffer();
                      if (mimeType.startsWith('text/') || r2Key.endsWith('.txt')) {
                        fileContext = new TextDecoder().decode(arrayBuffer);
                      } else {
                        fileContext = `[Tài liệu đính kèm: ${r2Key} (${arrayBuffer.byteLength} bytes)]`;
                      }
                    }
                  } catch (e: any) {
                    console.error('Failed to read file from R2:', e.message);
                  }
                }
              }

              prompt = `Hãy soạn bộ câu hỏi học tập bám sát yêu cầu sau:
  - Môn học: ${subject}
  - Chủ đề: ${topic}
  - Độ khó: ${difficulty}
  - Số lượng câu hỏi: ${quantity}
  - Thể loại: ${type === 'mcq_single' ? 'Trắc nghiệm 4 lựa chọn (chỉ 1 đáp án đúng)' : 'Tự luận viết'}
  ${fileContext ? `\n- Tài liệu tham khảo đính kèm:\n"""\n${fileContext}\n"""\n` : ''}
  ${notes ? `\n- Yêu cầu đặc biệt/Ghi chú của giáo viên: "${notes}"\n` : ''}
  
  Đầu ra PHẢI là một mảng JSON các câu hỏi. Mỗi câu hỏi phải tuân thủ schema JSON sau:
  {
    "content": "Nội dung câu hỏi...",
    "difficulty": "${difficulty}",
    "explanation": "Giải thích chi tiết tại sao đáp án đúng...",
    "options": [ // Chỉ bắt buộc đối với câu trắc nghiệm (mcq_single)
      { "content": "Nội dung lựa chọn A", "isCorrect": true },
      { "content": "Nội dung lựa chọn B", "isCorrect": false },
      { "content": "Nội dung lựa chọn C", "isCorrect": false },
      { "content": "Nội dung lựa chọn D", "isCorrect": false }
    ]
  }`;
              sysInstruction = 'Bạn là một chuyên gia khảo thí biên soạn đề thi giàu kinh nghiệm sư phạm tại Việt Nam. Bạn chỉ trả về mảng JSON hợp lệ chứa các câu hỏi học tập, không viết thêm lời dẫn.';
            } else if (jobType === 'grading_assistant') {
              const { submissionText, assignmentTitle, rubric } = payload;
              prompt = `Hãy chấm bài làm văn bản của học sinh dựa theo tiêu chí sau:
  - Tên bài tập: ${assignmentTitle}
  - Tiêu chí Rubric chấm điểm: ${rubric}
  - Bài làm của học sinh:
  "${submissionText}"
  
  Đầu ra PHẢI là định dạng JSON khớp chính xác schema sau:
  {
    "suggestedScore": 8.5, // Điểm số từ 0.0 đến 10.0
    "suggestedFeedback": "Nhận xét chi tiết bám sát tiêu chí...",
    "evidence": "Trích dẫn điểm tốt hoặc lỗi từ bài làm của học sinh để làm bằng chứng...",
    "confidenceScore": 0.95 // Độ tự tin từ 0.0 đến 1.0
  }`;
              sysInstruction = 'Bạn là trợ lý chấm điểm sư phạm. Bạn chỉ đề xuất điểm dựa trên tiêu chí cung cấp và không đưa ra phán quyết cuối cùng. Luôn xuất ra JSON.';
            } else if (jobType === 'write_announcement') {
              const { topic, audience, tone } = payload;
              prompt = `Hãy soạn thảo nội dung thông báo dựa trên ý chính: "${topic}"
  - Đối tượng nhận: ${audience}
  - Giọng điệu: ${tone === 'formal' ? 'Trang trọng, quy chuẩn' : 'Thân thiện, gần gũi'}
  
  Hãy xuất ra định dạng JSON chứa các phiên bản nội dung khác nhau để gửi qua nhiều kênh:
  {
    "title": "Tiêu đề hấp dẫn...",
    "fullVersion": "Nội dung đầy đủ hiển thị trên App (khoảng 100-200 từ)...",
    "shortVersion": "Nội dung tóm tắt ngắn gọn...",
    "smsVersion": "Nội dung tối ưu gửi qua tin nhắn SMS (ngắn hơn 100 ký tự, không dấu để tối ưu chi phí)..."
  }`;
              sysInstruction = 'Bạn là chuyên gia truyền thông học đường. Trả về JSON chứa các phiên bản thông báo.';
            }

            // Call Gemini
            const rawResult = await callGemini(validatedEnv, prompt, sysInstruction, jsonMode);

            // 2. Check if job was cancelled during Gemini execution
            const checkRows = await dbQuery<any[]>(pool, 'SELECT status FROM ai_jobs WHERE id = ?', [jobId]);
            if (checkRows.length > 0 && checkRows[0].status === 'failed') {
              console.log(`[Queue] Job ${jobId} was cancelled during Gemini execution. Discarding output.`);
              message.ack();
              continue;
            }

            // Update status and save output
            await dbQuery(pool, 'UPDATE ai_jobs SET status = "completed" WHERE id = ?', [jobId]);
            await dbQuery(
              pool,
              'INSERT INTO ai_outputs (id, job_id, result) VALUES (?, ?, ?)',
              [crypto.randomUUID(), jobId, rawResult]
            );
          } catch (err: any) {
            const isRetryable = err.message?.includes('429') || err.message?.includes('timeout') || err.message?.includes('fetch') || err.code === 'AI_INVOCATION_FAILED';
            if (isRetryable) {
              console.warn(`[Queue] Retryable error occurred for Job ${jobId}: ${err.message}. Re-throwing to retry.`);
              throw err; // Let queue retry
            } else {
              console.error(`[Queue] Non-retryable error occurred for Job ${jobId}: ${err.message}. Failing job.`);
              await dbQuery(
                pool,
                'UPDATE ai_jobs SET status = "failed", error_message = ? WHERE id = ?',
                [err.message, jobId]
              );
            }
          }
        }
        
        // Acknowledge processing success
        message.ack();
      }
    } catch (err) {
      console.error('❌ Error processing queue batch:', err);
    }
  }
};
